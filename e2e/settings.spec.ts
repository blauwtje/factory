import { expect, test, type Page } from "@playwright/test";

type Call = { cmd: string; args: Record<string, unknown> };
type Project = { path: string; name: string; last_used: number; interface_mode: "chat" | "cli" | null; is_git: boolean; busy: boolean };

const api = `/@fs${process.cwd()}/node_modules/@tauri-apps/api`;
const LOCK = "Close active sessions in this project to switch between Chat and CLI";
const DEFAULT_LOCK = /^Close active sessions in .* to switch between Chat and CLI$/;

const app = (over: Partial<Project> = {}): Project => ({ path: "~/code/app", name: "app", last_used: 2, interface_mode: null, is_git: true, busy: false, ...over });
const notes = (over: Partial<Project> = {}): Project => ({ path: "~/code/notes", name: "notes", last_used: 1, interface_mode: "cli", is_git: false, busy: false, ...over });

async function openSettings(page: Page, start: Project[]) {
  const calls: Call[] = [];
  let projects = start.map((project) => ({ ...project }));

  await page.exposeFunction("ipc", (cmd: string, args: Record<string, unknown>) => {
    calls.push({ cmd, args });
    if (cmd === "list_projects") return projects;
    if (cmd === "plugin:dialog|open") return "~/code/drafts";
    if (cmd === "add_project") {
      projects = [...projects, { path: String(args.path), name: "drafts", last_used: 3, interface_mode: null, is_git: false, busy: false }];
      return null;
    }
    if (cmd === "remove_project") {
      projects = projects.filter((project) => project.path !== args.path);
      return null;
    }
    if (cmd === "set_project_interface") {
      projects = projects.map((project) => (project.path === args.path ? { ...project, interface_mode: args.mode as Project["interface_mode"] } : project));
      return null;
    }
    if (cmd === "claude_info") return { path: "~/.local/bin/claude", version: "2.1.326" };
    if (cmd === "plugin:app|version") return "0.1.0";
    if (cmd === "list_jobs" || cmd === "list_accounts" || cmd === "permission_log") return [];
    return null;
  });

  await page.route("**/mock-ipc.js", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: `
        import { mockIPC, mockWindows } from "${api}/mocks.js";
        mockWindows("main");
        mockIPC((cmd, args) => window.ipc(cmd, args), { shouldMockEvents: true });
      `,
    }),
  );
  await page.route(/\/src\/main\.tsx/, async (route) => {
    const original = await (await route.fetch()).text();
    await route.fulfill({ contentType: "text/javascript", body: `import "/mock-ipc.js";\n${original}` });
  });

  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  const nav = page.getByRole("navigation", { name: "Settings" });
  const open = (section: string) => nav.getByRole("button", { name: section, exact: true }).click();
  return { calls, nav, open };
}

const callsTo = (calls: Call[], cmd: string) => calls.filter((call) => call.cmd === cmd).map((call) => call.args);

test("Settings has six sections, each with its own page", async ({ page }) => {
  const { nav, open } = await openSettings(page, [app()]);
  await expect(nav.getByRole("button")).toHaveText(["New", "General", "Projects", "Factory", "Accounts", "Kit", "About"]);

  await expect(page.getByRole("combobox", { name: "Default interface" })).toBeVisible();
  await expect(page.getByRole("group", { name: "Color" }).getByRole("button")).toHaveText(["Blue", "Gray"]);

  await open("Projects");
  await expect(page.getByRole("heading", { name: "Projects" })).toBeVisible();

  await open("Factory");
  await expect(page.getByRole("switch", { name: "Require plan approval before building" })).toBeChecked();
  await expect(page.getByRole("switch", { name: "Auto-merge when finished" })).not.toBeChecked();
  await expect(page.getByRole("switch", { name: "Confirm before merging" })).toBeChecked();

  await open("Accounts");
  await expect(page.getByRole("button", { name: "Add account" })).toBeVisible();
  await page.getByRole("tab", { name: "Statistics" }).click();
  await expect(page.getByRole("heading", { name: "Statistics" })).toBeVisible();

  await open("Kit");
  await expect(page.getByRole("tab")).toHaveText(["Overview", "Plugins", "Skills", "Agents", "MCP servers", "Hooks", "Rules", "Memory"]);
  await page.getByRole("tab", { name: "Skills" }).click();
  await expect(page.getByRole("tab", { name: "Skills" })).toHaveAttribute("aria-selected", "true");

  await open("About");
  await page.getByRole("tab", { name: "Claude CLI" }).click();
  await expect(page.getByRole("heading", { name: "Claude CLI" })).toBeVisible();
  await expect(page.getByText("~/.local/bin/claude")).toBeVisible();
  await page.getByRole("tab", { name: "Permission log" }).click();
  await expect(page.getByRole("heading", { name: "Permission log" })).toBeVisible();
});

test("Projects lists each folder with its kind, and adds, removes and overrides", async ({ page }) => {
  const { calls, open } = await openSettings(page, [app(), notes()]);
  await open("Projects");
  const row = (name: string) => page.getByRole("listitem").filter({ hasText: name });
  await expect(row("app")).toContainText("Git repository");
  await expect(row("notes")).toContainText("Folder without git");
  await expect(page.getByRole("combobox", { name: "Interface for app" })).toHaveText("Inherit default");
  await expect(page.getByRole("combobox", { name: "Interface for notes" })).toHaveText("CLI");

  await page.getByRole("combobox", { name: "Interface for app" }).click();
  await page.getByRole("option", { name: "CLI" }).click();
  await expect.poll(() => callsTo(calls, "set_project_interface")).toEqual([{ path: "~/code/app", mode: "cli" }]);
  await expect(page.getByRole("combobox", { name: "Interface for app" })).toHaveText("CLI");
  await expect(page.getByRole("listbox")).toHaveCount(0);

  await page.getByRole("combobox", { name: "Interface for notes" }).click();
  await page.getByRole("option", { name: "Inherit default" }).click();
  await expect.poll(() => callsTo(calls, "set_project_interface").at(-1)).toEqual({ path: "~/code/notes", mode: null });

  await page.getByRole("button", { name: "Add project…" }).click();
  await expect.poll(() => callsTo(calls, "add_project")).toEqual([{ path: "~/code/drafts" }]);
  await expect(row("drafts")).toContainText("Folder without git");

  await page.getByRole("button", { name: "Remove notes" }).click();
  await expect.poll(() => callsTo(calls, "remove_project")).toEqual([{ path: "~/code/notes" }]);
  await expect(row("notes")).toHaveCount(0);
});

test("a busy project locks its interface, and the default stays free while only overriding projects are busy", async ({ page }) => {
  const { open } = await openSettings(page, [app(), notes({ busy: true })]);
  await expect(page.getByRole("combobox", { name: "Default interface" })).toBeEnabled();
  await expect(page.getByText(DEFAULT_LOCK)).toHaveCount(0);

  await open("Projects");
  await expect(page.getByRole("combobox", { name: "Interface for notes" })).toBeDisabled();
  await expect(page.getByRole("combobox", { name: "Interface for notes" })).toHaveAccessibleDescription(LOCK);
  await expect(page.getByRole("combobox", { name: "Interface for app" })).toBeEnabled();
});

test("General's Default interface is locked while a project that inherits it is busy", async ({ page }) => {
  await openSettings(page, [app({ busy: true }), notes()]);
  await expect(page.getByRole("combobox", { name: "Default interface" })).toBeDisabled();
  await expect(page.getByRole("combobox", { name: "Default interface" })).toHaveAccessibleDescription("Close active sessions in app to switch between Chat and CLI");
});
