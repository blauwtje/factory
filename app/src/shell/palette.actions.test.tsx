import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { CommandPalette } from "./CommandPalette";
import type { SessionSummary } from "./types";

beforeEach(() => {
  mockIPC(() => undefined);
});

afterEach(async () => {
  cleanup();
  await act(async () => {});
  clearMocks();
});

const GLOBAL: [string, string[]][] = [
  ["New session", ["Ctrl", "N"]],
  ["Go home", []],
  ["Search sessions", ["Ctrl", "K"]],
  ["Settings", ["Ctrl", ","]],
  ["Customize", []],
  ["Statistics", []],
  ["Toggle sidebar", ["Ctrl", "B"]],
  ["New Orchestrator session", []],
  ["New Chat session", []],
  ["New Terminal session", []],
  ["Theme light", []],
  ["Theme dark", []],
  ["Theme system", []],
];

const SESSION: [string, string[]][] = [
  ["Switch to Terminal", ["Ctrl", "`"]],
  ["Show diff", []],
  ["Rename", []],
  ["Pin", []],
  ["Archive", []],
  ["Copy resume command", []],
];

function setup(session?: SessionSummary, onRun = vi.fn()) {
  render(<CommandPalette open onOpenChange={vi.fn()} projects={[]} session={session} onSelect={vi.fn()} onOpenHit={vi.fn()} onRun={onRun} />);
  return onRun;
}

const option = (label: string) => screen.getAllByRole("option").find((node) => node.querySelector("span.min-w-0")?.textContent === label);

const keysOf = (label: string) => [...(option(label)?.querySelectorAll("kbd") ?? [])].map((node) => node.textContent);

test.each(GLOBAL)("without a session %s is listed without shortcut badges", (label) => {
  setup();
  expect(option(label)).toBeTruthy();
  expect(keysOf(label)).toEqual([]);
});

test("without a session the session actions are absent", () => {
  setup();
  for (const [label] of SESSION) expect(option(label)).toBeUndefined();
  expect(option("Approve plan")).toBeUndefined();
});

test.each(SESSION)("with a session %s is listed without shortcut badges", (label) => {
  setup({ id: "j1", title: "Fix login", status: "waiting", view: "chat", solo: true });
  expect(option(label)).toBeTruthy();
  expect(keysOf(label)).toEqual([]);
});

test("a chat session offers Terminal and a terminal session offers Chat", () => {
  setup({ id: "j1", title: "Fix login", status: "waiting", view: "terminal", solo: true });
  expect(option("Switch to Chat")).toBeTruthy();
  expect(option("Switch to Terminal")).toBeUndefined();
});

test("an Orchestrator session offers neither switch", () => {
  setup({ id: "j1", title: "Fix login", status: "waiting", view: "chat", solo: false });
  expect(option("Switch to Terminal")).toBeUndefined();
  expect(option("Switch to Chat")).toBeUndefined();
});

test("a pinned and archived session offers the reverse", () => {
  setup({ id: "j1", title: "Fix login", status: "waiting", pinned: true, archived: true });
  expect(option("Unpin")).toBeTruthy();
  expect(option("Unarchive")).toBeTruthy();
});

test("Approve plan, Merge and Stop agent appear for the status that allows them", () => {
  setup({ id: "j1", title: "Fix login", status: "awaiting_approval", planReady: true });
  expect(option("Approve plan")).toBeTruthy();
  expect(keysOf("Approve plan")).toEqual([]);
  expect(option("Merge")).toBeUndefined();
  expect(option("Stop agent")).toBeUndefined();
  cleanup();
  setup({ id: "j1", title: "Fix login", status: "done" });
  expect(option("Merge")).toBeTruthy();
  cleanup();
  setup({ id: "j1", title: "Fix login", status: "building" });
  expect(option("Stop agent")).toBeTruthy();
});

test("choosing an action runs its id", () => {
  const onRun = setup({ id: "j1", title: "Fix login", status: "waiting" });
  fireEvent.click(option("Pin")!);
  expect(onRun).toHaveBeenCalledWith("pin");
});
