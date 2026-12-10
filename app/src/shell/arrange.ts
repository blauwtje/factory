import type { ProjectSummary, SessionSummary } from "./types";

export type Entry = { session: SessionSummary; project: ProjectSummary };

export type Arranged = { key: string; label: string; project?: ProjectSummary; entries: Entry[] };

export type Sidebar = { pinned: Entry[]; groups: Arranged[] };

export const needsReply = (session: SessionSummary) => session.needsReply === true || session.status === "awaiting_approval";

export const needsAttention = (session: SessionSummary) => needsReply(session) || session.status === "failed";

const activeAt = (session: SessionSummary) => session.lastActiveAt ?? session.createdAt ?? 0;

const attentionFirst = (a: SessionSummary, b: SessionSummary) => Number(needsAttention(b)) - Number(needsAttention(a)) || activeAt(b) - activeAt(a);

const byEntry = (a: Entry, b: Entry) => attentionFirst(a.session, b.session);

export function arrange(projects: ProjectSummary[]): Sidebar {
  const entries = projects.flatMap((project) => project.sessions.filter((session) => !session.archived).map((session) => ({ session, project })));
  const groups = projects
    .map((project) => ({ key: project.path, label: project.name, project, entries: entries.filter((entry) => entry.project === project && !entry.session.pinned).sort(byEntry) }))
    .filter(({ entries }) => entries.length > 0)
    .sort((a, b) => byEntry(a.entries[0], b.entries[0]));
  return { pinned: entries.filter(({ session }) => session.pinned).sort(byEntry), groups };
}
