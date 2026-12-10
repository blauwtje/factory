import { afterEach, beforeEach, expect, test } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { emit } from "@tauri-apps/api/event";
import { JobView } from "./JobView";
import type { AgentRow } from "./types";

const row = (id: string, name: string, kind: string): AgentRow => ({
  id,
  name,
  role: kind,
  kind,
  model: "claude-opus-5-5",
  effort: "high",
  why: "",
  worktree: "~/code/app/.worktrees/session",
  status: "running",
  permission_mode: "",
});
let status: string;

beforeEach(() => {
  status = "building";
  mockIPC(
    (cmd) => {
      if (cmd === "list_agents") return [row("a1", "lead", "lead"), row("a2", "builder", "builder")];
      if (cmd === "agent_history") return [];
      if (cmd === "list_jobs") return [{ id: "j1", status, mode: "auto" }];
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

const ask = (agent_id: string) =>
  act(async () => void (await emit("agent-event", { job_id: "j1", agent_id, event: { ControlRequest: { request_id: "r1", tool_name: "Bash", input: { command: "npm test" } } } })));

test("a permission request of the open agent shows no banner above its own card", async () => {
  renderJob();
  fireEvent.click(within(await screen.findByRole("list", { name: "Agents" })).getByRole("button", { name: /Orchestrator/ }));
  await ask("a1");
  expect((await screen.findAllByRole("button", { name: /Allow/ })).length).toBeGreaterThan(0);
  expect(screen.queryByRole("region", { name: "Session status" })).toBeNull();
});

test("a permission request of another agent tab still shows the banner", async () => {
  renderJob();
  fireEvent.click(within(await screen.findByRole("list", { name: "Agents" })).getByRole("button", { name: /Orchestrator/ }));
  await ask("a2");
  expect((await screen.findByRole("region", { name: "Session status" })).textContent).toContain("needs your permission");
});

test("the plan approval bar replaces the Ready to build banner on the Orchestrator tab", async () => {
  status = "awaiting_approval";
  renderJob();
  await screen.findByRole("button", { name: /Approve/ });
  expect(screen.queryByRole("region", { name: "Session status" })).toBeNull();
});
