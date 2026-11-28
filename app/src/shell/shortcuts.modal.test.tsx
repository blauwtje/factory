import { afterEach, beforeEach, expect, test } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { Shell } from "./Shell";

beforeEach(() => {
  mockIPC((cmd) => (cmd === "list_projects" ? [] : undefined));
});

afterEach(async () => {
  cleanup();
  await act(async () => {});
  clearMocks();
});

test("Ctrl+N does not start a new session while the palette is open", async () => {
  render(<Shell projects={[]} />);
  await act(async () => {});
  fireEvent.keyDown(document, { key: "k", code: "KeyK", ctrlKey: true });
  await screen.findByRole("dialog");
  const event = new KeyboardEvent("keydown", { key: "n", code: "KeyN", ctrlKey: true, bubbles: true, cancelable: true });
  document.dispatchEvent(event);
  expect(event.defaultPrevented).toBe(false);
});

test("Ctrl+N is handled while no dialog is open", async () => {
  render(<Shell projects={[]} />);
  await act(async () => {});
  const event = new KeyboardEvent("keydown", { key: "n", code: "KeyN", ctrlKey: true, bubbles: true, cancelable: true });
  document.dispatchEvent(event);
  expect(event.defaultPrevented).toBe(true);
});
