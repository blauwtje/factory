import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { TitleActionsProvider, TitleActionsSlot } from "@/shell/title-actions";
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
    <TitleActionsProvider>
      <TitleActionsSlot />
      <JobView jobId="j1" />
    </TitleActionsProvider>,
  );

const endTerminal = async () => {
  fireEvent.click(await screen.findByRole("combobox", { name: "Session view" }));
  const option = await screen.findByRole("option", { name: "Chat" });
  fireEvent.pointerMove(option);
  fireEvent.pointerDown(option);
  fireEvent.mouseDown(option);
  fireEvent.pointerUp(option);
  fireEvent.mouseUp(option);
  fireEvent.click(option);
  return screen.findByRole("alertdialog");
};

test("Stop agent does nothing in a Terminal session", async () => {
  renderJob();
  await screen.findByText("terminal");
  await act(async () => runSessionAction("stop"));
  expect(interrupts).toBe(0);
});

test("the End terminal confirmation has an accessible name", async () => {
  renderJob();
  const dialog = await endTerminal();
  expect(dialog.getAttribute("aria-label") ?? dialog.getAttribute("aria-labelledby")).toBeTruthy();
});

test("after End terminal the chat composer has focus", async () => {
  renderJob();
  await endTerminal();
  fireEvent.click(screen.getByRole("button", { name: "End terminal" }));
  await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText("Message")));
});
