import { afterEach, beforeEach, expect, test } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { SettingsPage } from "@/shell/SettingsPage";

beforeEach(() => {
  mockIPC(
    (cmd) => {
      if (cmd === "list_projects") return [{ path: "~/code/app", name: "app", last_used: 10, interface_mode: null, is_git: true, busy: false }];
      if (cmd === "list_roles") return [];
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

async function pickInterface(label: string) {
  fireEvent.click(screen.getByRole("combobox", { name: "Default interface" }));
  const option = await screen.findByRole("option", { name: label });
  fireEvent.pointerMove(option);
  fireEvent.pointerDown(option);
  fireEvent.mouseDown(option);
  fireEvent.pointerUp(option);
  fireEvent.mouseUp(option);
  fireEvent.click(option);
  await act(async () => {});
}

test.each([
  ["Chat", "chat"],
  ["CLI", "cli"],
] as const)("picking %s as the Default interface in General stores it", async (label, value) => {
  render(<SettingsPage claude={{ info: { path: "~/.local/bin/claude", version: "2.1.326" } }} section="general" />);
  await act(async () => {});
  expect(screen.getByText("New sessions open in Chat or CLI unless a project overrides it.")).toBeTruthy();
  await pickInterface(label === "Chat" ? "CLI" : "Chat");
  await pickInterface(label);
  expect(JSON.parse(localStorage.getItem("factory.defaultInterface")!)).toBe(value);
});
