use std::collections::HashMap;
use std::fmt;
use std::io::{self, Read, Write};
use std::process::Command;
use std::sync::{Arc, Mutex};
use std::thread;

use portable_pty::{native_pty_system, Child, ChildKiller, CommandBuilder, MasterPty, PtySize};
use serde::Serialize;
use tauri::{AppHandle, Emitter};

const SCROLLBACK_BYTES: usize = 256 * 1024;

#[derive(Debug, Clone, Serialize)]
pub struct TerminalData {
    pub agent_id: String,
    pub data: String,
    pub end: u64,
}

#[derive(Debug, Clone, Serialize)]
pub struct TerminalExit {
    pub agent_id: String,
    pub code: u32,
}

#[derive(Debug, Clone)]
pub enum TerminalEvent {
    Data(TerminalData),
    Exit(TerminalExit),
}

pub type Sink = Arc<dyn Fn(TerminalEvent) + Send + Sync>;

struct Terminal {
    master: Mutex<Box<dyn MasterPty + Send>>,
    writer: Mutex<Box<dyn Write + Send>>,
    killer: Mutex<Box<dyn ChildKiller + Send + Sync>>,
    scrollback: Mutex<Scrollback>,
}

#[derive(Default)]
struct Scrollback {
    text: String,
    end: u64,
}

pub struct Opened {
    pub replay: String,
    pub end: u64,
    pub started: bool,
}

type Terminals = Arc<Mutex<HashMap<String, Arc<Terminal>>>>;

pub struct PtyHub {
    sink: Sink,
    terminals: Terminals,
}

pub fn tauri_sink(app: AppHandle) -> Sink {
    Arc::new(move |event| {
        let sent = match event {
            TerminalEvent::Data(data) => app.emit("terminal-data", data),
            TerminalEvent::Exit(exit) => app.emit("terminal-exit", exit),
        };
        if let Err(error) = sent {
            eprintln!("emit terminal event: {error}");
        }
    })
}

fn pty_error<E: fmt::Display>(operation: &str) -> impl Fn(E) -> io::Error + '_ {
    move |error| io::Error::other(format!("{operation}: {error}"))
}

fn size(cols: u16, rows: u16) -> PtySize {
    PtySize {
        rows,
        cols,
        pixel_width: 0,
        pixel_height: 0,
    }
}

fn builder(command: &Command) -> CommandBuilder {
    let mut builder = CommandBuilder::new(command.get_program());
    builder.args(command.get_args());
    for (key, value) in command.get_envs() {
        match value {
            Some(value) => builder.env(key, value),
            None => builder.env_remove(key),
        }
    }
    if let Some(dir) = command.get_current_dir() {
        builder.cwd(dir);
    }
    builder.env("TERM", "xterm-256color");
    builder.env("COLORTERM", "truecolor");
    builder
}

fn take_text(pending: &mut Vec<u8>) -> String {
    let complete = match std::str::from_utf8(pending) {
        Err(error) if error.error_len().is_none() => error.valid_up_to(),
        _ => pending.len(),
    };
    let text = String::from_utf8_lossy(&pending[..complete]).into_owned();
    pending.drain(..complete);
    text
}

fn keep_tail(scrollback: &mut String, data: &str) {
    scrollback.push_str(data);
    let Some(excess) = scrollback.len().checked_sub(SCROLLBACK_BYTES) else {
        return;
    };
    let cut = (excess..scrollback.len())
        .find(|&index| scrollback.is_char_boundary(index))
        .unwrap_or(scrollback.len());
    scrollback.drain(..cut);
}

impl PtyHub {
    pub fn new(sink: Sink) -> PtyHub {
        PtyHub {
            sink,
            terminals: Terminals::default(),
        }
    }

    pub fn open<E: From<io::Error>>(
        &self,
        agent_id: &str,
        cols: u16,
        rows: u16,
        command: impl FnOnce() -> Result<Command, E>,
    ) -> Result<Opened, E> {
        let mut terminals = self.terminals.lock().unwrap();
        if let Some(terminal) = terminals.get(agent_id) {
            let scrollback = terminal.scrollback.lock().unwrap();
            return Ok(Opened {
                replay: scrollback.text.clone(),
                end: scrollback.end,
                started: false,
            });
        }
        let command = command()?;
        let pair = native_pty_system()
            .openpty(size(cols, rows))
            .map_err(pty_error("open a pty"))?;
        let child = pair
            .slave
            .spawn_command(builder(&command))
            .map_err(pty_error("start the terminal command"))?;
        drop(pair.slave);
        let reader = pair
            .master
            .try_clone_reader()
            .map_err(pty_error("read the pty"))?;
        let writer = pair
            .master
            .take_writer()
            .map_err(pty_error("write the pty"))?;
        let terminal = Arc::new(Terminal {
            master: Mutex::new(pair.master),
            writer: Mutex::new(writer),
            killer: Mutex::new(child.clone_killer()),
            scrollback: Mutex::default(),
        });
        terminals.insert(agent_id.into(), Arc::clone(&terminal));
        self.pump(agent_id.into(), terminal, reader, child);
        Ok(Opened {
            replay: String::new(),
            end: 0,
            started: true,
        })
    }

