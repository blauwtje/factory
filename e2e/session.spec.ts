import { expect, test, type Page } from "@playwright/test";

type Call = { cmd: string; args: Record<string, unknown> };

const api = `/@fs${process.cwd()}/node_modules/@tauri-apps/api`;

const now = Math.floor(Date.now() / 1000);

const LEAD = { id: "lead-1", name: "lead", role: "solo-agent", model: "opus", effort: "high", why: "", worktree: "/tmp/wt", status: "done", kind: "lead", permission_mode: "default" };

const CHANGE = { path: "src/login.ts", old_path: null, status: "Modified", binary: false, before: "const a = 1;\n", after: "const a = 2;\n" };

type Options = { job?: Record<string, unknown>; changes?: boolean; forecast?: unknown };

async function openSession(page: Page, { job = {}, changes = true, forecast = "Clean" }: Options = {}) {
  const calls: Call[] = [];
  const row = {
    id: "job-1",
    title: "Fix the login flow",
    status: "done",
    project_path: "~/code/app",
    project_name: "app",
    branch: "factory/fix-login",
    archived: false,
    pinned: false,
    view: "chat",
    mode: "solo",
    workspace: "worktree",
    active: false,
    failed: false,
    cleaned_up: false,
    created_at: now - 3600,
    last_active_at: now - 60,
    needs_reply: false,
    ...job,
  };
  await page.exposeFunction("ipc", (cmd: string, args: Record<string, unknown>) => {
    calls.push({ cmd, args });
    if (cmd === "list_jobs") return [row];
    if (cmd === "list_projects") return [{ path: "~/code/app", name: "app", last_used: 1, interface_mode: null, is_git: row.workspace === "worktree", busy: false }];
    if (cmd === "list_agents") return [LEAD];
    if (cmd === "job_changes") return changes && (args.scope as { kind: string }).kind === "branch" ? [CHANGE] : [];
    if (cmd === "merge_forecast") return forecast;
    if (cmd === "merge_job") return args.overwrite || forecast === "Clean" ? { Merged: { commit: "abc1234" } } : forecast;
    if (cmd === "terminal_open") return { replay: "$ ", end: 2 };
    if (["agent_history", "job_commits", "list_accounts", "search_sessions", "job_overlaps"].includes(cmd)) return [];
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
  await page.getByRole("button", { name: /^Fix the login flow/ }).first().click();
  await expect(header(page)).toBeVisible();
  return calls;
}

const header = (page: Page) => page.locator("[data-slot=session-header]");
const primaries = (page: Page) => header(page).locator("[data-variant=primary]");
const menu = (page: Page) => header(page).getByRole("button", { name: "Session actions" });

test("the session header shows the title, a quiet branch label, one primary and one menu, without view switch or Diff and Activity bar", async ({ page }) => {
  const calls = await openSession(page);
  await expect(header(page).getByRole("heading", { name: "Fix the login flow" })).toBeVisible();
  await expect(header(page).getByText("factory/fix-login")).toBeVisible();
  await expect(menu(page)).toHaveCount(1);
  await expect(primaries(page)).toHaveCount(1);
  await expect(primaries(page)).toHaveText("Review changes");
  await expect(page.getByRole("combobox", { name: "Session view" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Diff", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Activity/ })).toHaveCount(0);

  await page.keyboard.press("Control+Backquote");
  expect(calls.some((call) => call.cmd === "set_job_view")).toBe(false);
  await expect(page.getByText("Ctrl+`")).toHaveCount(0);
});

test("Review changes opens a resizable panel next to the conversation and the primary becomes Merge", async ({ page }) => {
  await openSession(page);
  await primaries(page).click();
  await expect(page.getByRole("separator", { name: "Resize review panel" })).toBeVisible();
  await expect(page.getByText("src/login.ts")).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Message" })).toBeVisible();
  await expect(primaries(page)).toHaveCount(1);
  await expect(primaries(page)).toContainText("Merge");
});

test("the primary is Approve plan while a plan waits for approval", async ({ page }) => {
  await openSession(page, { job: { status: "awaiting_approval", mode: "auto" }, changes: false });
  await expect(primaries(page)).toHaveCount(1);
  await expect(primaries(page)).toHaveText("Approve plan");
});

test("a session without changes has no primary", async ({ page }) => {
  await openSession(page, { changes: false });
  await expect(header(page).getByRole("heading", { name: "Fix the login flow" })).toBeVisible();
  await expect(primaries(page)).toHaveCount(0);
});

test("a direct session has no branch label and no primary", async ({ page }) => {
  const calls = await openSession(page, { job: { workspace: "direct", branch: "" } });
  await expect(header(page).getByRole("heading", { name: "Fix the login flow" })).toBeVisible();
  await expect(header(page).getByText("Sandbox")).toHaveCount(0);
  await expect(primaries(page)).toHaveCount(0);
  expect(calls.some((call) => call.cmd === "job_changes")).toBe(false);
});

test("a sandbox merge with conflicts lists the files with Overwrite and Cancel", async ({ page }) => {
  const calls = await openSession(page, { job: { workspace: "sandbox", branch: "", mode: "auto" }, forecast: { Conflict: { files: ["src/login.ts"] } } });
  await expect(header(page).getByText("Sandbox", { exact: true })).toBeVisible();
  await primaries(page).click();
  await primaries(page).click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toContainText("src/login.ts");
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toHaveCount(0);
  expect(calls.some((call) => call.cmd === "merge_job")).toBe(false);

  await primaries(page).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Overwrite" }).click();
  await expect.poll(() => calls.find((call) => call.cmd === "merge_job")?.args).toEqual({ job_id: "job-1", overwrite: true });
});

test("the session menu has Close session, which ends the session", async ({ page }) => {
  const calls = await openSession(page);
  await menu(page).click();
  await page.getByRole("menuitem", { name: "Close session" }).click();
  await expect.poll(() => calls.find((call) => call.cmd === "end_session")?.args).toEqual({ job_id: "job-1" });
});

test("double-clicking the title renames the session", async ({ page }) => {
  const calls = await openSession(page);
  await header(page).getByRole("heading", { name: "Fix the login flow" }).dblclick();
  const input = header(page).getByRole("textbox", { name: "Session title" });
  await input.fill("Fix the sign-in flow");
  await input.press("Enter");
  await expect.poll(() => calls.find((call) => call.cmd === "rename_job")?.args).toEqual({ job_id: "job-1", title: "Fix the sign-in flow" });
});

test("a shell session renders a full-bleed terminal without a composer", async ({ page }) => {
  await openSession(page, { job: { view: "shell" }, changes: false });
  await expect(page.locator(".xterm-rows")).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Message" })).toHaveCount(0);
});
