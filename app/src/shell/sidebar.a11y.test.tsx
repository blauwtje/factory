import { afterEach, beforeEach, expect, test } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { Shell } from "./Shell";
import type { ProjectSummary } from "./types";

const claude = { info: { path: "~/.local/bin/claude", version: "2.1.326" } };
const projects: ProjectSummary[] = [
  {
    path: "~/code/app",
    name: "app",
    sessions: [
      { id: "j1", title: "What agents do", status: "waiting" },
      { id: "j2", title: "Old experiment", status: "merged", createdAt: 1 },
    ],
  },
];

beforeEach(() => {
  mockIPC((cmd) => (["list_roles", "list_projects", "list_jobs", "list_agents"].includes(cmd) ? [] : undefined), { shouldMockEvents: true });
});

afterEach(async () => {
  cleanup();
  localStorage.clear();
  await act(async () => {});
  clearMocks();
});

test("each row's More options button names its session", () => {
  render(<Shell projects={projects} claude={claude} />);
  expect(screen.getByRole("button", { name: "More options for What agents do" })).not.toBeNull();
  expect(screen.getByRole("button", { name: "More options for Old experiment" })).not.toBeNull();
});

test("a merged row is dimmed by its text colour, not by opacity", () => {
  render(<Shell projects={projects} claude={claude} />);
  const row = screen.getByTitle("Old experiment");
  expect(row.className).not.toContain("opacity");
  expect(screen.getByText("Old experiment").className).toContain("text-muted");
});
