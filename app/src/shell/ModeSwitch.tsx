import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import type { NewJob } from "@/ipc";
import type { Mode } from "@/lib/prefs";
import { cn } from "@/lib/utils";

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

export function ModeSwitch({ value, onChange, className }: Props) {
  const selected = MODES.findIndex((mode) => mode.value === value);
  return (
    <ToggleGroup
      aria-label="Work mode"
      value={[value]}
      onValueChange={([next]) => next && onChange(next as Mode)}
      className={cn("relative flex h-7 w-fit items-center rounded-lg bg-well p-0.5", className)}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0.5 left-0.5 rounded-md bg-surface shadow-[0_0_0_1px_var(--edge)] transition-transform duration-(--duration-menu) ease-(--ease-out) motion-reduce:transition-none"
        style={{ width: `calc((100% - 4px) / ${MODES.length})`, transform: `translateX(${selected * 100}%)` }}
      />
      {MODES.map((mode, index) => (
        <Toggle
          key={mode.value}
          value={mode.value}
          title={`${mode.label} (Cmd+${index + 1})`}
          className="ui-focus-inset relative z-10 h-6 flex-1 rounded-md px-2.5 text-label font-medium whitespace-nowrap text-muted transition-colors duration-(--duration-press) hover:text-ink data-[pressed]:text-ink"
        >
          {mode.label}
        </Toggle>
      ))}
    </ToggleGroup>
  );
}
