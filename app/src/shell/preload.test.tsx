import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { act, cleanup, render, waitFor } from "@testing-library/react";
import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { Shell } from "./Shell";

const loaded = vi.hoisted(() => [] as string[]);

vi.mock("@/customize/CustomizePage", () => (loaded.push("customize"), { CustomizePage: () => null }));
vi.mock("./SettingsPage", () => (loaded.push("settings"), { SettingsPage: () => null }));
vi.mock("@/settings/PermissionLog", () => (loaded.push("log"), { PermissionLog: () => null }));
vi.mock("@/stats/StatsTab", () => (loaded.push("stats"), { StatsTab: () => null }));
vi.mock("@/usage/UsagePage", () => (loaded.push("usage"), { UsagePage: () => null }));

beforeEach(() => {
  loaded.length = 0;
  mockIPC((cmd) => (cmd === "list_projects" || cmd === "list_agents" || cmd === "list_jobs" ? [] : undefined), { shouldMockEvents: true });
});

afterEach(async () => {
  cleanup();
  await act(async () => {});
  clearMocks();
});

test("the lazy pages are loaded once the app has started, before anyone opens them", async () => {
  render(<Shell projects={[]} />);
  await waitFor(() => expect([...loaded].sort()).toEqual(["customize", "log", "settings", "stats", "usage"]));
});
