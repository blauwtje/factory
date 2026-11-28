import { afterEach, beforeEach, expect, test } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { ModeSwitch } from "./ModeSwitch";
import { Sidebar } from "./Sidebar";
import { StatusBadge } from "./status";
import { SettingsPage } from "./SettingsPage";
import type { ProjectSummary } from "./types";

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

function sidebarWith(sessions: ProjectSummary["sessions"], selectedId: string | null) {
  const projects: ProjectSummary[] = [{ path: "~/code/app", name: "app", sessions }];
  render(<Sidebar projects={projects} page="home" selectedId={selectedId} onSelect={noop} onHome={noop} onUsage={noop} onNewSession={noop} onSearch={noop} onCustomize={noop} onSettings={noop} onChanged={noop} />);
}

test("the Default mode setting names its mode group Default mode", () => {
  render(<SettingsPage claude={{ info: { path: "~/.local/bin/claude", version: "2.1.326" } }} section="sessions" />);
  expect(screen.getByRole("group", { name: "Default mode" })).toBeTruthy();
});

test("each mode segment exposes its shortcut with the platform modifier", () => {
  render(<ModeSwitch value="chat" onChange={noop} />);
  const terminal = screen.getByRole("button", { name: "Terminal" });
  expect(terminal.getAttribute("aria-keyshortcuts")).toBe("Control+3");
  expect(terminal.getAttribute("title")).toBe("Terminal (Ctrl+3)");
});

test("the selected sidebar row fills with active and has no accent stripe", () => {
  sidebarWith([{ id: "a", title: "Alpha", status: "waiting", createdAt: 1 }], "a");
  const row = screen.getByTitle("Alpha");
  expect(row.classList.contains("bg-active")).toBe(true);
  expect(row.classList.contains("bg-accent/10")).toBe(false);
  expect(row.querySelector(".absolute")).toBeNull();
});

test("an awaiting approval row uses the approval colour, not the accent", () => {
  sidebarWith([{ id: "a", title: "Alpha", status: "awaiting_approval", planReady: true, createdAt: 1 }], null);
  const word = screen.getByText("Approve plan");
  expect(word.className).toContain("text-approval-ink");
  expect(word.className).not.toContain("accent");
});

test("the Approve plan status stays on one line", () => {
  render(<StatusBadge status="awaiting_approval" />);
  expect(screen.getByText("Approve plan").className).toContain("whitespace-nowrap");
});


test("a tool permission request is not labelled Approve plan", () => {
  sidebarWith([{ id: "a", title: "Alpha", status: "awaiting_approval", planReady: false, createdAt: 1 }], null);
  expect(screen.queryByText("Approve plan")).toBeNull();
  expect(screen.getByText("Needs approval")).toBeTruthy();
});
