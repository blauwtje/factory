import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { cn } from "@/lib/utils";

export type Segment<T extends string> = { value: T; label: string; title?: string; keyshortcuts?: string };

type Props<T extends string> = { label: string; segments: Segment<T>[]; value: T; onChange: (value: T) => void; className?: string };

export function Segmented<T extends string>({ label, segments, value, onChange, className }: Props<T>) {
  const selected = segments.findIndex((segment) => segment.value === value);
  return (
    <ToggleGroup
      aria-label={label}
      value={[value]}
      onValueChange={([next]) => next && onChange(next as T)}
      className={cn("relative isolate grid h-7 w-fit auto-cols-fr grid-flow-col items-center rounded-lg bg-well p-0.5", className)}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0.5 left-0.5 rounded-md bg-surface shadow-[0_0_0_1px_var(--edge)] transition-transform duration-(--duration-menu) ease-(--ease-out) motion-reduce:transition-none"
        style={{ width: `calc((100% - 4px) / ${segments.length})`, transform: `translateX(${selected * 100}%)` }}
      />
      {segments.map((segment) => (
        <Toggle
          key={segment.value}
          value={segment.value}
          title={segment.title}
          aria-keyshortcuts={segment.keyshortcuts}
          className="ui-focus-inset relative z-10 h-6 rounded-md px-2.5 text-label font-medium whitespace-nowrap text-muted transition-colors duration-(--duration-press) hover:text-ink data-[pressed]:text-ink"
        >
          {segment.label}
        </Toggle>
      ))}
    </ToggleGroup>
  );
}