    fn pump(
        &self,
        agent_id: String,
        terminal: Arc<Terminal>,
        mut reader: Box<dyn Read + Send>,
        mut child: Box<dyn Child + Send + Sync>,
    ) {
        let (sink, terminals) = (Arc::clone(&self.sink), Arc::clone(&self.terminals));
        thread::spawn(move || {
            let mut buffer = [0u8; 8192];
            let mut pending = Vec::new();
            loop {
                let read = match reader.read(&mut buffer) {
                    Ok(0) => break,
                    Ok(read) => read,
                    Err(error) if error.kind() == io::ErrorKind::Interrupted => continue,
                    Err(_) => break,
                };
                pending.extend_from_slice(&buffer[..read]);
                let data = take_text(&mut pending);
                if data.is_empty() {
                    continue;
                }
                let mut scrollback = terminal.scrollback.lock().unwrap();
                keep_tail(&mut scrollback.text, &data);
                scrollback.end += data.len() as u64;
                sink(TerminalEvent::Data(TerminalData {
                    agent_id: agent_id.clone(),
                    end: scrollback.end,
                    data,
                }));
            }
            let code = child.wait().map_or(1, |status| status.exit_code());
            let mut open = terminals.lock().unwrap();
            let current = open
                .get(&agent_id)
                .is_some_and(|current| Arc::ptr_eq(current, &terminal));
            if !current {
                return;
            }
            open.remove(&agent_id);
            drop(open);
            sink(TerminalEvent::Exit(TerminalExit { agent_id, code }));
        });
    }

    fn terminal(&self, agent_id: &str) -> io::Result<Arc<Terminal>> {
        self.terminals
            .lock()
            .unwrap()
            .get(agent_id)
            .cloned()
            .ok_or_else(|| io::Error::other(format!("no terminal for agent {agent_id:?}")))
    }

    pub fn write(&self, agent_id: &str, data: &str) -> io::Result<()> {
        let terminal = self.terminal(agent_id)?;
        let mut writer = terminal.writer.lock().unwrap();
        writer.write_all(data.as_bytes())?;
        writer.flush()
    }

    pub fn resize(&self, agent_id: &str, cols: u16, rows: u16) -> io::Result<()> {
        let terminal = self.terminal(agent_id)?;
        let resized = terminal.master.lock().unwrap().resize(size(cols, rows));
        resized.map_err(pty_error("resize the pty"))
    }

    pub fn close(&self, agent_id: &str) -> io::Result<()> {
        let removed = self.terminals.lock().unwrap().remove(agent_id);
        match removed {
            Some(terminal) => terminal.killer.lock().unwrap().kill(),
            None => Ok(()),
        }
    }

    pub fn is_open(&self, agent_id: &str) -> bool {
        self.terminals.lock().unwrap().contains_key(agent_id)
    }

    pub fn is_empty(&self) -> bool {
        self.terminals.lock().unwrap().is_empty()
    }

    pub fn close_all(&self) {
        let open: Vec<_> = self.terminals.lock().unwrap().drain().collect();
        for (agent_id, terminal) in open {
            if let Err(error) = terminal.killer.lock().unwrap().kill() {
                eprintln!("close terminal {agent_id}: {error}");
            }
        }
    }
}

#[cfg(all(test, unix))]
mod tests {
    use super::*;
    use std::sync::mpsc::{self, Receiver};
    use std::time::Duration;

    fn hub() -> (PtyHub, Receiver<TerminalEvent>) {
        let (events, received) = mpsc::channel();
        let events = Mutex::new(events);
        let sink: Sink = Arc::new(move |event| {
            let _ = events.lock().unwrap().send(event);
        });
        (PtyHub::new(sink), received)
    }

    fn shell(script: &str) -> io::Result<Command> {
        let mut command = Command::new("/bin/sh");
        command.args(["-c", script]);
        Ok(command)
    }

    fn output_until(events: &Receiver<TerminalEvent>, text: &str) -> String {
        let mut output = String::new();
        while !output.contains(text) {
            match events.recv_timeout(Duration::from_secs(5)) {
                Ok(TerminalEvent::Data(data)) => output.push_str(&data.data),
                Ok(TerminalEvent::Exit(exit)) => {
                    panic!("exited with {} after {output:?}", exit.code)
                }
                Err(error) => panic!("no {text:?} after {output:?}: {error}"),
            }
        }
        output
    }

