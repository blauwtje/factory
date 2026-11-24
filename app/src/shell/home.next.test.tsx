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

test("Home shows one Next step card with the title, project and action of the session that needs you most", async () => {
  await mountShell();
  const card = screen.getByRole("region", { name: "Next step" });
  expect(within(card).getByText("Fix login")).not.toBeNull();
  expect(within(card).getByText("app")).not.toBeNull();
  expect(within(card).getByText("Approve the plan")).not.toBeNull();
  expect(card.querySelector("kbd")).toBeNull();
  expect(screen.getByRole("region", { name: "Needs attention" })).not.toBeNull();
});

test("Home shows no Next step card when nothing needs you", async () => {
  await mountShell([{ path: "~/code/app", name: "app", sessions: [{ id: "j3", title: "Add search", status: "building" }] }]);
  expect(screen.queryByRole("region", { name: "Next step" })).toBeNull();
});

test("the Next step session is not listed again under Needs attention", async () => {
  await mountShell();
  const list = screen.getByRole("region", { name: "Needs attention" });
  expect(within(list).queryByText("Fix login")).toBeNull();
  expect(within(list).getByText("Ship the header")).not.toBeNull();
});
