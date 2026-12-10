import { afterEach, beforeEach, expect, test } from "vitest";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { Shell } from "@/shell/Shell";
import type { ProjectSummary } from "@/shell/types";

const projects: ProjectSummary[] = [
  {
    path: "~/code/app",
    name: "app",
    sessions: [
      { id: "j1", title: "Ship the header", status: "done", createdAt: 30, lastActiveAt: 5 },
      { id: "j2", title: "Fix login", status: "awaiting_approval", createdAt: 20, lastActiveAt: 9 },
      { id: "j3", title: "Add search", status: "building", createdAt: 10, lastActiveAt: 1 },
    ],
  },
];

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

async function mountShell(list: ProjectSummary[] = projects) {
  render(<Shell projects={list} />);
  await act(async () => {});
}

test("Home keeps sessions in the sidebar and does not duplicate Next step, Needs attention, Running, or Recent lists in main", async () => {
  await mountShell();
  const main = screen.getByRole("main");
  const sidebar = screen.getByRole("navigation", { name: "Sessions" });
  expect(within(sidebar).getByText("Fix login")).not.toBeNull();
  expect(within(sidebar).getByText("Ship the header")).not.toBeNull();
  expect(within(sidebar).getByText("Add search")).not.toBeNull();
  for (const title of ["Next step", "Needs attention", "Running", "Recent", "How a session runs"]) {
    expect(within(main).queryByRole("region", { name: title })).toBeNull();
  }
});

test("Home shows onboarding steps only when there are no sessions", async () => {
  await mountShell([]);
  expect(screen.getByRole("region", { name: "How a session runs" })).not.toBeNull();
});
