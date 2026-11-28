import { afterEach, expect, test } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { SettingsPage } from "./SettingsPage";

afterEach(cleanup);

test("the Default mode setting does not announce a shortcut that does nothing there", () => {
  render(<SettingsPage claude={{ info: { path: "~/.local/bin/claude", version: "2.1.326" } }} section="sessions" />);
  const terminal = screen.getByRole("button", { name: "Terminal" });
  expect(terminal.getAttribute("aria-keyshortcuts")).toBeNull();
  expect(terminal.getAttribute("title")).toBeNull();
});
