import { Check, CheckCircle2, Circle, CircleAlert, CircleX, Loader2 } from "lucide-react";
import { Badge, badgeVariants } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { VariantProps } from "class-variance-authority";
import { STATUS_LABELS, type JobStatus } from "./types";

export const STATUS_TONE = {
  planning: "running",
  waiting: "waiting",
  building: "running",
  awaiting_approval: "approval",
  done: "done",
  merged: "waiting",
  failed: "failed",
} as const satisfies Record<JobStatus, string>;

const BADGE_VARIANT: Record<JobStatus, VariantProps<typeof badgeVariants>["variant"]> = {
  planning: "running",
  waiting: "waiting",
  building: "running",
  awaiting_approval: "approval",
  done: "done",
  merged: "secondary",
  failed: "failed",
};

export function StatusIcon({ status, className }: { status: JobStatus; className?: string }) {
  switch (status) {
    case "planning":
    case "building":
      return <Loader2 aria-hidden data-loader className={cn("size-3.5 shrink-0 animate-spin text-running-ink", className)} />;
    case "awaiting_approval":
      return <CircleAlert aria-hidden className={cn("size-3.5 shrink-0 text-approval-ink", className)} />;
    case "waiting":
      return <Circle aria-hidden className={cn("size-3 shrink-0 text-waiting", className)} />;
    case "done":
      return <CheckCircle2 aria-hidden className={cn("size-3.5 shrink-0 text-done-ink", className)} />;
    case "merged":
      return <Check aria-hidden className={cn("size-3.5 shrink-0 text-faint", className)} />;
    case "failed":
      return <CircleX aria-hidden className={cn("size-3.5 shrink-0 text-failed-ink", className)} />;
  }
}

const DOT_CLASS = {
  running: "bg-running",
  approval: "bg-approval",
  done: "bg-done",
  waiting: "border-[1.5px] border-waiting",
  failed: "bg-failed",
} as const satisfies Record<(typeof STATUS_TONE)[JobStatus], string>;

export const STATUS_WORD: Partial<Record<JobStatus, { word: string; className: string }>> = {
  awaiting_approval: { word: "Review", className: "text-approval-ink" },
  failed: { word: "Failed", className: "text-failed-ink" },
};

export function StatusDot({ status, className }: { status: JobStatus; className?: string }) {
  const tone = STATUS_TONE[status];
  const shape = status === "planning" ? "border-[1.5px] border-dashed border-running bg-transparent" : DOT_CLASS[tone];
  return <span aria-hidden data-tone={tone} className={cn("status-dot relative size-2 shrink-0 rounded-full", shape, className)} />;
}

export function StatusBadge({ status }: { status: JobStatus }) {
  return (
    <Badge variant={BADGE_VARIANT[status]} className="whitespace-nowrap">
      <StatusIcon status={status} />
      {STATUS_LABELS[status]}
    </Badge>
  );
}
