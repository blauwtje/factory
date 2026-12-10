import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Tabs } from "@base-ui/react/tabs";
import { ChatView, sendToAgent, type Focus } from "@/chat/ChatView";
import { ArrowLeft, Users, X } from "lucide-react";
import { Group, Panel, Separator } from "react-resizable-panels";
import { toast } from "sonner";
import { approvePlan, archiveJob, deleteJob, endSession, jobChanges, listAgents, listJobs, jobOverlaps, mergeForecast, mergeJob, onAgentEvent, renameJob, resolveConflicts, onTokens, sessionTokens, type JobRow, type Overlap, type SessionTokens } from "@/ipc";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent } from "@/components/ui/popover";
import { useRise } from "@/lib/motion";
import { readPersisted } from "@/lib/persisted";
import { cached, remember } from "@/lib/cache";
import { DeleteSessionDialog } from "@/shell/DeleteSessionDialog";
import { usePane } from "@/shell/pane";
import { useSessionActions } from "@/shell/shortcuts";
import type { PlanPhase } from "@/chat/PlanCard";
import type { BackgroundTask, StreamEvent } from "@/chat/types";
import { TerminalView } from "@/terminal/TerminalView";
import { AgentControls } from "./AgentControls";
import { ApprovalBar } from "./ApprovalBar";
import { BranchChip } from "./BranchChip";
import { BusTimeline } from "./BusTimeline";
import { ChangesPanel } from "./ChangesPanel";
import { FactoryProgress } from "./FactoryProgress";
import { PullRequestMenuItem, useJobLinks } from "./PullRequestChips";
import { MergedMoment } from "./MergedMoment";
import { ActionButton, MergeConflictDialog, SandboxLabel, SessionHeader, SessionMenu, SessionStatus, type Action } from "./SessionBar";
import { SessionStatusMenu } from "./SessionStatusMenu";
import { SettingsBanner } from "./SettingsBanner";
import { describeOverlap, summarize, type Summary } from "./summary";
import { agentLabel, type AgentRow, type BusMessage, type JobState, type MergeForecast, type MergeOutcome } from "./types";

const BUS_LABELS: Record<string, (name: string) => string> = {
  spawn_agent: (name) => `started ${name}`,
  send_to_agent: (name) => `sent a message to ${name}`,
  set_agent_model: (name) => `changed the model of ${name}`,
  plan_ready: () => "marked the plan ready for approval",
};

const PLAN_PHASES: Record<JobState["status"], PlanPhase> = {
  planning: "draft",
  awaiting_approval: "review",
  building: "building",
  done: "done",
  merged: "done",
  failed: "draft",
};

const planPhase = (job?: JobState) => job && PLAN_PHASES[job.status];

const BUS_TOOL = /^mcp__factory__(spawn_agent|send_to_agent|set_agent_model|plan_ready)$/;

function toBusMessage(agentId: string, event: StreamEvent): BusMessage | undefined {
  if (!("ToolUse" in event)) return;
  const { id, name, input } = event.ToolUse;
  const tool = BUS_TOOL.exec(name)?.[1];
  if (!tool) return;
  const target = typeof input.name === "string" ? input.name : "";
  return { id, text: [tool, input.name].filter(Boolean).join(" "), label: BUS_LABELS[tool](target), agentId, target, at: Date.now() };
}

type Props = {
  jobId: string;
  focus?: Focus;
  onCustomizeMcp?: () => void;
  onNew?: () => void;
  onHome?: () => void;
  onChanged?: (removedId?: string) => void;
  onClose?: () => void;
  onOpenInSplit?: () => void;
};

const TERMINAL_VIEWS = new Set(["terminal", "shell"]);

const hasTrackedChanges = (job: JobRow) => job.workspace !== "direct" && !job.cleaned_up && job.status !== "merged";

async function attemptToast(task: Promise<unknown>, failure: string) {
  try {
    await task;
    return true;
  } catch (reason) {
    toast.error(failure, { description: String(reason) });
    return false;
  }
}

