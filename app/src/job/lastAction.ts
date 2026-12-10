import { useSyncExternalStore } from "react";
import type { StreamEvent } from "@/chat/types";
import { inputText, toolKind } from "@/chat/tools";
import { onAgentEvent } from "@/ipc";

const actions = new Map<string, string>();
const listeners = new Set<() => void>();

function actionOf(event: StreamEvent): string | undefined {
  if ("ToolUse" in event) {
    const { name, input } = event.ToolUse;
    const kind = toolKind(name);
    return [kind.running, kind.target && inputText(input, kind.target)].filter(Boolean).join(" ");
  }
  if ("Assistant" in event) return event.Assistant.content.trim().split("\n")[0] || undefined;
}

export function startLastActions() {
  return onAgentEvent(({ agent_id, event }) => {
    const action = actionOf(event);
    if (!action) return;
    actions.set(agent_id, action);
    for (const listener of listeners) listener();
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useLastAction = (agentId: string) => useSyncExternalStore(subscribe, () => actions.get(agentId));
