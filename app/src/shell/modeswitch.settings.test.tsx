import { afterEach, expect, test } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { SettingsPage } from "./SettingsPage";

afterEach(cleanup);

test("the Default interface setting does not announce a shortcut", () => {
  render(<SettingsPage claude={{ info: { path: "~/.local/bin/claude", version: "2.1.326" } }} section="general" />);
  const trigger = screen.getByRole("combobox", { name: "Default interface" });
  expect(trigger.getAttribute("aria-keyshortcuts")).toBeNull();
  expect(trigger.getAttribute("title")).toBeNull();
});