export function JobView({ jobId, focus, onCustomizeMcp, onNew, onHome, onChanged, onClose, onOpenInSplit }: Props) {
  const { inset } = usePane();
  const { hidden, shown, presence } = useRise();
  const [agents, setAgents] = useState<AgentRow[] | undefined>(() => cached(`agents:${jobId}`));
  const [job, setJob] = useState<JobRow | undefined>(() => readPersisted<JobRow[]>("jobs")?.find((j) => j.id === jobId));
  const [outcome, setOutcome] = useState<MergeOutcome>();
  const [forecast, setForecast] = useState<MergeForecast>();
  const [overlaps, setOverlaps] = useState<Overlap[]>([]);
  const [selection, setSelection] = useState<{ id?: string; focus?: Focus }>({});
  const [busMessages, setBusMessages] = useState<BusMessage[]>([]);
  const [activityOpen, setActivityOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [changesOpen, setChangesOpen] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [conflicts, setConflicts] = useState<string[]>();
  const [editingTitle, setEditingTitle] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const menuAnchor = useRef<HTMLButtonElement>(null);
  const [failure, setFailure] = useState<Summary>();
  const [asking, setAsking] = useState<Set<string>>(new Set());
  const [questioning, setQuestioning] = useState<Set<string>>(new Set());
  const [shells, setShells] = useState<ReadonlyMap<string, BackgroundTask[]>>(new Map());

  const [sessionTotals, setSessionTotals] = useState<SessionTokens>();
  const links = useJobLinks(jobId);

  useEffect(() => {
    const loadTokens = () => sessionTokens(jobId).then(setSessionTotals, () => undefined);
    loadTokens();
    return onTokens((id) => id === jobId && loadTokens());
  }, [jobId]);

  const load = useCallback(
    () =>
      Promise.all([
        listAgents(jobId).then((rows) => {
          setAgents(remember(`agents:${jobId}`, rows));
        }),
        listJobs().then((jobs) => {
          const found = jobs.find((j) => j.id === jobId);
          setJob(found);
          if (found?.status === "done") mergeForecast(jobId).then(setForecast, () => undefined);
          if (found && found.status !== "merged") jobOverlaps(jobId).then((list) => setOverlaps(list ?? []), () => undefined);
          if (!found || !hasTrackedChanges(found)) return setHasChanges(false);
          Promise.all([jobChanges(jobId, { kind: "branch" }), jobChanges(jobId, { kind: "uncommitted" })]).then(
            (scopes) => setHasChanges(scopes.some((files) => (files?.length ?? 0) > 0)),
            () => undefined,
          );
        }),
      ]),
    [jobId],
  );
  const roster = agents ?? [];
  const newestLead = roster.filter((a) => a.kind === "lead").at(-1);
  const setSelected = (id?: string) => setSelection({ id, focus });
  const focused = focus && selection.focus !== focus && agents?.some((agent) => agent.id === focus.agentId);
  const selected = focused ? focus.agentId : selection.id;

  const refresh = load;

  useEffect(() => {
    load();
  }, [load]);

  useEffect(
    () =>
      onAgentEvent(({ agent_id, event }) => {
        if ("Tasks" in event) setShells((current) => new Map(current).set(agent_id, event.Tasks.tasks));
        if ("Init" in event) setShells((current) => new Map(current).set(agent_id, []));
        setAsking((current) => {
          const next = new Set(current);
          if ("ControlRequest" in event) next.add(agent_id);
          else next.delete(agent_id);
          return next;
        });
        setQuestioning((current) => {
          const next = new Set(current);
          if ("ControlRequest" in event && event.ControlRequest.tool_name === "AskUserQuestion") next.add(agent_id);
          else next.delete(agent_id);
          return next;
        });
        const message = toBusMessage(agent_id, event);
        if (message) setBusMessages((messages) => [...messages, message]);
        if (message || "Init" in event || "Result" in event) load();
      }),
    [load],
  );

  const attempt = (title: string, run: () => Promise<void>) => async () => {
    try {
      await run();
      setFailure(undefined);
    } catch (error) {
      setFailure({ tone: "failed", title, detail: String(error) });
    }
  };
  const approve = attempt("Approve failed", async () => {
    await approvePlan(jobId);
    await refresh();
  });
  const sandboxConflicts = job?.workspace === "sandbox" && forecast && forecast !== "Clean" ? forecast.Conflict.files : undefined;
  const finishMerge = async (overwrite: boolean) => {
    const result = await mergeJob(jobId, overwrite);
    if ("Conflict" in result && job?.workspace === "sandbox") setConflicts(result.Conflict.files);
    else setOutcome(result);
    await refresh();
  };
  const merge = attempt("Merge failed", async () => {
    if (sandboxConflicts) return setConflicts(sandboxConflicts);
    await finishMerge(false);
  });
  const overwrite = attempt("Merge failed", async () => {
    setConflicts(undefined);
    await finishMerge(true);
  });
  const resolve = attempt("Resolve failed", async () => {
    await resolveConflicts(jobId);
    setOutcome(undefined);
    setForecast(undefined);
    await refresh();
  });

  const retry = attempt("Retry failed", async () => {
    if (newestLead) await sendToAgent(newestLead.id, "Try again.");
    await refresh();
  });

  const current = roster.find((a) => a.id === selected) ?? newestLead ?? roster[0];
  const orchestrated = job?.mode === "auto" || job?.mode === "team";
  const progress = orchestrated && selected === undefined;
  const team = roster.filter((agent) => agent.kind !== "lead");
  const progressAgents = newestLead ? [newestLead, ...team] : team;
  const rawSummary = failure ?? (job && summarize(job, roster, asking, outcome, forecast, questioning));
  const merged = outcome !== undefined && "Merged" in outcome;
  const showMoment = job !== undefined && onNew !== undefined && onHome !== undefined && merged;
  const conflicting = (outcome && "Conflict" in outcome) || (forecast && forecast !== "Clean");
  const working = roster.some((agent) => agent.status === "running");
  const reviewable = job !== undefined && hasTrackedChanges(job);
  const toggleChanges = () => setChangesOpen((open) => !open);
  const action: Action | undefined =
    job?.status === "awaiting_approval"
      ? { kind: "approve", run: approve }
      : !hasChanges || merged || !reviewable
        ? undefined
        : !changesOpen
          ? { kind: "review", run: async () => setChangesOpen(true) }
          : job.status === "done"
            ? { kind: "merge", run: merge, confirm: !sandboxConflicts }
            : undefined;
  const terminal = TERMINAL_VIEWS.has(job?.view ?? "chat");
  useSessionActions({
    approve: action?.kind === "approve" ? approve : undefined,
    merge: action?.kind === "merge" ? merge : undefined,
    stop:
      terminal || !newestLead
        ? undefined
        : attempt("Stop failed", async () => {
            await invoke("interrupt_agent", { agent_id: newestLead.id });
          }),
    diff: reviewable ? toggleChanges : undefined,
  });
  const canResolve = job?.status === "done" && conflicting && !working && job.workspace !== "sandbox";
  const sessionAction = job?.status === "failed" && !failure ? { run: newestLead ? retry : onNew, label: newestLead ? undefined : "Start again" } : canResolve ? { run: resolve, label: "Let the agent resolve" } : undefined;

  const rename = async (title: string) => {
    setJob((current) => current && { ...current, title });
    if (await attemptToast(renameJob(jobId, title), "Could not rename the session")) onChanged?.();
    await refresh();
  };
  const archive = async () => {
    const archived = !job?.archived;
    if (await attemptToast(archiveJob(jobId, archived), `Could not ${archived ? "archive" : "unarchive"} the session`)) onChanged?.();
  };
  const closeSession = async () => {
    if (await attemptToast(endSession(jobId), "Could not close the session")) onChanged?.();
  };
  const remove = async () => {
    setDeleting(false);
    if (await attemptToast(deleteJob(jobId), "Could not delete the session")) onChanged?.(jobId);
  };
  const label = job?.workspace === "sandbox" ? <SandboxLabel /> : job && current && !job.cleaned_up && job.workspace !== "direct" && job.branch ? <BranchChip branch={job.branch} worktree={current.worktree} agentId={current.id} branchUrl={links?.branch_url} /> : undefined;
  const askers = roster.filter((agent) => asking.has(agent.id));
  const requestShownInChat =
    progress ||
    askers.length > 0 ? askers.every((agent) => agent.id === current?.id) : action?.kind === "approve" && current?.id === newestLead?.id;
  const summary = rawSummary?.tone === "approval" && requestShownInChat ? undefined : rawSummary;

  const tokens = new Map(sessionTotals?.agents.map(({ agent_id, tokens }) => [agent_id, tokens]));
  const latest = busMessages.at(-1);
  const latestSender = latest && (agentLabel(roster.find((agent) => agent.id === latest.agentId) ?? { name: "agent" }));

  return (
    <Tabs.Root value={current?.id ?? null} onValueChange={(id) => setSelected(id === newestLead?.id ? undefined : String(id))} className="flex h-full min-w-0 flex-col">
      <SessionHeader title={job?.title ?? ""} label={label} inset={inset} editing={editingTitle} onEditingChange={setEditingTitle} onRename={(title) => void rename(title)}>
        {action && <ActionButton action={action} />}
        <SessionMenu
          anchor={menuAnchor}
          reviewOpen={changesOpen}
          onReview={reviewable ? toggleChanges : undefined}
          onActivity={busMessages.length > 0 ? () => setActivityOpen(true) : undefined}
          pullRequest={links?.pull_request && <PullRequestMenuItem pullRequest={links.pull_request} />}
          onStatus={() => setStatusOpen(true)}
          onRename={() => setEditingTitle(true)}
          onOpenInSplit={onOpenInSplit}
          archived={job?.archived ?? false}
          onArchive={() => void archive()}
          onCloseSession={() => void closeSession()}
          onDelete={() => setDeleting(true)}
        />
        {onClose && (
          <Button variant="ghost" size="icon-sm" aria-label="Close split" onClick={onClose}>
            <X />
          </Button>
        )}
      </SessionHeader>
      {current && <SessionStatusMenu key={current.id} agent={current} agents={roster} asking={asking} tokens={tokens} sessionTotal={sessionTotals?.total} shells={shells} onSelect={setSelected} onCustomizeMcp={onCustomizeMcp} open={statusOpen} onOpenChange={setStatusOpen} anchor={menuAnchor} />}
      <Popover open={activityOpen} onOpenChange={setActivityOpen}>
        <PopoverContent anchor={menuAnchor} align="end" aria-label="Activity" className="max-h-[min(32rem,70vh)] w-96 overflow-y-auto">
          <BusTimeline messages={busMessages} agents={roster} onSelect={(id) => {
            setActivityOpen(false);
            setSelected(id);
          }} />
        </PopoverContent>
      </Popover>
      <p role="status" className="sr-only">
        {latest && `${latestSender} ${latest.label}`}
      </p>
      <Group orientation="horizontal" className="min-h-0 flex-1">
        <Panel id="conversation" minSize={320}>
          <div className="flex h-full min-h-0 flex-col">
            {agents?.length === 0 && (
              <p className="chat-column flex items-center gap-2 pt-3 text-label text-muted">
                <Users aria-hidden className="size-4 shrink-0 text-faint" />
                No agents yet. The Orchestrator starts them once the plan takes shape.
              </p>
            )}
            {orchestrated && !progress && (
              <div className="chat-column pt-2">
                <Button size="sm" className="-ml-3" onClick={() => setSelected(undefined)}>
                  <ArrowLeft aria-hidden />
                  Back to progress
                </Button>
              </div>
            )}
            {showMoment && <MergedMoment id={job.id} title={job.title} commit={outcome && "Merged" in outcome ? outcome.Merged.commit : undefined} onNew={onNew} onHome={onHome} />}
            {summary && !showMoment && <SessionStatus summary={summary} onRetry={sessionAction?.run} retryLabel={sessionAction?.label} />}
            {current && <SettingsBanner key={current.id} agent={current} onRestart={refresh} />}
            {overlaps.map((overlap) => (
              <p key={overlap.job_id} className="chat-column text-caption text-muted">
                {describeOverlap(overlap)}
              </p>
            ))}
            {progress && job && (
              <div className="min-h-0 flex-1">
                <FactoryProgress
                  status={job.status}
                  failedAt={team.length > 0 ? "Build" : "Plan"}
                  agents={progressAgents}
                  asking={asking}
                  onOpen={setSelected}
                  steering={newestLead?.status === "running"}
                  onSteer={(text) => newestLead && void sendToAgent(newestLead.id, text)}
                />
              </div>
            )}
            <div hidden={progress} className={terminal ? "min-h-0 flex-1" : "mt-2 min-h-0 flex-1"}>
              {roster.map((agent) => (
                <Tabs.Panel key={agent.id} value={agent.id} keepMounted tabIndex={undefined} className="h-full">
                  <motion.div
                    data-motion="agent-panel"
                    initial={false}
                    animate={agent.id === current?.id ? shown : hidden}
                    transition={presence.transition}
                    className="relative h-full"
                  >
                    <AnimatePresence initial={false} mode="popLayout">
                      <motion.div key={terminal && agent.id === newestLead?.id ? "terminal" : "chat"} data-motion="view" className="h-full" {...presence}>
                        {terminal && agent.id === newestLead?.id ? (
                          <TerminalView agentId={agent.id} />
                        ) : (
                          <ChatView
                            agentId={agent.id}
                            project={job?.project_path}
                            focus={focus?.agentId === agent.id ? focus : undefined}
                            planPhase={planPhase(job)}
                            aboveComposer={action?.kind === "approve" && agent.id === newestLead?.id && <ApprovalBar />}
                            composerTools={agent.id === current?.id && <AgentControls key={agent.id} agent={agent} onChange={refresh} />}
                          />
                        )}
                      </motion.div>
                    </AnimatePresence>
                  </motion.div>
                </Tabs.Panel>
              ))}
            </div>
          </div>
        </Panel>
        {changesOpen && job && (
          <>
            <Separator aria-label="Resize review panel" className="relative w-px bg-rule outline-none transition-colors duration-(--duration-press) before:absolute before:inset-y-0 before:-left-1 before:-right-2 hover:bg-accent/50 focus-visible:bg-accent data-[separator=active]:bg-accent" />
            <Panel id="review" defaultSize="45" minSize={320}>
              <ChangesPanel jobId={job.id} leadId={newestLead?.id} />
            </Panel>
          </>
        )}
      </Group>
      <MergeConflictDialog files={conflicts} onCancel={() => setConflicts(undefined)} onOverwrite={overwrite} />
      <DeleteSessionDialog title={job?.title ?? ""} open={deleting} onOpenChange={setDeleting} onConfirm={() => void remove()} />
    </Tabs.Root>
  );
}
