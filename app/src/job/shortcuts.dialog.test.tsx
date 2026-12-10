import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { TitleActionsProvider, TitleActionsSlot } from "@/shell/title-actions";
import { JobView } from "./JobView";

vi.mock("@/terminal/TerminalView", () => ({ TerminalView: () => <div>terminal</div> }));

const lead = { id: "a1", name: "solo", role: "solo-agent", kind: "lead", model: "claude-opus-5-5", effort: "high", why: "", worktree: "~/code/app/.worktrees/session", status: "waiting", permission_mode: "" };

beforeEach(() => {
  mockIPC(
    (cmd) => {
      if (cmd === "list_agents") return [lead];
      if (cmd === "agent_history") return [];
      if (cmd === "list_jobs") return [{ id: "j1", status: "building", view: "terminal" }];
    },
    { shouldMockEvents: true },
  );
});

afterEach(async () => {
  cleanup();
  await act(async () => {});
  clearMocks();
});

test("Ctrl+` is ignored while a dialog is open", async () => {
  render(
    <TitleActionsProvider>
      <TitleActionsSlot />
      <JobView jobId="j1" />
    </TitleActionsProvider>,
  );
  fireEvent.click(await screen.findByRole("combobox", { name: "Session view" }));
  const option = await screen.findByRole("option", { name: "Chat" });
  fireEvent.pointerMove(option);
  fireEvent.pointerDown(option);
  fireEvent.mouseDown(option);
  fireEvent.pointerUp(option);
  fireEvent.mouseUp(option);
  fireEvent.click(option);
  await screen.findByRole("alertdialog");
  const event = new KeyboardEvent("keydown", { key: "`", code: "Backquote", ctrlKey: true, bubbles: true, cancelable: true });
  window.dispatchEvent(event);
  expect(event.defaultPrevented).toBe(false);
});
