import { cn } from "@/lib/utils";
import { stageOf } from "./stage";
import type { JobStatus } from "./types";

const SEGMENTS = [0, 1, 2, 3];

export function StageTrack({ status, className }: { status: JobStatus; className?: string }) {
  const { index, label } = stageOf(status);
  const failed = status === "failed";
  return (
    <span role="img" aria-label={`Stage ${index + 1} of 4: ${label}`} className={cn("flex shrink-0 items-center gap-0.5", className)}>
      {SEGMENTS.map((segment) => (
        <span key={segment} aria-hidden className={cn("h-1 w-3 rounded-full", segment > index ? "bg-active" : failed && segment === index ? "bg-failed" : "bg-accent")} />
      ))}
    </span>
  );
}
