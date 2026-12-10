import { expect, test, type Page } from "@playwright/test";

type Call = { cmd: string; args: Record<string, unknown> };

const api = `/@fs${process.cwd()}/node_modules/@tauri-apps/api`;

const now = Math.floor(Date.now() / 1000);

const project = (path: string, name: string, last_used: number) => ({ path, name, last_used, interface_mode: null, is_git: true, busy: false });

const job = (id: string, title: string, over: Record<string, unknown> = {}) => ({
  id,
  title,
  status: "done",
  project_path: "~/code/app",
  project_name: "app",
  branch: "",
  archived: false,
  pinned: false,
  view: "chat",
  mode: "solo",
  workspace: "worktree",
  active: false,
  failed: false,
  cleaned_up: false,
  created_at: now - 3600,
  last_active_at: now - 600,
  needs_reply: false,
  ...over,
});

const JOBS = [
  job("j-done", "Newest done", { last_active_at: now - 60 }),
  job("j-failed", "Broken build", { status: "failed", last_active_at: now - 900 }),
  job("j-reply", "Asks a question", { needs_reply: true, last_active_at: now - 1800 }),
  job("j-plan", "Plan to approve", { status: "awaiting_approval", last_active_at: now - 2400 }),
  job("j-old", "Older done", { last_active_at: now - 7200 }),
  job("j-pin", "Pinned work", { pinned: true }),
  job("j-arch", "Old experiment", { archived: true, status: "merged" }),
  job("j-beta", "Beta session", { project_path: "~/code/beta", project_name: "beta" }),
];

async function openApp(page: Page) {
  const calls: Call[] = [];
  await page.exposeFunction("ipc", (cmd: string, args: Record<string, unknown>) => {
    calls.push({ cmd, args });
    if (cmd === "list_jobs") return JOBS;
    if (cmd === "list_projects") return [project("~/code/app", "app", 2), project("~/code/beta", "beta", 1)];
    if (cmd === "list_agents" || cmd === "agent_history" || cmd === "list_accounts" || cmd === "search_sessions") return [];
    if (cmd === "permission_modes") return ["acceptEdits", "bypassPermissions", "manual"];
    if (cmd === "claude_permission_mode") return "";
    if (cmd === "create_job") return { id: "job-1", initialized: false };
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
  await expect(page.getByRole("button", { name: /^Newest done/ })).toBeVisible();
  return calls;
}

const sidebar = (page: Page) => page.getByRole("complementary");
const group = (page: Page, name: string) => sidebar(page).getByRole("region", { name });
const titles = (page: Page, name: string) => group(page, name).locator("button[title]").evaluateAll((rows) => rows.map((row) => row.getAttribute("title")));

test("the sidebar has New session, Search, Pinned, projects and a Settings footer, without Customize or view options", async ({ page }) => {
  await openApp(page);
  await expect(sidebar(page).getByRole("button", { name: "New session", exact: true })).toBeVisible();
  await expect(sidebar(page).getByRole("button", { name: "Search", exact: true })).toBeVisible();
  await expect(sidebar(page).getByRole("button", { name: "Settings", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Customize" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "View options" })).toHaveCount(0);
  for (const id of ["new", "search", "settings"]) await expect(sidebar(page).locator(`[data-shortcut="${id}"]`)).toHaveCount(1);

  await expect(group(page, "Pinned").getByRole("heading", { name: "Pinned" })).toBeVisible();
  expect(await titles(page, "Pinned")).toEqual(["Pinned work"]);
  expect(await titles(page, "app")).not.toContain("Pinned work");
  await expect(sidebar(page).getByTitle("Old experiment")).toHaveCount(0);
});

test("sessions sort attention first, then most recent, and projects with attention come first", async ({ page }) => {
  await openApp(page);
  expect(await titles(page, "app")).toEqual(["Broken build", "Asks a question", "Plan to approve", "Newest done", "Older done"]);
  const order = await sidebar(page).getByRole("region").evaluateAll((regions) => regions.map((region) => region.getAttribute("aria-label")));
  expect(order).toEqual(["Pinned", "app", "beta"]);
});

test("a project header collapses its sessions", async ({ page }) => {
  await openApp(page);
  await group(page, "app").getByRole("button", { name: "app", exact: true }).click();
  await expect(sidebar(page).getByTitle("Newest done")).toHaveCount(0);
  await group(page, "app").getByRole("button", { name: "app", exact: true }).click();
  await expect(sidebar(page).getByTitle("Newest done")).toBeVisible();
});

test("a project's + opens Home with that project selected", async ({ page }) => {
  const calls = await openApp(page);
  await sidebar(page).getByTitle("Newest done").click();
  await group(page, "beta").hover();
  await page.getByRole("button", { name: "New session in beta" }).click();
  await page.getByRole("combobox", { name: "What should we build?" }).fill("Start in beta");
  await page.getByRole("button", { name: "Send" }).click();
  await expect.poll(() => calls.find((call) => call.cmd === "create_job")?.args).toMatchObject({ job: { project_path: "~/code/beta" } });
});

test("the row menu and right-click offer Open in split, Pin, Rename, Archive, Close session and Delete", async ({ page }) => {
  const calls = await openApp(page);
  const row = sidebar(page).getByTitle("Newest done");
  await row.click({ button: "right" });
  await expect(page.getByRole("menuitem")).toHaveText(["Open in split", "Pin", "Rename", "Archive", "Close session", "Delete"]);
  await page.getByRole("menuitem", { name: "Close session" }).click();
  await expect.poll(() => calls.find((call) => call.cmd === "end_session")?.args).toEqual({ job_id: "j-done" });

  await row.hover();
  await page.getByRole("button", { name: "More options for Older done" }).click();
  await expect(page.getByRole("menuitem")).toHaveText(["Open in split", "Pin", "Rename", "Archive", "Close session", "Delete"]);
});

test("Mod+W closes the selected session", async ({ page }) => {
  const calls = await openApp(page);
  await sidebar(page).getByTitle("Older done").click();
  await page.keyboard.press("ControlOrMeta+KeyW");
  await expect.poll(() => calls.find((call) => call.cmd === "end_session")?.args).toEqual({ job_id: "j-old" });
});

test("Search has an Archived toggle that lists archived sessions", async ({ page }) => {
  await openApp(page);
  await sidebar(page).getByRole("button", { name: "Search", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("option", { name: /Older done/ })).toBeVisible();
  await expect(dialog.getByRole("option", { name: /Old experiment/ })).toHaveCount(0);
  const toggle = dialog.getByRole("button", { name: "Archived" });
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expect(dialog.getByRole("option", { name: /Old experiment/ })).toBeVisible();
  await expect(dialog.getByRole("option", { name: /Older done/ })).toHaveCount(0);
  await dialog.getByRole("option", { name: /Old experiment/ }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
