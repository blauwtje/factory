import { open } from "@tauri-apps/plugin-dialog";
import { Check, Copy, FolderOpen } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { addProject, claudeInfo, listAccounts, listJobs, listProjects, onAccounts, refreshAccounts, type Account, type RecentProject } from "@/ipc";
import { useDefaultInterface, usePref, type Interface } from "@/lib/prefs";
import { cn } from "@/lib/utils";
import { Mark, ProjectAvatar } from "@/shell/brand";
import "./onboarding.css";

const INSTALL = "curl -fsSL https://claude.ai/install.sh | bash";
const LOGIN = "claude auth login";

type StepId = "cli" | "account" | "look" | "project" | "interface" | "factory";

export function useFirstRun(hasSessions: boolean) {
  const [done, setDone] = usePref("onboardingDone", false);
  const [storedJobs, setStoredJobs] = useState<number | null>(null);
  const hasAnySession = hasSessions || (storedJobs ?? 0) > 0;
  const needsCheck = !done && !hasSessions;

  useEffect(() => {
    if (!done && hasAnySession) setDone(true);
  }, [done, hasAnySession, setDone]);

  useEffect(() => {
    if (!needsCheck) return;
    listJobs().then(
      (rows) => setStoredJobs((rows ?? []).length),
      () => setStoredJobs(-1),
    );
  }, [needsCheck]);

  const firstRun = done || hasAnySession ? false : storedJobs === null ? null : storedJobs === 0;
  return { firstRun, finish: () => setDone(true) };
}

async function missingSteps(): Promise<StepId[]> {
  const [cli, accounts] = await Promise.allSettled([claudeInfo(), listAccounts()]);
  const missing: StepId[] = [];
  if (cli.status === "rejected") missing.push("cli");
  if (accounts.status === "rejected" || (accounts.value ?? []).length === 0) missing.push("account");
  return missing;
}

export function OnboardingFlow({ onFinish }: { onFinish: (projectPath?: string) => void }) {
  const [steps, setSteps] = useState<StepId[] | null>(null);
  const [index, setIndex] = useState(0);
  const [project, setProject] = useState<RecentProject>();

  useEffect(() => {
    void missingSteps().then((missing) => setSteps([...missing, "look", "project", "interface", "factory"]));
  }, []);

  if (!steps) return null;
  const step = steps[index];
  const next = () => setIndex((current) => Math.min(current + 1, steps.length - 1));

  return (
    <section aria-label="Get started" className="@container h-full overflow-y-auto">
      <div className="mx-auto flex min-h-full w-full max-w-xl flex-col justify-center gap-6 px-8 py-10">
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-label font-medium text-ink">
            <Mark className="size-5" />
            Welcome to Factory
          </span>
          <Progress index={index} total={steps.length} />
        </div>
        <div key={step} data-enter="forward" className="flex flex-col gap-5">
          {step === "cli" && <CliStep onFound={next} onSkip={next} />}
          {step === "account" && <AccountStep onNext={next} />}
          {step === "look" && <LookStep onNext={next} />}
          {step === "project" && <ProjectStep project={project} onProject={setProject} onNext={next} />}
          {step === "interface" && <InterfaceStep onNext={next} />}
          {step === "factory" && <FactoryStep onStart={() => onFinish(project?.path)} />}
        </div>
      </div>
    </section>
  );
}

function Progress({ index, total }: { index: number; total: number }) {
  return (
    <span className="flex items-center gap-2.5">
      <span aria-hidden className="flex items-center gap-1">
        {Array.from({ length: total }, (_, dot) => (
          <span
            key={dot}
            className={cn("h-1.5 rounded-full transition-[background-color] duration-(--duration-menu) ease-(--ease-out) motion-reduce:transition-none", dot === index ? "w-4 bg-ink" : dot < index ? "w-1.5 bg-muted" : "w-1.5 bg-edge")}
          />
        ))}
      </span>
      <span className="text-caption text-faint tabular-nums">
        Step {index + 1} of {total}
      </span>
    </span>
  );
}

function StepHeader({ title, description }: { title: string; description: string }) {
  return (
    <header className="flex flex-col gap-1.5">
      <h1 className="text-heading font-medium text-ink">{title}</h1>
      <p className="text-body text-muted">{description}</p>
    </header>
  );
}

function Actions({ children, onSkip }: { children: ReactNode; onSkip?: () => void }) {
  return (
    <div className="flex items-center justify-end gap-2">
      {onSkip && (
        <Button type="button" variant="ghost" size="sm" onClick={onSkip}>
          Skip
        </Button>
      )}
      {children}
    </div>
  );
}

function Status({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <p className="flex items-center gap-2 text-label text-muted">
      <span aria-hidden className={cn("status-dot size-2 rounded-full", ok ? "bg-done" : "bg-approval")} />
      {children}
    </p>
  );
}

