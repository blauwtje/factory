import { useEffect, useRef, useState } from "react";
import { FitAddon } from "@xterm/addon-fit";
import { Terminal } from "@xterm/xterm";
import "@xterm/xterm/css/xterm.css";
import { Button } from "@/components/ui/button";
import { isAppShortcut } from "@/shell/shortcuts";
import { onTerminalData, onTerminalExit, terminalOpen, terminalResize, terminalWrite } from "@/ipc";

function themeFrom(element: HTMLElement) {
  const style = getComputedStyle(element);
  const token = (name: string) => style.getPropertyValue(name).trim();
  return {
    background: token("--frame"),
    foreground: token("--ink"),
    cursor: token("--ink"),
    selectionBackground: token("--accent-soft"),
    red: token("--negative"),
    green: token("--positive"),
    yellow: token("--warning"),
    blue: token("--accent-text"),
  };
}

export function TerminalView({ agentId }: { agentId: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [notice, setNotice] = useState<string>();
  const [run, setRun] = useState(0);
  const restart = () => {
    setNotice(undefined);
    setRun((count) => count + 1);
  };

  useEffect(() => {
    let closed = false;
    const show = (message: string) => !closed && setNotice((current) => current ?? message);
    const element = host.current!;
    const terminal = new Terminal({
      fontFamily: getComputedStyle(element).getPropertyValue("--font-mono"),
      fontSize: 12,
      theme: themeFrom(element),
      screenReaderMode: true,
      minimumContrastRatio: 4.5,
      cursorBlink: !matchMedia("(prefers-reduced-motion: reduce)").matches,
    });
    const fit = new FitAddon();
    terminal.loadAddon(fit);
    terminal.attachCustomKeyEventHandler((event) => !isAppShortcut(event));
    terminal.open(element);
    terminal.textarea?.setAttribute("aria-description", "Tab stays in the terminal. Press Ctrl+` to switch to Chat.");
    fit.fit();

    let replayEnd: number | undefined;
    const held: { data: string; end: number }[] = [];
    const stopData = onTerminalData((id, data, end) => {
      if (id !== agentId) return;
      if (replayEnd === undefined) held.push({ data, end });
      else terminal.write(data);
    });
    const stopExit = onTerminalExit((id, code) => id === agentId && show(`The terminal exited (code ${code}).`));
    const typing = terminal.onData((data) => terminalWrite(agentId, data).catch((error) => show(String(error))));
    terminalOpen(agentId, terminal.cols, terminal.rows)
      .then(({ replay, end }) => {
        if (closed) return;
        terminal.write(replay);
        replayEnd = end;
        for (const chunk of held) if (chunk.end > end) terminal.write(chunk.data);
      })
      .catch((error) => show(String(error)));
    terminal.focus();

    const observer = new ResizeObserver(() => {
      fit.fit();
      terminalResize(agentId, terminal.cols, terminal.rows).catch((error) => show(String(error)));
    });
    observer.observe(element);

    return () => {
      closed = true;
      observer.disconnect();
      typing.dispose();
      stopData();
      stopExit();
      terminal.dispose();
    };
  }, [agentId, run]);

  return (
    <div className="scheme-dark flex h-full flex-col rounded-lg bg-frame px-3 py-2">
      <div ref={host} className="min-h-0 flex-1" />
      {notice && (
        <div role="status" className="flex items-center justify-between gap-3 pt-2 text-body text-muted">
          <span className="min-w-0 break-words">{notice}</span>
          <Button size="sm" onClick={restart}>
            Restart
          </Button>
        </div>
      )}
    </div>
  );
}
