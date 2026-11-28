import type { NewJob } from "@/ipc";
import type { Mode } from "@/lib/prefs";
import { isMac } from "@/lib/platform";
import { Segmented } from "./Segmented";
import { hintOf } from "./shortcuts";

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

type Props = { value: Mode; onChange: (mode: Mode) => void; label?: string; className?: string; shortcuts?: boolean };

const SEGMENTS = MODES.map((mode, index) => {
  const digit = String(index + 1);
  return {
    ...mode,
    title: `${mode.label} (${hintOf({ modifier: "mod", code: `Digit${digit}`, glyph: digit }).join("+")})`,
    keyshortcuts: `${isMac ? "Meta" : "Control"}+${digit}`,
  };
});

export function ModeSwitch({ label = "Work mode", shortcuts = true, ...props }: Props) {
  return <Segmented label={label} segments={shortcuts ? SEGMENTS : MODES} {...props} />;
}