function Command({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center gap-2 rounded-lg border border-edge bg-well py-1.5 pr-1.5 pl-3">
      <code className="min-w-0 flex-1 truncate font-mono text-label text-ink">{text}</code>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        aria-label={copied ? "Copied" : "Copy command"}
        onClick={() => void navigator.clipboard.writeText(text).then(() => setCopied(true))}
      >
        {copied ? <Check /> : <Copy />}
      </Button>
    </div>
  );
}

function CliStep({ onFound, onSkip }: { onFound: () => void; onSkip: () => void }) {
  const [checking, setChecking] = useState(false);
  const [checked, setChecked] = useState(false);

  function recheck() {
    setChecking(true);
    claudeInfo().then(onFound, () => {
      setChecked(true);
      setChecking(false);
    });
  }

  return (
    <>
      <StepHeader title="Install the Claude CLI" description="Every session runs through Claude Code. Install it in a terminal, then check again." />
      <Command text={INSTALL} />
      <Status ok={false}>{checked ? "Still not found. Open a new terminal after installing, then check again." : "Claude Code was not found on this computer."}</Status>
      <Actions onSkip={onSkip}>
        <Button type="button" variant="primary" size="sm" disabled={checking} onClick={recheck}>
          Re-check
        </Button>
      </Actions>
    </>
  );
}

function AccountStep({ onNext }: { onNext: () => void }) {
  const [account, setAccount] = useState<Account>();
  const [checking, setChecking] = useState(false);

  useEffect(() => onAccounts((accounts) => setAccount(accounts[0])), []);

  function recheck() {
    setChecking(true);
    void refreshAccounts()
      .then(listAccounts)
      .then((accounts) => setAccount(accounts[0]))
      .finally(() => setChecking(false));
  }

  return (
    <>
      <StepHeader title="Connect your Claude account" description="Sign in with your Claude subscription. Run this in a terminal and follow the browser prompt." />
      <Command text={LOGIN} />
      <Status ok={account !== undefined}>{account ? `Signed in as ${account.email ?? account.label}` : "Waiting for you to sign in"}</Status>
      <Actions onSkip={account ? undefined : onNext}>
        {!account && (
          <Button type="button" variant="secondary" size="sm" disabled={checking} onClick={recheck}>
            Check again
          </Button>
        )}
        <Button type="button" variant="primary" size="sm" disabled={!account} onClick={onNext}>
          Continue
        </Button>
      </Actions>
    </>
  );
}

function Choice({ label, hint, checked, onSelect, children }: { label: string; hint: string; checked: boolean; onSelect: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      onClick={onSelect}
      className="group flex flex-col gap-2.5 rounded-xl text-left ui-focus"
    >
      <span
        aria-hidden
        className={cn(
          "relative aspect-[8/5] w-full overflow-hidden rounded-xl shadow-card outline-2 outline-offset-0 transition-[outline-color,outline-offset] duration-(--duration-press) ease-(--ease-out)",
          checked ? "outline-offset-2 outline-accent" : "outline-transparent group-hover:outline-edge",
        )}
      >
        {children}
      </span>
      <span className="flex flex-col gap-0.5 px-0.5">
        <span className={cn("text-body", checked ? "font-medium text-ink" : "text-muted")}>{label}</span>
        <span className="text-label text-faint">{hint}</span>
      </span>
    </button>
  );
}

function SchemeMini({ scheme }: { scheme: "light" | "dark" }) {
  return (
    <span className={cn(scheme === "light" ? "scheme-light" : "scheme-dark", "absolute inset-0 flex gap-1.5 bg-frame p-2")}>
      <span className="flex w-1/4 shrink-0 flex-col gap-1.5 p-1">
        <span className="h-1.5 w-3/4 rounded-full bg-edge" />
        <span className="h-1.5 w-1/2 rounded-full bg-edge" />
      </span>
      <span className="flex flex-1 flex-col gap-2 rounded-md bg-surface p-2.5 shadow-[0_0_0_1px_var(--edge)]">
        <span className="h-1.5 w-2/3 rounded-full bg-ink/70" />
        <span className="h-1.5 w-1/2 rounded-full bg-muted/50" />
        <span className="mt-auto h-3 w-8 self-end rounded-sm bg-accent" />
      </span>
    </span>
  );
}

function LookStep({ onNext }: { onNext: () => void }) {
  const [theme, setTheme] = usePref("theme", "system");
  return (
    <>
      <StepHeader title="Choose your look" description="Pick what is easiest on your eyes. You can change it later in Settings." />
      <div role="radiogroup" aria-label="Appearance" className="grid grid-cols-2 gap-4">
        <Choice label="Light" hint="Bright and paper-like" checked={theme === "light"} onSelect={() => setTheme("light")}>
          <SchemeMini scheme="light" />
        </Choice>
        <Choice label="Dark" hint="Calm in low light" checked={theme === "dark"} onSelect={() => setTheme("dark")}>
          <SchemeMini scheme="dark" />
        </Choice>
      </div>
      <Actions>
        <Button type="button" variant="primary" size="sm" onClick={onNext}>
          Continue
        </Button>
      </Actions>
    </>
  );
}

