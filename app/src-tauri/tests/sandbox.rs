use std::fs;
use std::io::{Read, Write};
use std::net::TcpStream;
use std::path::{Path, PathBuf};
use std::process::Command;
use std::sync::Arc;
use std::thread::sleep;
use std::time::Duration;

use factory_lib::commands::{Core, Emit, JobMode, JobView, NewJob, Paths, Scope};
use factory_lib::worktree::{MergeForecast, MergeOutcome};
use serde_json::{json, Value};
use tempfile::TempDir;

const FAKE: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/tests/fake-claude.mjs");
const KIT: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/../../kit");

struct Fixture {
    _dirs: (TempDir, TempDir, TempDir, TempDir),
    folder: PathBuf,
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

fn write(dir: &Path, name: &str, text: &str) {
    let path = dir.join(name);
    fs::create_dir_all(path.parent().unwrap()).unwrap();
    fs::write(path, text).unwrap();
}

fn read(dir: &Path, name: &str) -> String {
    fs::read_to_string(dir.join(name)).unwrap()
}

fn fixture(files: &[(&str, &str)]) -> Fixture {
    std::env::set_var("FACTORY_CLAUDE_BIN", FAKE);
    let (folder, data, local, transcripts) = (
        TempDir::new().unwrap(),
        TempDir::new().unwrap(),
        TempDir::new().unwrap(),
        TempDir::new().unwrap(),
    );
    for (name, text) in files {
        write(folder.path(), name, text);
    }
    let paths = Paths {
        data: data.path().into(),
        local: local.path().into(),
        kit: KIT.into(),
    };
    let emit: Emit = Arc::new(|_| {});
    let core = Core::open_with_transcripts(paths.clone(), emit, transcripts.path().into()).unwrap();
    Fixture {
        folder: folder.path().into(),
        _dirs: (folder, data, local, transcripts),
        paths,
        core,
    }
}

fn new_job(fixture: &Fixture) -> String {
    fixture
        .core
        .create_job(NewJob {
            account_id: None,
            project_path: fixture.folder.clone(),
            prompt: "Add login".into(),
            mode: JobMode::Auto,
            model: None,
            effort: None,
            permission_mode: None,
            view: JobView::Chat,
            require_plan_approval: false,
            auto_merge: false,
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

fn lead(core: &Core, job_id: &str) -> Value {
    serde_json::to_value(core.list_agents(job_id).unwrap()).unwrap()[0].clone()
}

fn sandbox_of(core: &Core, job_id: &str) -> PathBuf {
    PathBuf::from(lead(core, job_id)["worktree"].as_str().unwrap())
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

fn finished_job_after(fixture: &Fixture, work: impl FnOnce(&Path)) -> (String, PathBuf) {
    let job_id = new_job(fixture);
    wait_for("the lead waiting", || {
        (lead(&fixture.core, &job_id)["status"] == "waiting").then_some(())
    });
    let sandbox = sandbox_of(&fixture.core, &job_id);
    work(&sandbox);
    call_bus(
        &fixture.paths,
        &job_id,
        "plan_ready",
        json!({
            "path": "docs/specs/add-login.md",
            "build_model": "claude-sonnet-5-5",
            "build_effort": "medium",
            "why": "The plan is clear.",
        }),
    );
    wait_for("done", || (status_of(&fixture.core, &job_id) == "done").then_some(()));
    (job_id, sandbox)
}

#[test]
fn factory_in_a_plain_folder_runs_in_a_sandbox_and_the_original_never_gets_git() {
    let fixture = fixture(&[("notes.txt", "notes\n"), ("node_modules/dep.js", "dep\n")]);
    let job_id = new_job(&fixture);

    let row = listed(&fixture.core, &job_id);
    assert_eq!(row["workspace"], "sandbox");
    assert_ne!(row["branch"], "");
    let sandbox = sandbox_of(&fixture.core, &job_id);
    assert_eq!(sandbox, fixture.paths.data.join("sandboxes").join(&job_id));
    assert_eq!(read(&sandbox, "notes.txt"), "notes\n");
    assert!(sandbox.join(".git").is_dir());
    let exclude = read(&sandbox, ".git/info/exclude");
    for heavy in ["node_modules", "target", ".venv", "dist", ".next", ".cache"] {
        assert!(exclude.contains(heavy), "{heavy} not excluded");
    }
    assert!(git(&sandbox, &["status", "--porcelain"]).is_empty());
    assert!(!fixture.folder.join(".git").exists());
}

#[test]
fn a_clean_merge_applies_add_edit_and_delete_but_not_node_modules() {
    let fixture = fixture(&[
        ("edit.txt", "before\n"),
        ("gone.txt", "gone\n"),
        ("keep.txt", "keep\n"),
        ("node_modules/dep.js", "dep\n"),
    ]);
    let (job_id, _) = finished_job_after(&fixture, |sandbox| {
        write(sandbox, "edit.txt", "after\n");
        git(sandbox, &["commit", "-qam", "edit"]);
        write(sandbox, "src/new.txt", "new\n");
        fs::remove_file(sandbox.join("gone.txt")).unwrap();
        write(sandbox, "node_modules/dep.js", "patched\n");
        write(sandbox, "node_modules/extra.js", "extra\n");
    });

    let branch = fixture.core.job_changes(&job_id, &Scope::Branch).unwrap();
    assert!(branch.iter().any(|change| change.path == "edit.txt"));
    assert_eq!(fixture.core.job_commits(&job_id).unwrap().len(), 1);
    let uncommitted = fixture.core.job_changes(&job_id, &Scope::Uncommitted).unwrap();
    assert!(uncommitted.iter().any(|change| change.path == "src/new.txt"));
    assert!(uncommitted.iter().any(|change| change.path == "gone.txt"));
    assert_eq!(fixture.core.merge_forecast(&job_id).unwrap(), MergeForecast::Clean);

    let outcome = fixture.core.merge_job(&job_id, false).unwrap();

    assert!(matches!(outcome, MergeOutcome::Merged { .. }));
    assert_eq!(status_of(&fixture.core, &job_id), "merged");
    assert_eq!(read(&fixture.folder, "edit.txt"), "after\n");
    assert_eq!(read(&fixture.folder, "src/new.txt"), "new\n");
    assert!(!fixture.folder.join("gone.txt").exists());
    assert_eq!(read(&fixture.folder, "keep.txt"), "keep\n");
    assert_eq!(read(&fixture.folder, "node_modules/dep.js"), "dep\n");
    assert!(!fixture.folder.join("node_modules/extra.js").exists());
    assert!(!fixture.folder.join(".git").exists());

    fixture.core.clean_up_job(&job_id).unwrap();
    assert!(!sandbox_of(&fixture.core, &job_id).exists());
    assert!(fixture.core.job_changes(&job_id, &Scope::Branch).is_err());
}

#[test]
fn files_the_user_also_changed_are_reported_and_nothing_is_written_without_overwrite() {
    let fixture = fixture(&[
        ("both.txt", "base\n"),
        ("deleted.txt", "base\n"),
        ("other.txt", "base\n"),
    ]);
    let (job_id, _) = finished_job_after(&fixture, |sandbox| {
        write(sandbox, "both.txt", "sandbox\n");
        fs::remove_file(sandbox.join("deleted.txt")).unwrap();
        write(sandbox, "other.txt", "sandbox\n");
    });
    write(&fixture.folder, "both.txt", "user\n");
    write(&fixture.folder, "deleted.txt", "user\n");
    let conflict = vec!["both.txt".to_string(), "deleted.txt".to_string()];

    assert_eq!(
        fixture.core.merge_forecast(&job_id).unwrap(),
        MergeForecast::Conflict { files: conflict.clone() }
    );
    let outcome = fixture.core.merge_job(&job_id, false).unwrap();

    assert_eq!(outcome, MergeOutcome::Conflict { files: conflict });
    assert_eq!(status_of(&fixture.core, &job_id), "done");
    assert_eq!(read(&fixture.folder, "both.txt"), "user\n");
    assert_eq!(read(&fixture.folder, "deleted.txt"), "user\n");
    assert_eq!(read(&fixture.folder, "other.txt"), "base\n");

    let outcome = fixture.core.merge_job(&job_id, true).unwrap();

    assert!(matches!(outcome, MergeOutcome::Merged { .. }));
    assert_eq!(status_of(&fixture.core, &job_id), "merged");
    assert_eq!(read(&fixture.folder, "both.txt"), "sandbox\n");
    assert!(!fixture.folder.join("deleted.txt").exists());
    assert_eq!(read(&fixture.folder, "other.txt"), "sandbox\n");
    assert!(!fixture.folder.join(".git").exists());
}

#[test]
fn archive_keeps_the_sandbox_and_delete_removes_it() {
    let fixture = fixture(&[("notes.txt", "notes\n")]);
    let job_id = new_job(&fixture);
    let sandbox = sandbox_of(&fixture.core, &job_id);

    fixture.core.archive_job(&job_id, true).unwrap();
    assert!(sandbox.is_dir());

    fixture.core.delete_job(&job_id).unwrap();
    assert!(!sandbox.exists());
    assert_eq!(read(&fixture.folder, "notes.txt"), "notes\n");
    assert!(!fixture.folder.join(".git").exists());
}
