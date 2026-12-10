import { Check, X } from "lucide-react";
import type { ReactNode } from "react";
import { Composer } from "@/chat/Composer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { StatusIcon } from "@/shell/status";
import { DOT_STATUS } from "./AgentsSection";
import { useLastAction } from "./lastAction";
import { AgentGlyph } from "./look";
import { factorySteps, type Step, type StepState } from "./phases";
import { AGENT_STATUS_LABELS, agentLabel, type AgentRow, type JobState } from "./types";

type Props = {
  status: JobState["status"];
  failedAt: Step;
  agents: AgentRow[];
  asking: Set<string>;
  onOpen: (agentId: string) => void;
  onSteer: (text: string) => void;
  steering: boolean;
};

const PLACEHOLDER_WHY = "Chosen when the session was created";

const MARK: Record<StepState, string> = {
  done: "bg-done-soft text-done-ink",
  current: "bg-ink text-surface",
  failed: "bg-failed-soft text-failed-ink",
  todo: "border border-edge text-faint",
};

function Stepper({ status, failedAt }: Pick<Props, "status" | "failedAt">) {
  const steps = factorySteps(status, failedAt);
  return (
    <ol aria-label="Factory progress" className="flex items-center gap-2">
      {steps.map(({ step, state }, index) => (
        <li key={step} aria-current={state === "current" || state === "failed" ? "step" : undefined} className="flex min-w-0 flex-1 items-center gap-2">
          <span className={cn("flex size-5 shrink-0 items-center justify-center rounded-full text-caption tabular-nums", MARK[state])}>
            {state === "done" ? <Check aria-hidden className="size-3" strokeWidth={3} /> : state === "failed" ? <X aria-hidden className="size-3" strokeWidth={3} /> : index + 1}
          </span>
          <span className={cn("text-label", state === "todo" ? "text-muted" : "font-medium text-ink", state === "failed" && "text-failed-ink")}>{step}</span>
          {index < steps.length - 1 && <span aria-hidden className="h-px min-w-3 flex-1 bg-rule" />}
        </li>
      ))}
    </ol>
  );
}

function AgentLine({ agent, asking, onOpen }: { agent: AgentRow; asking: boolean; onOpen: (agentId: string) => void }) {
  const lastAction = useLastAction(agent.id);
  const action = agent.status === "running" ? lastAction : undefined;
  const word = asking ? "Needs permission" : AGENT_STATUS_LABELS[agent.status];
  const line = (
    <Button onClick={() => onOpen(agent.id)} className="h-auto w-full justify-start gap-3 rounded-lg px-3 py-2.5 text-left font-normal hover:bg-active">
      <AgentGlyph name={agent.name} role={agent.role} className="size-6 shrink-0 rounded-full [&>svg]:size-3.5" />
      <span className="w-28 shrink-0 truncate font-medium text-ink">{agentLabel(agent)}</span>
      <span className="min-w-0 flex-1 truncate text-label text-muted">{action ?? word}</span>
      <span className="sr-only">{action && word}</span>
      <StatusIcon status={asking ? "awaiting_approval" : DOT_STATUS[agent.status]} />
    </Button>
  );
  if (!agent.why || agent.why === PLACEHOLDER_WHY) return <li>{line}</li>;
  return (
    <li>
      <Tooltip>
        <TooltipTrigger render={line} />
        <TooltipContent side="bottom">{agent.why}</TooltipContent>
      </Tooltip>
    </li>
  );
}

function DecisionCard({ label, title, detail, action, onAction }: { label: string; title: ReactNode; detail: string; action: string; onAction: () => void }) {
  return (
    <Card variant="tinted" tone="approval" className="flex items-center gap-3 px-4 py-3" render={<section aria-label={label} />}>
      <p className="flex min-w-0 flex-1 flex-col gap-0.5 text-label">
        <span className="font-medium text-approval-ink">{title}</span>
        <span className="text-muted">{detail}</span>
      </p>
      <Button variant="outline" size="sm" onClick={onAction}>
        {action}
      </Button>
    </Card>
  );
}

function Decision({ status, agents, asking, onOpen }: Pick<Props, "status" | "agents" | "asking" | "onOpen">) {
  const asker = agents.find((agent) => asking.has(agent.id));
  if (asker) {
    const name = agentLabel(asker);
    return <DecisionCard label="Permission needed" title={`${name} needs permission`} detail="Open its stream to allow or deny the request." action={`Open ${name}`} onAction={() => onOpen(asker.id)} />;
  }
  const lead = agents.find((agent) => agent.kind === "lead");
  if (status !== "awaiting_approval" || !lead) return null;
  return <DecisionCard label="Plan approval" title="Plan ready for approval" detail="Approve it above, or open the plan to ask for changes." action="Open plan" onAction={() => onOpen(lead.id)} />;
}

export function FactoryProgress({ status, failedAt, agents, asking, onOpen, onSteer, steering }: Props) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="chat-column flex flex-col gap-6 pt-6 pb-8">
          <Stepper status={status} failedAt={failedAt} />
          <Decision status={status} agents={agents} asking={asking} onOpen={onOpen} />
          <ul aria-label="Agents" className="-mx-3 flex flex-col gap-0.5">
            {agents.map((agent) => (
              <AgentLine key={agent.id} agent={agent} asking={asking.has(agent.id)} onOpen={onOpen} />
            ))}
          </ul>
        </div>
      </div>
      <div className="chat-column pb-5">
        <Composer working={steering} onSend={onSteer} />
      </div>
    </div>
  );
}
