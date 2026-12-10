import type { ReactNode, RefObject } from "react";
import { Popover, PopoverContent } from "@/components/ui/popover";
import type { BackgroundTask } from "@/chat/types";
import type { Tokens } from "@/ipc";
import { AgentsSection } from "./AgentsSection";
import { ContextSection, contextHeading, useContextUsage } from "./ContextMeter";
import { McpSection, useMcpServers } from "./McpStatus";
import type { AgentRow } from "./types";

type Props = {
  agent: AgentRow;
  agents: AgentRow[];
  asking: Set<string>;
  tokens: Map<string, Tokens>;
  sessionTotal?: Tokens;
  shells: ReadonlyMap<string, BackgroundTask[]>;
  onSelect: (id: string) => void;
  onCustomizeMcp?: () => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  anchor: RefObject<HTMLElement | null>;
};

function Section({ name, heading, children }: { name: string; heading: string; children: ReactNode }) {
  return (
    <section aria-label={name} className="flex flex-col gap-1.5">
      <p className="px-2 text-label font-medium text-ink">{heading}</p>
      {children}
    </section>
  );
}

export function SessionStatusMenu({ agent, agents, asking, tokens, sessionTotal, shells, onSelect, onCustomizeMcp, open, onOpenChange, anchor }: Props) {
  const usage = useContextUsage(agent.id);
  const { servers, reconnect } = useMcpServers(agent.id);
  const subagents = agents.filter((other) => other.kind !== "lead");
  const shellRows = agents.flatMap((other) => (shells.get(other.id) ?? []).map((task) => ({ agent: other, task })));
  const pick = (id: string) => {
    onOpenChange(false);
    onSelect(id);
  };
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
        <PopoverContent anchor={anchor} align="end" aria-label="Session status" className="max-h-[min(40rem,80vh)] w-80 gap-4 overflow-y-auto p-2">
          <Section name="Agents" heading="Agents">
            <AgentsSection subagents={subagents} shellRows={shellRows} current={agent} asking={asking} tokens={tokens} onSelect={pick} />
          </Section>
          <Section name="Context" heading={usage ? contextHeading(usage) : "Context"}>
            <ContextSection usage={usage} tokens={sessionTotal} />
          </Section>
          <Section name="MCP" heading="MCP">
            <McpSection servers={servers} onReconnect={reconnect} onCustomize={onCustomizeMcp} />
          </Section>
        </PopoverContent>
    </Popover>
  );
}
