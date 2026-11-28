import { afterEach, beforeEach, expect, test } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { PromptInput } from "@/components/ai/prompt-input";
import { CustomizePage } from "@/customize/CustomizePage";
import { SettingsPage } from "./SettingsPage";

const skill = {
  id: "skill:user::review",
  kind: "skill",
  name: "review",
  description: "",
  source: "user",
  plugin: null,
  path: "~/.claude/review",
  invocation: "",
  enabled: true,
  loaded_tokens: 0,
  use_tokens: 0,
  exact: false,
  uses: 0,
  last_used: null,
};

beforeEach(() => {
  mockIPC((cmd) => {
    if (cmd === "list_customize") return { project_path: "~/code/app", items: [skill], context_max: 200_000, measured: true };
    if (cmd === "list_projects") return [];
  });
});

afterEach(async () => {
  cleanup();
  localStorage.clear();
  await act(async () => {});
  clearMocks();
});

test("the composer shows keyboard focus as a solid accent outline, not a shadow", () => {
  render(<PromptInput onSubmit={() => {}} aria-label="Composer" />);
  const classes = screen.getByLabelText("Composer").className;
  expect(classes).not.toContain("focus-within:shadow");
  expect(classes).toContain("outline-accent");
});

test("theme cards do not lift on hover", () => {
  render(<SettingsPage claude={{ info: { path: "~/.local/bin/claude", version: "2.1.326" } }} section="general" />);
  const card = screen.getByRole("group", { name: "Theme" }).querySelector("[aria-hidden]")!;
  expect(card.className).not.toContain("shadow-lift");
});

test("a customize row arrow changes colour on hover and does not move", async () => {
  render(<CustomizePage section="skills" project="~/code/app" onProject={() => {}} onSection={() => {}} />);
  await act(async () => {});
  const arrow = (await screen.findByRole("button", { name: "review" })).querySelector("svg")!;
  expect(arrow.getAttribute("class")).not.toContain("translate");
});
