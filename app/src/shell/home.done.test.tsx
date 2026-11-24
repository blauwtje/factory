import { afterEach, beforeEach, expect, test } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { doneToday } from "@/shell/Home";
import { Shell } from "@/shell/Shell";
import type { ProjectSummary, SessionSummary } from "@/shell/types";

const NOW = new Date(2026, 5, 15, 14, 0, 0).getTime() / 1000;
const at = (day: number, hour: number) => new Date(2026, 5, day, hour, 0, 0).getTime() / 1000;
const project: ProjectSummary = { path: "~/code/app", name: "app", sessions: [] };
const entries = (sessions: SessionSummary[]) => sessions.map((session) => ({ project, session }));
const session = (id: string, status: SessionSummary["status"], lastActiveAt: number): SessionSummary => ({ id, title: id, status, createdAt: 1, lastActiveAt });

beforeEach(() => {
  mockIPC(
    (cmd) => {
      if (cmd === "list_projects" || cmd === "list_agents" || cmd === "list_jobs") return [];
    },
    { shouldMockEvents: true },
  );
});

afterEach(async () => {
  cleanup();
  localStorage.clear();
  await act(async () => {});
  clearMocks();
});

async function mountShell(sessions: SessionSummary[]) {
  render(<Shell projects={[{ ...project, sessions }]} />);
  await act(async () => {});
}

test("doneToday counts merged sessions active on today's local date only", () => {
  const list = entries([session("a", "merged", at(15, 1)), session("b", "merged", at(15, 13)), session("c", "merged", at(14, 23)), session("d", "done", at(15, 9))]);
  expect(doneToday(list, NOW)).toBe(2);
});

test("Home shows Done today as a muted line when sessions were merged today", async () => {
  const stamp = Date.now() / 1000;
  await mountShell([session("a", "merged", stamp), session("b", "merged", stamp), session("c", "building", stamp)]);
  expect(screen.getByText("Done today: 2 merged")).not.toBeNull();
});

test("Home shows no Done today line when nothing was merged today", async () => {
  await mountShell([session("a", "building", Date.now() / 1000)]);
  expect(screen.queryByText(/Done today/)).toBeNull();
});

test("Home says nothing needs you when sessions exist but none need you or run", async () => {
  await mountShell([session("a", "merged", 1)]);
  expect(screen.getByText("Nothing needs you right now.")).not.toBeNull();
  expect(screen.getByText(/start something new/i)).not.toBeNull();
});

test("Home hides the empty state while a session needs you or runs", async () => {
  await mountShell([session("a", "building", Date.now() / 1000)]);
  expect(screen.queryByText("Nothing needs you right now.")).toBeNull();
});
