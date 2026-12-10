import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { NewJob } from "@/ipc";
import type { Mode } from "@/lib/prefs";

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

type Props = { value: Mode; onChange: (mode: Mode) => void; label?: string; className?: string };

export function ModeSwitch({ label = "Work mode", value, onChange, className }: Props) {
  return (
    <Select
      items={MODES}
      value={value}
      onValueChange={(next) => {
        if (next) onChange(next);
      }}
    >
      <SelectTrigger aria-label={label} size="default" className={className ?? "min-w-36"}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="end">
        {MODES.map((mode) => (
          <SelectItem key={mode.value} value={mode.value}>
            {mode.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