    fn exit_code(events: &Receiver<TerminalEvent>) -> u32 {
        loop {
            match events.recv_timeout(Duration::from_secs(5)) {
                Ok(TerminalEvent::Exit(exit)) => return exit.code,
                Ok(TerminalEvent::Data(_)) => continue,
                Err(error) => panic!("the terminal did not exit: {error}"),
            }
        }
    }

    #[test]
    fn pty_streams_the_output_of_the_command() {
        let (hub, events) = hub();
        let opened = hub.open("lead-1", 80, 24, || shell("printf hi")).unwrap();
        assert_eq!(opened.replay, "");
        output_until(&events, "hi");
        assert_eq!(exit_code(&events), 0);
    }

    #[test]
    fn pty_numbers_output_so_a_replay_and_live_data_can_be_told_apart() {
        let (hub, events) = hub();
        hub.open("lead-7", 80, 24, || shell("printf abc; sleep 0.3; printf de; sleep 30"))
            .unwrap();
        let mut last = 0;
        let mut text = String::new();
        while text != "abcde" {
            match events.recv_timeout(Duration::from_secs(5)).unwrap() {
                TerminalEvent::Data(data) => {
                    text.push_str(&data.data);
                    last = data.end;
                }
                TerminalEvent::Exit(_) => panic!("exited early"),
            }
        }
        assert_eq!(last, 5);
        let reopened = hub.open("lead-7", 80, 24, || shell("true")).unwrap();
        assert_eq!((reopened.replay.as_str(), reopened.end), ("abcde", 5));
        hub.close("lead-7").unwrap();
    }

    #[test]
    fn pty_second_open_returns_the_replay_without_spawning() {
        let (hub, events) = hub();
        hub.open("lead-2", 80, 24, || shell("printf ready; sleep 30"))
            .unwrap();
        output_until(&events, "ready");
        let reopened = hub
            .open("lead-2", 80, 24, || -> io::Result<Command> {
                panic!("spawned a second time")
            })
            .unwrap();
        assert_eq!(reopened.replay, "ready");
        assert!(!reopened.started);
        hub.close("lead-2").unwrap();
    }

    #[test]
    fn pty_reports_a_start_only_when_the_process_ran() {
        let (hub, events) = hub();
        let failed = hub.open("lead-4", 80, 24, || {
            Ok::<_, io::Error>(Command::new("/nonexistent/claude"))
        });
        assert!(failed.is_err());
        let started = hub.open("lead-4", 80, 24, || shell("printf ok")).unwrap();
        assert!(started.started);
        output_until(&events, "ok");
    }

    #[test]
    fn pty_is_empty_until_a_terminal_runs_and_again_after_it_closes() {
        let (hub, _events) = hub();
        assert!(hub.is_empty());
        hub.open("lead-5", 80, 24, || shell("sleep 30")).unwrap();
        assert!(!hub.is_empty());
        hub.close("lead-5").unwrap();
        assert!(hub.is_empty());
    }

    fn is_alive(pid: &str) -> bool {
        Command::new("kill")
            .args(["-0", pid])
            .output()
            .unwrap()
            .status
            .success()
    }

    #[test]
    fn pty_close_reports_no_exit_that_a_reopened_terminal_would_show() {
        let (hub, events) = hub();
        hub.open("lead-6", 80, 24, || shell("printf up; sleep 30"))
            .unwrap();
        output_until(&events, "up");
        hub.close("lead-6").unwrap();
        loop {
            match events.recv_timeout(Duration::from_millis(1500)) {
                Ok(TerminalEvent::Exit(exit)) => panic!("exit {} after a close", exit.code),
                Ok(TerminalEvent::Data(_)) => continue,
                Err(_) => break,
            }
        }
    }

    #[test]
    fn pty_close_ends_the_child() {
        let (hub, events) = hub();
        hub.open("lead-3", 80, 24, || shell("printf \"pid=$$;\"; sleep 30"))
            .unwrap();
        let output = output_until(&events, ";");
        let pid = output.trim_start_matches("pid=").trim_end_matches(';');
        assert!(is_alive(pid));
        hub.close("lead-3").unwrap();
        let deadline = std::time::Instant::now() + Duration::from_secs(5);
        while is_alive(pid) {
            assert!(std::time::Instant::now() < deadline, "the child {pid} still runs");
            thread::sleep(Duration::from_millis(20));
        }
        let error = hub.write("lead-3", "y").unwrap_err();
        assert_eq!(error.to_string(), "no terminal for agent \"lead-3\"");
    }
}
