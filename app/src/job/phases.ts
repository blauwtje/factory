import type { JobState } from "./types";

export const STEPS = ["Plan", "Build", "Review", "Merge"] as const;

export type Step = (typeof STEPS)[number];
export type StepState = "done" | "current" | "failed" | "todo";

const CURRENT: Record<Exclude<JobState["status"], "failed">, number> = {
  planning: 0,
  awaiting_approval: 0,
  building: 1,
  done: 2,
  merged: STEPS.length,
};

export function factorySteps(status: JobState["status"], failedAt: Step = "Plan"): { step: Step; state: StepState }[] {
  const current = status === "failed" ? STEPS.indexOf(failedAt) : CURRENT[status];
  const atCurrent: StepState = status === "failed" ? "failed" : "current";
  return STEPS.map((step, index) => ({ step, state: index < current ? "done" : index === current ? atCurrent : "todo" }));
}
