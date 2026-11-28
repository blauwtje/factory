import type { NewJob } from "@/ipc";
import type { Mode } from "@/lib/prefs";
import { Segmented } from "./Segmented";

export const MODES: { value: Mode; label: string }[] = [
  { value: "orchestrator", label: "Orchestrator" },
  { value: "chat", label: "Chat" },
  { value: "terminal", label: "Terminal" },
];

export const JOB_OF_MODE: Record<Mode, Required<Pick<NewJob, "mode" | "view">>> = {
  orchestrator: { mode: "auto", view: "chat" },
  chat: { mode: "solo", view: "chat" },
  terminal: { mode: "solo", view: "terminal" },
};

export function modeOfKey(event: { key: string; metaKey: boolean; ctrlKey: boolean }): Mode | undefined {
  if (!event.metaKey && !event.ctrlKey) return undefined;
  return MODES[Number(event.key) - 1]?.value;
}

type Props = { value: Mode; onChange: (mode: Mode) => void; className?: string };

const SEGMENTS = MODES.map((mode, index) => ({ ...mode, title: `${mode.label} (Cmd+${index + 1})` }));

export function ModeSwitch(props: Props) {
  return <Segmented label="Work mode" segments={SEGMENTS} {...props} />;
}
