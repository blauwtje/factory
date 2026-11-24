import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { JobView } from "./JobView";

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  mockIPC((cmd) => {
    if (cmd === "list_agents") return [];
    if (cmd === "agent_history") return [];
    if (cmd === "list_jobs") return [{ id: "j1", status: "failed", failure: null, permission_mode: "" }];
    if (cmd === "job_overlaps") return [];
  }, { shouldMockEvents: true });
});

afterEach(async () => {
  cleanup();
  await act(async () => {});
  clearMocks();
  vi.unstubAllGlobals();
});

test("a failed session with no agents yet still offers Retry", async () => {
  render(<JobView jobId="j1" />);
  expect(await screen.findByText(/No agents yet/)).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Retry" })).toBeTruthy();
});
