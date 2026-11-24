import type { JobStatus } from "./types";

export type Stage = { index: 0 | 1 | 2 | 3; label: "Plan" | "Build" | "Review" | "Merged" };

const PLAN: Stage = { index: 0, label: "Plan" };
const BUILD: Stage = { index: 1, label: "Build" };
const REVIEW: Stage = { index: 2, label: "Review" };
const MERGED: Stage = { index: 3, label: "Merged" };

const STAGES = {
  planning: PLAN,
  awaiting_approval: PLAN,
  building: BUILD,
  waiting: BUILD,
  failed: BUILD,
  done: REVIEW,
  merged: MERGED,
} as const satisfies Record<JobStatus, Stage>;

export function stageOf(status: JobStatus): Stage {
  return STAGES[status];
}
