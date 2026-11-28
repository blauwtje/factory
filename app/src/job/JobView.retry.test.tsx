import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { JobView } from "./JobView";
import type { AgentRow } from "./types";

const agents: AgentRow[] = [
  { id: "a1", name: "lead", role: "lead", kind: "lead", model: "claude-opus-5-5", effort: "high", why: "plans the work", worktree: "~/code/app/.worktrees/session", status: "waiting", permission_mode: "" },
];

const sent: unknown[] = [];

beforeEach(() => {
  sent.length = 0;
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  mockIPC((cmd, args) => {
    if (cmd === "list_agents") return agents;
    if (cmd === "agent_history") return [];
    if (cmd === "list_jobs") return [{ id: "j1", status: "failed", failure: null, permission_mode: "" }];
    if (cmd === "job_overlaps") return [];
    if (cmd === "send_message") sent.push(args);
  }, { shouldMockEvents: true });
});

afterEach(async () => {
  cleanup();
  await act(async () => {});
  clearMocks();
  vi.unstubAllGlobals();
});

test("a failed session offers Retry, which tells the lead agent to try again", async () => {
  render(<JobView jobId="j1" />);
  expect(await screen.findByText(/Retry, or tell the agent what to change\./)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Retry" }));
  await act(async () => {});
  expect(sent).toEqual([{ agent_id: "a1", text: "Try again." }]);
});

test("a failed session with no agents offers Start again, which opens a new session", async () => {
  agents.length = 0;
  const onNew = vi.fn();
  render(<JobView jobId="j1" onNew={onNew} />);
  fireEvent.click(await screen.findByRole("button", { name: "Start again" }));
  expect(onNew).toHaveBeenCalledOnce();
});
