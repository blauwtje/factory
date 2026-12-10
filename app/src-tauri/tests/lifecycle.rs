use std::fs;
use std::io::{Read, Write};
use std::net::TcpStream;
use std::path::{Path, PathBuf};
use std::process::Command;
use std::sync::Arc;
use std::thread::sleep;
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use factory_lib::commands::{Core, Emit, JobMode, JobView, NewJob, Paths};
use factory_lib::pty::PtyHub;
use factory_lib::worktree::MergeForecast;
use serde_json::{json, Value};
use tempfile::TempDir;

const FAKE: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/tests/fake-claude.mjs");
const KIT: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/../../kit");
const DAY: i64 = 24 * 60 * 60;

struct Fixture {
    _dirs: (TempDir, TempDir, TempDir, TempDir),
    repo: PathBuf,
    paths: Paths,
    core: Arc<Core>,
}

fn git(dir: &Path, args: &[&str]) -> String {
    let output = Command::new("git")
        .current_dir(dir)
        .args(["-c", "user.name=Test", "-c", "user.email=test@example.com"])
        .args(args)
        .output()
        .unwrap();
    assert!(output.status.success(), "git {args:?}: {output:?}");
    String::from_utf8(output.stdout).unwrap()
}

fn commit(dir: &Path, name: &str, text: &str) {
    fs::write(dir.join(name), text).unwrap();
    git(dir, &["add", name]);
    git(dir, &["commit", "-m", &format!("write {name}")]);
}

fn fixture() -> Fixture {
    std::env::set_var("FACTORY_CLAUDE_BIN", FAKE);
    let (repo, data, local, transcripts) = (
        TempDir::new().unwrap(),
        TempDir::new().unwrap(),
        TempDir::new().unwrap(),
        TempDir::new().unwrap(),
    );
    git(repo.path(), &["init", "-q"]);
    commit(repo.path(), "base.txt", "base\n");
    let paths = Paths {
        data: data.path().into(),
        local: local.path().into(),
        kit: KIT.into(),
    };
    let emit: Emit = Arc::new(|_| {});
    let core = Core::open_with_transcripts(paths.clone(), emit, transcripts.path().into()).unwrap();
    Fixture {
        repo: repo.path().into(),
        _dirs: (repo, data, local, transcripts),
        paths,
        core,
    }
}

fn new_job(fixture: &Fixture, mode: JobMode, prompt: &str, approval: bool, auto_merge: bool) -> String {
    fixture
        .core
        .create_job(NewJob {
            account_id: None,
            project_path: fixture.repo.clone(),
            prompt: prompt.into(),
            mode,
            model: None,
            effort: None,
            permission_mode: None,
            view: JobView::Chat,
            require_plan_approval: approval,
            auto_merge,
        })
        .unwrap()
        .id
}

fn wait_for<T>(what: &str, mut probe: impl FnMut() -> Option<T>) -> T {
    for _ in 0..100 {
        if let Some(found) = probe() {
            return found;
        }
        sleep(Duration::from_millis(100));
    }
    panic!("never saw {what}");
}

fn listed(core: &Core, job_id: &str) -> Value {
    let jobs = serde_json::to_value(core.list_jobs().unwrap()).unwrap();
    jobs.as_array()
        .unwrap()
        .iter()
        .find(|job| job["id"] == job_id)
        .cloned()
        .unwrap()
}

fn status_of(core: &Core, job_id: &str) -> Value {
    listed(core, job_id)["status"].clone()
}

fn wait_for_status(core: &Core, job_id: &str, status: &str) {
    wait_for(status, || (status_of(core, job_id) == status).then_some(()));
}

fn lead(core: &Core, job_id: &str) -> Value {
    serde_json::to_value(core.list_agents(job_id).unwrap()).unwrap()[0].clone()
}

fn wait_for_lead(core: &Core, job_id: &str, status: &str) {
    wait_for(status, || (lead(core, job_id)["status"] == status).then_some(()));
}

fn call_bus(paths: &Paths, job_id: &str, tool: &str, arguments: Value) -> Value {
    let config = fs::read_to_string(paths.data.join("jobs").join(job_id).join("mcp.json")).unwrap();
    let config: Value = serde_json::from_str(&config).unwrap();
    let server = &config["mcpServers"]["factory"];
    let address = server["url"]
        .as_str()
        .unwrap()
        .trim_start_matches("http://")
        .trim_end_matches("/mcp");
    let body = json!({
        "jsonrpc": "2.0", "id": 1, "method": "tools/call",
        "params": {"name": tool, "arguments": arguments},
    })
    .to_string();
    let request = format!(
        "POST /mcp HTTP/1.1\r\nHost: {address}\r\nAuthorization: {}\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}",
        server["headers"]["Authorization"].as_str().unwrap(),
        body.len()
    );
    let mut stream = TcpStream::connect(address).unwrap();
    stream.write_all(request.as_bytes()).unwrap();
    let mut response = String::new();
    stream.read_to_string(&mut response).unwrap();
    let reply: Value = serde_json::from_str(response.split_once("\r\n\r\n").unwrap().1).unwrap();
    let result = &reply["result"];
    assert_eq!(result["isError"], false, "{tool}: {result}");
    serde_json::from_str(result["content"][0]["text"].as_str().unwrap()).unwrap()
}

