import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { runSessionAction } from "@/shell/shortcuts";
import { JobView } from "./JobView";

vi.mock("@/terminal/TerminalView", () => ({ TerminalView: () => <div>terminal</div> }));

const lead = {
  id: "a1",
  name: "solo",
  role: "solo-agent",
  kind: "lead",
  model: "claude-opus-5-5",
  effort: "high",
  why: "",
  worktree: "~/code/app/.worktrees/session",
  status: "waiting",
  permission_mode: "",
};
let view: "chat" | "terminal";
let interrupts: number;

beforeEach(() => {
  view = "terminal";
  interrupts = 0;
  mockIPC(
    (cmd, args) => {
      if (cmd === "list_agents") return [lead];
      if (cmd === "agent_history") return [];
      if (cmd === "list_jobs") return [{ id: "j1", status: "building", view }];
      if (cmd === "set_job_view") view = (args as { view: "chat" | "terminal" }).view;
      if (cmd === "interrupt_agent") {
        interrupts += 1;
        throw "the lead is running in the terminal";
      }
    },
    { shouldMockEvents: true },
  );
});

afterEach(async () => {
  cleanup();
  await act(async () => {});
  clearMocks();
});

const renderJob = () =>
  render(
      <JobView jobId="j1" />,
  );

test("Stop agent does nothing in a Terminal session", async () => {
  renderJob();
  await screen.findByText("terminal");
  await act(async () => runSessionAction("stop"));
  expect(interrupts).toBe(0);
});
