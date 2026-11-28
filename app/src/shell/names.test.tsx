import { afterEach, beforeEach, expect, test } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { Shell } from "./Shell";
import type { ProjectSummary } from "./types";

const projects: ProjectSummary[] = [{ path: "~/code/web", name: "web", sessions: [] }];
const claude = { info: { path: "~/.local/bin/claude", version: "2.1.326" } };

beforeEach(() => {
  mockIPC(
    (cmd) => {
      if (cmd === "list_projects") return [{ path: "~/code/web", name: "web", last_used: 20 }];
      if (cmd === "create_job") return { id: "j9", initialized: false };
      if (cmd === "list_agents" || cmd === "list_jobs") return [];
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

async function mount() {
  render(<Shell projects={projects} claude={claude} />);
  await act(async () => {});
}

test("the palette input and the sidebar resize handle have accessible names", async () => {
  await mount();
  expect(screen.getByRole("separator", { name: "Resize sidebar" })).not.toBeNull();
  fireEvent.keyDown(document, { key: "k", code: "KeyK", ctrlKey: true });
  await screen.findByRole("dialog");
  expect(screen.getByRole("combobox", { name: "Search sessions and actions" })).not.toBeNull();
});
