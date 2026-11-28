import { afterEach, beforeEach, expect, test } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { Home } from "@/shell/Home";
import { SettingsPage } from "@/shell/SettingsPage";

beforeEach(() => {
  mockIPC(
    (cmd) => {
      if (
        cmd === "list_projects" ||
        cmd === "list_accounts" ||
        cmd === "list_agents" ||
        cmd === "list_jobs" ||
        cmd === "list_roles"
      )
        return [];
      if (cmd === "permission_modes") return ["manual"];
      if (cmd === "claude_permission_mode") return "";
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

test.each([
  ["Orchestrator", "orchestrator"],
  ["Chat", "chat"],
  ["Terminal", "terminal"],
])(
  "picking %s as the default mode stores it and Home opens with it selected",
  async (label, mode) => {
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
    fireEvent.click(
      screen.getByRole("button", { name: new RegExp(`^${other}`) }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: new RegExp(`^${label}`) }),
    );
    expect(JSON.parse(localStorage.getItem("factory.defaultMode")!)).toBe(mode);
    cleanup();

    render(
      <Home
        projects={[]}
        compose={{ key: 1 }}
        onOpen={() => {}}
        onCreated={() => {}}
      />,
    );
    await act(async () => {});
    expect(
      screen.getByRole("button", {
        name: new RegExp(`^${label}`),
        pressed: true,
      }),
    ).toBeTruthy();
  },
);
