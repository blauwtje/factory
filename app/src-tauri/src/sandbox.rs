use std::fs;
use std::io::ErrorKind;
use std::path::{Path, PathBuf};
use std::process::Command;

use crate::agent::no_window;
use crate::worktree::{
    self, changes, git, run, CommitRow, FileChange, MergeForecast, MergeOutcome, Worktree,
    WorktreeError,
};

const BASELINE: &str = "refs/factory/baseline";
const HEAVY: [&str; 6] = ["node_modules", "target", ".venv", "dist", ".next", ".cache"];
const COMMIT_AS_FACTORY: [&str; 6] = [
    "-c",
    "user.name=Factory",
    "-c",
    "user.email=factory@localhost",
    "-c",
    "commit.gpgsign=false",
];

struct Change {
    path: String,
    is_deleted: bool,
}

pub fn path(data: &Path, job_id: &str) -> PathBuf {
    data.join("sandboxes").join(job_id)
}

pub fn create(project: &Path, sandbox: &Path, branch: &str) -> Result<(), WorktreeError> {
    copy(project, sandbox)?;
    git(sandbox, &["init", "-q", "-b", branch])?;
    let info = sandbox.join(".git").join("info");
    fs::create_dir_all(&info)?;
    let excluded: String = HEAVY.iter().map(|name| format!("{name}/\n")).collect();
    fs::write(info.join("exclude"), excluded)?;
    git(sandbox, &["add", "-A"])?;
    let commit = ["commit", "-q", "--no-verify", "--allow-empty", "-m", "Baseline"];
    git(sandbox, &[&COMMIT_AS_FACTORY[..], &commit].concat())?;
    git(sandbox, &["update-ref", BASELINE, "HEAD"])?;
    Ok(())
}

fn copy(project: &Path, sandbox: &Path) -> Result<(), WorktreeError> {
    if let Some(parent) = sandbox.parent() {
        fs::create_dir_all(parent)?;
    }
    let mut clone = Command::new("cp");
    no_window(&mut clone).arg("-cR").arg(project).arg(sandbox);
    if clone.output().is_ok_and(|output| output.status.success()) {
        return Ok(());
    }
    remove_dir(sandbox)?;
    copy_without_heavy(project, sandbox)
}

fn copy_without_heavy(from: &Path, to: &Path) -> Result<(), WorktreeError> {
    fs::create_dir_all(to)?;
    for entry in fs::read_dir(from)? {
        let entry = entry?;
        let target = to.join(entry.file_name());
        let kind = entry.file_type()?;
        if kind.is_dir() && !HEAVY.iter().any(|name| entry.file_name() == *name) {
            copy_without_heavy(&entry.path(), &target)?;
        } else if kind.is_file() {
            fs::copy(entry.path(), target)?;
        }
    }
    Ok(())
}

pub fn branch_changes(sandbox: &Path) -> Result<Vec<FileChange>, WorktreeError> {
    changes(sandbox, BASELINE, Some("HEAD"))
}

pub fn commits(sandbox: &Path) -> Result<Vec<CommitRow>, WorktreeError> {
    let range = format!("{BASELINE}..HEAD");
    let log = git(sandbox, &["log", "--format=%H %s", &range])?;
    Ok(log
        .lines()
        .map(|line| {
            let (sha, subject) = line.split_once(' ').unwrap_or((line, ""));
            CommitRow {
                sha: sha.to_string(),
                subject: subject.to_string(),
            }
        })
        .collect())
}

pub fn forecast(project: &Path, sandbox: &Path) -> Result<MergeForecast, WorktreeError> {
    let files = conflicts(project, sandbox, &sandbox_changes(sandbox)?)?;
    Ok(match files.is_empty() {
        true => MergeForecast::Clean,
        false => MergeForecast::Conflict { files },
    })
}

pub fn merge(project: &Path, sandbox: &Path, overwrite: bool) -> Result<MergeOutcome, WorktreeError> {
    let changes = sandbox_changes(sandbox)?;
    let files = conflicts(project, sandbox, &changes)?;
    if !files.is_empty() && !overwrite {
        return Ok(MergeOutcome::Conflict { files });
    }
    for change in &changes {
        let target = project.join(&change.path);
        if change.is_deleted {
            remove_file(&target)?;
            continue;
        }
        if let Some(parent) = target.parent() {
            fs::create_dir_all(parent)?;
        }
        fs::copy(sandbox.join(&change.path), target)?;
    }
    Ok(MergeOutcome::Merged {
        commit: git(sandbox, &["rev-parse", "HEAD"])?.trim().to_string(),
    })
}

pub fn remove(sandbox: &Path, worktrees: &[Worktree]) -> Result<(), WorktreeError> {
    let agents: Vec<Worktree> = worktrees
        .iter()
        .filter(|worktree| !worktree::same_path(&worktree.path, sandbox))
        .cloned()
        .collect();
    if sandbox.join(".git").is_dir() {
        worktree::delete(sandbox, &agents)?;
    }
    remove_dir(sandbox)
}

fn sandbox_changes(sandbox: &Path) -> Result<Vec<Change>, WorktreeError> {
    let listing = git(sandbox, &["diff", "--name-status", "-z", "--no-renames", BASELINE])?;
    let fields: Vec<&str> = listing.split_terminator('\0').collect();
    let tracked = fields.chunks(2).map(|pair| Change {
        path: pair[1].to_string(),
        is_deleted: pair[0] == "D",
    });
    let untracked = git(sandbox, &["ls-files", "--others", "--exclude-standard", "-z"])?;
    let added = untracked.split_terminator('\0').map(|path| Change {
        path: path.to_string(),
        is_deleted: false,
    });
    Ok(tracked
        .chain(added)
        .filter(|change| !is_heavy(&change.path))
        .collect())
}

fn is_heavy(path: &str) -> bool {
    path.split('/').any(|part| HEAVY.contains(&part))
}

fn conflicts(project: &Path, sandbox: &Path, changes: &[Change]) -> Result<Vec<String>, WorktreeError> {
    let mut files = Vec::new();
    for change in changes {
        let baseline = run(sandbox, &["show", &format!("{BASELINE}:{}", change.path)])?;
        let baseline = baseline.status.success().then_some(baseline.stdout);
        let original = match fs::read(project.join(&change.path)) {
            Ok(bytes) => Some(bytes),
            Err(error) if error.kind() == ErrorKind::NotFound => None,
            Err(error) => return Err(error.into()),
        };
        if baseline != original {
            files.push(change.path.clone());
        }
    }
    files.sort();
    Ok(files)
}

fn remove_file(path: &Path) -> Result<(), WorktreeError> {
    match fs::remove_file(path) {
        Err(error) if error.kind() != ErrorKind::NotFound => Err(error.into()),
        _ => Ok(()),
    }
}

fn remove_dir(path: &Path) -> Result<(), WorktreeError> {
    match fs::remove_dir_all(path) {
        Err(error) if error.kind() != ErrorKind::NotFound => Err(error.into()),
        _ => Ok(()),
    }
}
