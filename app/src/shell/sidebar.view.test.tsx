import { afterEach, beforeEach, expect, test } from "vitest";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { Sidebar } from "./Sidebar";
import type { ProjectSummary } from "./types";

const NOW = Date.now() / 1000;
const DAY = 86_400;

const projects: ProjectSummary[] = [
  {
    path: "~/code/app",
    name: "app",
    sessions: [
      { id: "a", title: "Alpha", status: "waiting", createdAt: NOW - 5 * DAY, lastActiveAt: NOW - 5 * DAY },
      { id: "b", title: "Beta", status: "building", createdAt: NOW - 60, lastActiveAt: NOW - 30, branch: "factory/fix-login", contextTokens: 42_300 },
      { id: "c", title: "Gamma", status: "waiting", createdAt: NOW - 3600, lastActiveAt: NOW - 3600, needsReply: true },
      { id: "d", title: "Delta", status: "merged", createdAt: NOW - 2 * 3600, lastActiveAt: NOW - 2 * 3600, archived: true },
    ],
  },
];

beforeEach(() => {
  mockIPC(() => undefined, { shouldMockEvents: true });
});

afterEach(async () => {
  cleanup();
  localStorage.clear();
  await act(async () => {});
  clearMocks();
});

const noop = () => {};

function renderSidebar() {
  render(
    <Sidebar projects={projects} page="home" selectedId={null} onSelect={noop} onHome={noop} onNewSession={noop} onSearch={noop} onSettings={noop} onChanged={noop} />,
  );
}

const titles = () => screen.getAllByTitle(/^(Alpha|Beta|Gamma|Delta)$/).map((node) => node.getAttribute("title"));

test("sessions needing a reply come first, then the most recently active", () => {
  renderSidebar();
  expect(titles()).toEqual(["Gamma", "Beta", "Alpha"]);
});

test("archived sessions never show in the sidebar", () => {
  renderSidebar();
  expect(titles()).not.toContain("Delta");
  expect(screen.queryByRole("button", { name: "View options" })).toBeNull();
});

test("a row is one line with its status word for screen readers and no branch or context", () => {
  renderSidebar();
  const row = screen.getByTitle("Beta");
  expect(within(row).getByText("Working").className).toContain("sr-only");
  expect(within(row).queryByText(/fix-login/)).toBeNull();
  expect(within(row).queryByText(/42k/)).toBeNull();
});