fn plan_ready(fixture: &Fixture, job_id: &str) {
    call_bus(
        &fixture.paths,
        job_id,
        "plan_ready",
        json!({
            "path": "docs/specs/add-login.md",
            "build_model": "claude-sonnet-5-5",
            "build_effort": "medium",
            "why": "The plan is clear.",
        }),
    );
}

fn lead_worktree(core: &Core, job_id: &str) -> PathBuf {
    PathBuf::from(lead(core, job_id)["worktree"].as_str().unwrap())
}

fn now() -> i64 {
    SystemTime::now().duration_since(UNIX_EPOCH).unwrap().as_secs() as i64
}

fn quiet_terminals() -> PtyHub {
    PtyHub::new(Arc::new(|_| {}))
}

#[test]
fn a_factory_plan_without_required_approval_builds_and_auto_merges_a_clean_branch() {
    let fixture = fixture();
    let job_id = new_job(&fixture, JobMode::Auto, "Add login", false, true);
    wait_for_lead(&fixture.core, &job_id, "waiting");
    commit(&lead_worktree(&fixture.core, &job_id), "login.txt", "login\n");

    plan_ready(&fixture, &job_id);

    wait_for_status(&fixture.core, &job_id, "merged");
    assert_eq!(lead(&fixture.core, &job_id)["model"], "claude-sonnet-5-5");
    assert!(fixture.repo.join("login.txt").is_file());
}

#[test]
fn a_plan_that_requires_approval_waits_for_the_user() {
    let fixture = fixture();
    let job_id = new_job(&fixture, JobMode::Auto, "Add login", true, true);
    wait_for_lead(&fixture.core, &job_id, "waiting");

    plan_ready(&fixture, &job_id);

    wait_for_status(&fixture.core, &job_id, "awaiting_approval");
    sleep(Duration::from_millis(500));
    assert_eq!(status_of(&fixture.core, &job_id), "awaiting_approval");
}

#[test]
fn auto_merge_leaves_a_conflicting_session_done() {
    let fixture = fixture();
    let job_id = new_job(&fixture, JobMode::Auto, "Add login", false, true);
    wait_for_lead(&fixture.core, &job_id, "waiting");
    commit(&lead_worktree(&fixture.core, &job_id), "base.txt", "theirs\n");
    commit(&fixture.repo, "base.txt", "ours\n");

    plan_ready(&fixture, &job_id);

    wait_for_status(&fixture.core, &job_id, "done");
    for _ in 0..20 {
        assert_eq!(status_of(&fixture.core, &job_id), "done");
        sleep(Duration::from_millis(100));
    }
    assert!(matches!(
        fixture.core.merge_forecast(&job_id).unwrap(),
        MergeForecast::Conflict { .. }
    ));
    assert_eq!(fs::read_to_string(fixture.repo.join("base.txt")).unwrap(), "ours\n");
}

#[test]
fn sessions_inactive_for_seven_days_are_ended_and_archived_unless_mid_turn() {
    let fixture = fixture();
    let terminals = quiet_terminals();
    let idle = new_job(&fixture, JobMode::Solo, "Add login", true, false);
    wait_for_lead(&fixture.core, &idle, "waiting");
    let merged = new_job(&fixture, JobMode::Auto, "Add search", false, true);
    wait_for_lead(&fixture.core, &merged, "waiting");
    commit(&lead_worktree(&fixture.core, &merged), "search.txt", "search\n");
    plan_ready(&fixture, &merged);
    wait_for_status(&fixture.core, &merged, "merged");
    let busy = new_job(&fixture, JobMode::Solo, "hold", true, false);
    wait_for_lead(&fixture.core, &busy, "running");

    assert_eq!(fixture.core.archive_inactive(&terminals, now()).unwrap(), 0);
    for job in [&idle, &merged, &busy] {
        assert_eq!(listed(&fixture.core, job)["archived"], false);
    }
    assert!(fixture.core.resume_command(&idle).unwrap().running);

    assert_eq!(fixture.core.archive_inactive(&terminals, now() + 8 * DAY).unwrap(), 2);

    assert_eq!(listed(&fixture.core, &idle)["archived"], true);
    assert_eq!(status_of(&fixture.core, &idle), "done");
    assert!(!fixture.core.resume_command(&idle).unwrap().running);
    assert_eq!(listed(&fixture.core, &merged)["archived"], true);
    assert_eq!(listed(&fixture.core, &busy)["archived"], false);
    assert!(fixture.core.resume_command(&busy).unwrap().running);
}
