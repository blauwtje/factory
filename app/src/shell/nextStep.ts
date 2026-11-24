import type { ProjectSummary, SessionSummary } from "./types";

type Entry = { project: ProjectSummary; session: SessionSummary };

export type NextStep = Entry & { action: string };

const KINDS: { action: string; matches: (session: SessionSummary) => boolean }[] = [
  { action: "Answer the request", matches: (session) => session.needsReply === true && session.status !== "awaiting_approval" },
  { action: "Approve the plan", matches: (session) => session.status === "awaiting_approval" },
  { action: "Look at what failed", matches: (session) => session.status === "failed" },
  { action: "Merge the changes", matches: (session) => session.status === "done" },
];

export function nextStep(entries: Entry[]): NextStep | null {
  const open = entries.filter(({ session }) => !session.archived);
  for (const { action, matches } of KINDS) {
    const oldest = open
      .filter(({ session }) => matches(session))
      .sort((a, b) => (a.session.lastActiveAt ?? 0) - (b.session.lastActiveAt ?? 0))[0];
    if (oldest) return { ...oldest, action };
  }
  return null;
}
