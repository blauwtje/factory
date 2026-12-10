import { afterEach, beforeEach, expect, test } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { emit } from "@tauri-apps/api/event";
import { JobView } from "./JobView";
import type { AgentRow } from "./types";

const agents: AgentRow[] = [
  { id: "a1", name: "lead", role: "lead", kind: "lead", model: "claude-opus-5-5", effort: "high", why: "plans the work", worktree: "~/code/app/.worktrees/session", status: "running", permission_mode: "" },
  { id: "a2", name: "builder", role: "builder", kind: "builder", model: "claude-sonnet-5-5", effort: "medium", why: "clear plan", worktree: "~/code/app/.worktrees/session", status: "waiting", permission_mode: "" },
];

beforeEach(() => {
  mockIPC((cmd, args) => {
    if (cmd === "list_agents") return agents;
    if (cmd === "agent_history") return [];
    if (cmd === "list_jobs") return [{ id: "j1", status: "building", mode: "auto" }];
    if (cmd === "context_usage") {
      const { agent_id } = args as { agent_id: string };
      if (agent_id === "a1") return { categories: [], totalTokens: 50000, maxTokens: 200000 };
      return new Promise(() => {});
    }
  }, { shouldMockEvents: true });
});

afterEach(async () => {
  cleanup();
  await act(async () => {});
  clearMocks();
});

const openStatus = async () => {
  fireEvent.click(await screen.findByRole("button", { name: "Session actions" }));
  fireEvent.click(await screen.findByRole("menuitem", { name: "Session status" }));
};

test("switching agents shows the new agent's context as not loaded while its usage loads", async () => {
  render(
      <JobView jobId="j1" />,
  );
  await openStatus();
  expect(await screen.findByText("50k of 200k · 25%")).not.toBeNull();
  fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
  await waitFor(() => expect(screen.queryByText("50k of 200k · 25%")).toBeNull());
  fireEvent.click(within(await screen.findByRole("list", { name: "Agents" })).getByRole("button", { name: /builder/ }));
  await openStatus();
  expect(await screen.findByText("Context usage is not available yet.")).not.toBeNull();
  expect(screen.queryByText("50k of 200k · 25%")).toBeNull();
});

test("a restart of the agent reloads its context window", async () => {
  let max = 200000;
  mockIPC((cmd) => {
    if (cmd === "list_agents") return agents;
    if (cmd === "agent_history") return [];
    if (cmd === "list_jobs") return [{ id: "j1", status: "building" }];
    if (cmd === "context_usage") return { categories: [], totalTokens: 50000, maxTokens: max };
  }, { shouldMockEvents: true });
  render(
      <JobView jobId="j1" />,
  );
  await openStatus();
  expect(await screen.findByText("50k of 200k · 25%")).not.toBeNull();
  max = 1000000;
  await act(async () => void (await emit("agent-event", { job_id: "j1", agent_id: "a1", event: { Init: { session_id: "s", api_key_source: "none", model: "m" } } })));
  expect(await screen.findByText("50k of 1M · 5%")).not.toBeNull();
});
