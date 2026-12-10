import { afterEach, beforeEach, expect, test } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { Home } from "@/shell/Home";
import { SettingsPage } from "@/shell/SettingsPage";

let createdJobs: unknown[];

beforeEach(() => {
  createdJobs = [];
  mockIPC(
    (cmd, args) => {
      if (cmd === "list_projects") return [{ path: "~/code/app", name: "app", last_used: 10 }];
      if (
        cmd === "list_accounts" ||
        cmd === "list_agents" ||
        cmd === "list_jobs" ||
        cmd === "list_roles"
      )
        return [];
      if (cmd === "permission_modes") return ["manual"];
      if (cmd === "claude_permission_mode") return "";
      if (cmd === "create_job") {
        createdJobs.push((args as { job: unknown }).job);
        return { id: "j1", initialized: false };
      }
    },
    { shouldMockEvents: true },
  );
});

afterEach(async () => {
  cleanup();
  localStorage.clear();
  await act(async () => {});
  clearMocks();
});

async function pickMode(label: string) {
  fireEvent.click(screen.getByRole("combobox", { name: "Default mode" }));
  const option = await screen.findByRole("option", { name: label });
  fireEvent.pointerMove(option);
  fireEvent.pointerDown(option);
  fireEvent.mouseDown(option);
  fireEvent.pointerUp(option);
  fireEvent.mouseUp(option);
  fireEvent.click(option);
}

test.each([
  ["Orchestrator", "orchestrator", { mode: "auto", view: "chat" }],
  ["Chat", "chat", { mode: "solo", view: "chat" }],
  ["Terminal", "terminal", { mode: "solo", view: "terminal" }],
] as const)(
  "picking %s as the default mode in Settings stores it and Home launches sessions with it",
  async (label, mode, expectedJob) => {
    const claude = {
      info: { path: "~/.local/bin/claude", version: "2.1.326" },
    };
    render(<SettingsPage claude={claude} section="sessions" />);
    await act(async () => {});
    expect(screen.getByText("Default mode")).toBeTruthy();
    expect(
      screen.getByText("Claude Code starts new sessions in this mode."),
    ).toBeTruthy();
    const other = label === "Chat" ? "Terminal" : "Chat";
    await pickMode(other);
    await pickMode(label);
    expect(JSON.parse(localStorage.getItem("factory.defaultMode")!)).toBe(mode);
    cleanup();

    render(
      <Home
        projects={[]}
        compose={{ key: 1 }}
        onCreated={() => {}}
      />,
    );
    await act(async () => {});
    expect(screen.queryByRole("group", { name: "Work mode" })).toBeNull();
    const composer = screen.getByRole("combobox", { name: "What should we build?" });
    fireEvent.change(composer, { target: { value: "Ship feature" } });
    fireEvent.keyDown(composer, { key: "Enter" });
    await waitFor(() => expect(createdJobs).toHaveLength(1));
    expect(createdJobs[0]).toMatchObject(expectedJob);
  },
);