function ProjectStep({ project, onProject, onNext }: { project?: RecentProject; onProject: (project: RecentProject) => void; onNext: () => void }) {
  async function choose() {
    const folder = await open({ directory: true });
    if (!folder) return;
    await addProject(folder);
    const added = (await listProjects()).find((known) => known.path === folder);
    if (added) onProject(added);
  }

  return (
    <>
      <StepHeader title="Add your first project" description="Choose a folder to work in. A git repository gets its own branch per session; any other folder works too." />
      {project ? (
        <div className="flex items-center gap-3 rounded-xl border border-edge bg-raised/70 p-3">
          <ProjectAvatar name={project.name} className="size-8 rounded-lg text-label" />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-body font-medium text-ink">{project.name}</span>
            <span className="truncate font-mono text-caption text-faint">{project.path}</span>
          </span>
          <span className="shrink-0 rounded-md bg-well px-2 py-0.5 text-caption text-muted">{project.is_git ? "Git repository" : "Folder without git"}</span>
          <Button type="button" variant="ghost" size="sm" onClick={() => void choose()}>
            Change
          </Button>
        </div>
      ) : (
        <Button type="button" variant="outline" className="h-20 border-dashed text-muted" onClick={() => void choose()}>
          <FolderOpen />
          Choose folder
        </Button>
      )}
      <Actions onSkip={project ? undefined : onNext}>
        <Button type="button" variant="primary" size="sm" disabled={!project} onClick={onNext}>
          Continue
        </Button>
      </Actions>
    </>
  );
}

function ChatMini() {
  return (
    <span className="absolute inset-0 flex flex-col gap-1.5 bg-surface p-2.5 shadow-[inset_0_0_0_1px_var(--edge)]">
      <span className="h-3 w-1/2 self-end rounded-md bg-well" />
      <span className="h-1.5 w-4/5 rounded-full bg-ink/60" />
      <span className="h-1.5 w-3/5 rounded-full bg-muted/50" />
      <span className="mt-auto flex h-4 items-center justify-end rounded-md border border-edge px-1">
        <span className="size-2 rounded-full bg-accent" />
      </span>
    </span>
  );
}

function CliMini() {
  return (
    <span className="scheme-dark absolute inset-0 flex flex-col gap-1.5 bg-frame p-2.5 font-mono text-micro text-muted">
      <span className="text-ink">&gt; claude</span>
      <span className="h-1.5 w-3/4 rounded-full bg-muted/50" />
      <span className="h-1.5 w-1/2 rounded-full bg-muted/50" />
      <span className="mt-auto flex items-center gap-1 text-ink">
        &gt;
        <span className="onboarding-caret h-2.5 w-1.5 bg-ink/80" />
      </span>
    </span>
  );
}

function InterfaceStep({ onNext }: { onNext: () => void }) {
  const [face, setFace] = useDefaultInterface();
  const pick = (next: Interface) => () => setFace(next);
  return (
    <>
      <StepHeader title="Chat or CLI?" description="Both run the same Claude Code. Pick the view you like to work in; each project can override it." />
      <div role="radiogroup" aria-label="Default interface" className="grid grid-cols-2 gap-4">
        <Choice label="Chat" hint="Messages, cards and a composer" checked={face === "chat"} onSelect={pick("chat")}>
          <ChatMini />
        </Choice>
        <Choice label="CLI" hint="The Claude Code terminal" checked={face === "cli"} onSelect={pick("cli")}>
          <CliMini />
        </Choice>
      </div>
      <Actions>
        <Button type="button" variant="primary" size="sm" onClick={onNext}>
          Continue
        </Button>
      </Actions>
    </>
  );
}

function FactoryStep({ onStart }: { onStart: () => void }) {
  return (
    <>
      <StepHeader title="Meet Factory" description="Normal is where you work with Claude directly. Switch to Factory on Home when you want agents to plan, build, review and merge a change for you." />
      <div aria-hidden className="onboarding-morph flex flex-col gap-3 rounded-xl border border-edge bg-raised/70 p-4">
        <span className="relative grid h-7 w-fit grid-cols-2 items-center rounded-lg bg-well p-0.5 text-label font-medium">
          <span className="onboarding-thumb absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded-md bg-surface shadow-[0_0_0_1px_var(--edge)]" />
          <span className="relative px-3 text-center">Normal</span>
          <span className="relative px-3 text-center">Factory</span>
        </span>
        <span className="onboarding-card flex flex-col justify-between rounded-lg border border-edge bg-surface p-3">
          <span className="flex flex-col gap-1.5">
            <span className="h-1.5 w-2/3 rounded-full bg-muted/50" />
            <span className="onboarding-brief h-1.5 w-1/2 rounded-full bg-muted/50" />
            <span className="onboarding-brief h-1.5 w-3/5 rounded-full bg-muted/50" />
          </span>
          <span className="h-4 w-12 self-end rounded-md bg-edge" />
        </span>
      </div>
      <Actions>
        <Button type="button" variant="primary" size="sm" onClick={onStart}>
          Start working
        </Button>
      </Actions>
    </>
  );
}
