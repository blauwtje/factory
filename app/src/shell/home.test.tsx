import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { open } from "@tauri-apps/plugin-dialog";
import { Shell } from "@/shell/Shell";
import type { ProjectSummary } from "@/shell/types";

vi.mock("@tauri-apps/plugin-dialog", () => ({ open: vi.fn() }));

const projects: ProjectSummary[] = [
  { path: "~/code/app", name: "app", sessions: [{ id: "j1", title: "Fix login", status: "building" }] },
  { path: "~/code/web", name: "web", sessions: [] },
];

const recent = [
  { path: "~/code/web", name: "web", last_used: 20 },
  { path: "~/code/app", name: "app", last_used: 10 },
];

const item = (kind: string, name: string, enabled: boolean) => ({ id: `${kind}:${name}`, kind, name, enabled, source: "user" });

let calls: { cmd: string; args: unknown }[];

beforeEach(() => {
  calls = [];
  mockIPC(
    (cmd, args) => {
      calls.push({ cmd, args });
      if (cmd === "list_projects") return recent;
      if (cmd === "list_customize") return { project_path: null, context_max: 0, measured: false, items: [item("skill", "a", true), item("skill", "b", true), item("skill", "c", false), item("mcp", "x", true), item("plugin", "p", true)] };
      if (cmd === "create_job") return { id: "j9", initialized: false };
      if (cmd === "permission_modes") return ["acceptEdits", "bypassPermissions", "manual"];
      if (cmd === "claude_permission_mode") return "";
      if (cmd === "save_attachment") return { path: "/tmp/attachments/shot.png", name: "shot.png" };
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

const composer = () => screen.getByRole("combobox", { name: "What should we build?" });
const createJobArgs = () => (calls.find((c) => c.cmd === "create_job")!.args as { job: unknown }).job;

async function mountShell() {
  render(<Shell projects={projects} />);
  await act(async () => {});
}

test("the sidebar lists sessions with their status words", async () => {
  await mountShell();
  const sidebar = screen.getByRole("navigation", { name: "Sessions" });
  expect(within(sidebar).getByText("Fix login")).not.toBeNull();
  expect(within(sidebar).getByText("Working")).not.toBeNull();
});

test("Home opens on a line with the day and the chosen project, not a centered greeting, and lists no projects", async () => {
  await mountShell();
  const line = screen.getByRole("heading", { name: /is on the bench|to start/ });
  await waitFor(() => expect(within(line).getByRole("button", { name: "Start in web" })).not.toBeNull());
  expect(line.textContent).toMatch(/^(\w+ (morning|afternoon|evening)|Late at night),.* is on the bench\.$/);
  expect(screen.queryByRole("region", { name: "Projects" })).toBeNull();
});

test("Home shows no project panel beside the composer", async () => {
  await mountShell();
  await waitFor(() => expect(screen.getByRole("button", { name: "Start in web" })).not.toBeNull());
  expect(screen.queryByRole("complementary", { name: "web" })).toBeNull();
});

test("a pasted image becomes a chip and the prompt ends with its path under Attached files", async () => {
  await mountShell();
  const image = new File(["png-bytes"], "shot.png", { type: "image/png" });
  fireEvent.paste(composer(), { clipboardData: { files: [image], getData: () => "" } });
  expect(await screen.findByRole("button", { name: "Remove shot.png" })).not.toBeNull();
  expect(calls.find((c) => c.cmd === "save_attachment")!.args).toEqual({ name: "shot.png", base64: btoa("png-bytes") });
  fireEvent.change(composer(), { target: { value: "Fix this layout" } });
  fireEvent.keyDown(composer(), { key: "Enter" });
  await waitFor(() => expect(calls.map((c) => c.cmd)).toContain("create_job"));
  expect(createJobArgs()).toMatchObject({ prompt: "Fix this layout\n\nAttached files:\n/tmp/attachments/shot.png" });
});

test("Enter in the composer starts the session with the typed prompt in the last used project", async () => {
  await mountShell();
  fireEvent.change(composer(), { target: { value: "Add search to the header" } });
  fireEvent.keyDown(composer(), { key: "Enter" });
  await waitFor(() => expect(calls.map((c) => c.cmd)).toContain("create_job"));
  expect(createJobArgs()).toEqual({ project_path: "~/code/web", prompt: "Add search to the header", mode: "solo", view: "chat" });
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("the permission mode picked on Home is kept and starts the next session", async () => {
  await mountShell();
  fireEvent.click(await screen.findByRole("button", { name: "More options" }));
  fireEvent.click(await screen.findByRole("menuitem", { name: /^Permissions/ }));
  fireEvent.click(await screen.findByRole("menuitemradio", { name: "Bypass permissions" }));
  cleanup();
  await mountShell();
  fireEvent.click(await screen.findByRole("button", { name: "More options" }));
  expect((await screen.findByRole("menuitem", { name: /^Permissions/ })).textContent).toContain("Bypass permissions");
  fireEvent.change(composer(), { target: { value: "Add search" } });
  fireEvent.keyDown(composer(), { key: "Enter" });
  await waitFor(() => expect(calls.map((c) => c.cmd)).toContain("create_job"));
  expect(createJobArgs()).toMatchObject({ permission_mode: "bypassPermissions" });
});

test("the composer sends the prompt as typed, keeping leading whitespace", async () => {
  await mountShell();
  const prompt = "    indented code line\nnext line\n";
  fireEvent.change(composer(), { target: { value: prompt } });
  fireEvent.keyDown(composer(), { key: "Enter" });
  await waitFor(() => expect(calls.map((c) => c.cmd)).toContain("create_job"));
  expect(createJobArgs()).toMatchObject({ prompt });
});

test("Shift+Enter adds a line and Enter on an empty prompt starts nothing", async () => {
  await mountShell();
  fireEvent.keyDown(composer(), { key: "Enter" });
  fireEvent.change(composer(), { target: { value: "one" } });
  fireEvent.keyDown(composer(), { key: "Enter", shiftKey: true });
  await act(async () => {});
  expect(calls.map((c) => c.cmd)).not.toContain("create_job");
});

test("Add project registers the folder from the system dialog and makes it the project", async () => {
  vi.mocked(open).mockResolvedValue("~/code/new-folder");
  await mountShell();
  fireEvent.click(screen.getByRole("button", { name: /^Start in / }));
  fireEvent.click(await screen.findByRole("menuitem", { name: /Add project/ }));
  await waitFor(() => expect(screen.getByRole("button", { name: /^Start in / }).textContent).toContain("new-folder"));
  fireEvent.change(composer(), { target: { value: "Start here" } });
  fireEvent.keyDown(composer(), { key: "Enter" });
  await waitFor(() => expect(calls.map((c) => c.cmd)).toContain("create_job"));
  expect(createJobArgs()).toEqual({ project_path: "~/code/new-folder", prompt: "Start here", mode: "solo", view: "chat" });
  expect(open).toHaveBeenCalledWith({ directory: true });
  expect(calls.find((c) => c.cmd === "add_project")!.args).toEqual({ path: "~/code/new-folder" });
});

test("New session in the sidebar focuses the composer", async () => {
  await mountShell();
  fireEvent.click(screen.getByRole("button", { name: "New session" }));
  await act(async () => {});
  expect(document.activeElement).toBe(composer());
});

test("the command palette Go home goes to Home without a dialog", async () => {
  await mountShell();
  fireEvent.keyDown(document, { key: "k", ctrlKey: true });
  const palette = await screen.findByRole("dialog", { name: "Command palette" });
  fireEvent.click(within(palette).getByText("Go home"));
  await waitFor(() => expect(screen.queryByRole("dialog", { name: "New session" })).toBeNull());
  expect(composer()).not.toBeNull();
});

test("the lead model and effort prefs seed the composer pickers", async () => {
  localStorage.setItem("factory.leadModel", JSON.stringify("claude-haiku-5-5"));
  localStorage.setItem("factory.leadEffort", JSON.stringify("low"));
  await mountShell();
  fireEvent.change(composer(), { target: { value: "Tidy the README" } });
  fireEvent.keyDown(composer(), { key: "Enter" });
  await waitFor(() => expect(calls.map((c) => c.cmd)).toContain("create_job"));
  expect(createJobArgs()).toEqual({ project_path: "~/code/web", prompt: "Tidy the README", mode: "solo", view: "chat", model: "claude-haiku-5-5", effort: "low" });
});

test("a failed session shows a visible word in the sidebar without duplicating on Home", async () => {
  const failed: ProjectSummary[] = [{ path: "~/code/app", name: "app", sessions: [{ id: "j2", title: "Broken build", status: "failed" }] }];
  render(<Shell projects={failed} />);
  await act(async () => {});
  const sidebar = screen.getByRole("navigation", { name: "Sessions" });
  expect(within(sidebar).getByText("Broken build")).not.toBeNull();
  expect(within(sidebar).getByText("Failed")).not.toBeNull();
  expect(within(screen.getByRole("main")).queryByText("Broken build")).toBeNull();
});

test("the sidebar shows finished, merged, and working status labels cleanly", async () => {
  const mixed: ProjectSummary[] = [
    {
      path: "~/code/app",
      name: "app",
      sessions: [
        { id: "j3", title: "Finished search", status: "done", lastActiveAt: 9 },
        { id: "j4", title: "Old header work", status: "merged" },
        { id: "j5", title: "Busy refactor", status: "building" },
      ],
    },
  ];
  render(<Shell projects={mixed} />);
  await act(async () => {});
  const sidebar = screen.getByRole("navigation", { name: "Sessions" });
  expect(within(sidebar).getByText("Finished search")).not.toBeNull();
  expect(within(sidebar).getByText("Busy refactor")).not.toBeNull();
  expect(within(sidebar).getByText("Merged")).not.toBeNull();
  expect(within(screen.getByRole("main")).queryByRole("region", { name: "Needs attention" })).toBeNull();
});

test("a session replaces the shell title bar with its own draggable header", async () => {
  await mountShell();
  fireEvent.click(within(screen.getByRole("navigation", { name: "Sessions" })).getByText("Fix login"));
  await act(async () => {});
  expect(screen.queryByRole("navigation", { name: "Breadcrumb" })).toBeNull();
  const headers = document.querySelectorAll("[data-slot=session-header]");
  expect(headers).toHaveLength(1);
  expect(headers[0].hasAttribute("data-tauri-drag-region")).toBe(true);
  expect(await screen.findByRole("button", { name: "Session actions" })).not.toBeNull();
});

test("the sidebar title drags the window", async () => {
  await mountShell();
  expect(screen.getByRole("heading", { name: "Factory" }).hasAttribute("data-tauri-drag-region")).toBe(true);
});

test("the sidebar lists sessions without duplicating them on Home", async () => {
  const now = Date.now() / 1000;
  render(
    <Shell
      projects={[
        {
          path: "~/code/app",
          name: "app",
          sessions: [
            { id: "s1", title: "Old failure", status: "failed", createdAt: now - 10 * 86_400 },
            { id: "s2", title: "Shipped work", status: "merged", createdAt: now - 3_600 },
            { id: "s3", title: "Fresh idea", status: "waiting", createdAt: now - 3_600 },
          ],
        },
      ]}
    />,
  );
  await act(async () => {});
  const sidebar = screen.getByRole("navigation", { name: "Sessions" });
  expect(within(sidebar).getByText("Old failure")).not.toBeNull();
  expect(within(sidebar).getByText("Shipped work")).not.toBeNull();
  expect(within(sidebar).getByText("Fresh idea")).not.toBeNull();
  expect(within(screen.getByRole("main")).queryByText("Fresh idea")).toBeNull();
  expect(within(screen.getByRole("main")).queryByText("Shipped work")).toBeNull();
});
