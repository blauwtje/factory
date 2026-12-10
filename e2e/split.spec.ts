import { expect, test, type Page } from "@playwright/test";

type Call = { cmd: string; args: Record<string, unknown> };

const api = `/@fs${process.cwd()}/node_modules/@tauri-apps/api`;

const now = Math.floor(Date.now() / 1000);

const lead = (id: string) => ({ id, name: "lead", role: "solo-agent", model: "opus", effort: "high", why: "", worktree: "/tmp/wt", status: "done", kind: "lead", permission_mode: "default" });

const job = (id: string, title: string, over: Record<string, unknown>) => ({
  id,
  title,
  status: "done",
  project_path: "~/code/app",
  project_name: "app",
  branch: `factory/${id}`,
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
  ...over,
});

const CHANGE = { path: "src/login.ts", old_path: null, status: "Modified", binary: false, before: "const a = 1;\n", after: "const a = 2;\n" };

const A = "Fix the login flow";
const B = "Write the docs";

async function openApp(page: Page, over: Record<string, unknown> = {}, changes = false) {
  const calls: Call[] = [];
  const jobs = [job("job-a", A, { last_active_at: now - 60, ...over }), job("job-b", B, { last_active_at: now - 120, ...over })];
  await page.exposeFunction("ipc", (cmd: string, args: Record<string, unknown>) => {
    calls.push({ cmd, args });
    if (cmd === "list_jobs") return jobs;
    if (cmd === "list_projects") return [{ path: "~/code/app", name: "app", last_used: 1, interface_mode: null, is_git: true, busy: false }];
    if (cmd === "list_agents") return [lead(args.job_id === "job-a" ? "lead-a" : "lead-b")];
    if (cmd === "job_changes") return changes && (args.scope as { kind: string }).kind === "branch" ? [CHANGE] : [];
    if (cmd === "merge_forecast") return "Clean";
    if (["agent_history", "job_commits", "list_accounts", "search_sessions", "job_overlaps"].includes(cmd)) return [];
    return null;
  });
  await page.route("**/mock-ipc.js", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: `
        import { mockIPC, mockWindows } from "${api}/mocks.js";
        import { emit } from "${api}/event.js";
        window.emitEvent = emit;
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
  await row(page, A).click();
  await expect(headers(page)).toHaveCount(1);
  return {
    calls,
    emit: (job_id: string, agent_id: string, event: unknown) =>
      page.evaluate((payload) => (window as unknown as { emitEvent: (n: string, d: unknown) => Promise<void> }).emitEvent("agent-event", payload), { job_id, agent_id, event }),
  };
}

const row = (page: Page, title: string) => page.getByRole("complementary").getByRole("button", { name: new RegExp(`^${title}`) }).first();
const headers = (page: Page) => page.locator("[data-slot=session-header]");
const panes = (page: Page) => page.locator("[data-split-pane]");
const pane = (page: Page, title: string) => panes(page).filter({ has: page.getByRole("heading", { name: title }) });
const heading = (page: Page, title: string) => pane(page, title).getByRole("heading", { name: title });

async function splitByMenu(page: Page, title: string) {
  await row(page, title).click({ button: "right" });
  await page.getByRole("menuitem", { name: "Open in split" }).click();
  await expect(headers(page)).toHaveCount(2);
}

test("Open in split from the sidebar row menu shows two sessions side by side and × closes the split", async ({ page }) => {
  await openApp(page);
  await splitByMenu(page, B);
  await expect(panes(page)).toHaveCount(2);
  await expect(panes(page).nth(0).getByRole("heading", { name: A })).toBeVisible();
  await expect(panes(page).nth(1).getByRole("heading", { name: B })).toBeVisible();
  await expect(page.getByRole("separator", { name: "Resize split" })).toBeVisible();
  await expect(panes(page).nth(0).getByRole("button", { name: "Close split" })).toHaveCount(0);

  await panes(page).nth(1).getByRole("button", { name: "Close split" }).click();
  await expect(headers(page)).toHaveCount(1);
  await expect(heading(page, A)).toBeVisible();
});

test("Open in split from the session menu picks the other session from search", async ({ page }) => {
  await openApp(page);
  await headers(page).getByRole("button", { name: "Session actions" }).click();
  await page.getByRole("menuitem", { name: "Open in split" }).click();
  await page.getByRole("dialog").getByRole("option", { name: new RegExp(B) }).first().click();
  await expect(headers(page)).toHaveCount(2);
  await expect(panes(page).nth(1).getByRole("heading", { name: B })).toBeVisible();
  await expect(panes(page).nth(1).getByRole("button", { name: "Session actions" })).toBeVisible();
  await panes(page).nth(1).getByRole("button", { name: "Session actions" }).click();
  await expect(page.getByRole("menuitem", { name: "Open in split" })).toHaveCount(0);
});

test("dragging a row onto the workspace previews the target half and opens the split there", async ({ page }) => {
  await openApp(page);
  const workspace = (await page.locator("main").boundingBox())!;
  const source = (await row(page, B).boundingBox())!;
  await page.mouse.move(source.x + 20, source.y + source.height / 2);
  await page.mouse.down();
  await page.mouse.move(workspace.x + workspace.width * 0.8, workspace.y + workspace.height / 2, { steps: 10 });
  const preview = page.locator("[data-drop-zone]");
  await expect(preview).toBeVisible();
  await expect(preview).toHaveAttribute("data-drop-zone", "right");
  await expect.poll(async () => (await preview.boundingBox())!.x).toBeGreaterThanOrEqual(workspace.x + workspace.width / 2 - 8);

  await page.mouse.move(workspace.x + workspace.width * 0.2, workspace.y + workspace.height / 2, { steps: 5 });
  await expect(preview).toHaveAttribute("data-drop-zone", "left");
  await page.mouse.move(workspace.x + workspace.width * 0.8, workspace.y + workspace.height / 2, { steps: 5 });
  await page.mouse.up();
  await expect(preview).toHaveCount(0);
  await expect(panes(page)).toHaveCount(2);
  await expect(panes(page).nth(0).getByRole("heading", { name: A })).toBeVisible();
  await expect(panes(page).nth(1).getByRole("heading", { name: B })).toBeVisible();
});

test("a drag dropped outside the workspace cancels", async ({ page }) => {
  await openApp(page);
  const source = (await row(page, B).boundingBox())!;
  await page.mouse.move(source.x + 20, source.y + source.height / 2);
  await page.mouse.down();
  await page.mouse.move(source.x + 20, source.y + source.height * 3, { steps: 6 });
  await page.mouse.up();
  await expect(page.locator("[data-drop-zone]")).toHaveCount(0);
  await expect(headers(page)).toHaveCount(1);
  await expect(heading(page, A)).toBeVisible();
});

test("opening a session already shown in the other pane focuses that pane", async ({ page }) => {
  await openApp(page);
  await splitByMenu(page, B);
  await heading(page, A).click();
  await expect(pane(page, A)).toHaveAttribute("data-focused", "true");
  await expect(pane(page, B)).toHaveAttribute("data-focused", "false");

  await row(page, B).click();
  await expect(panes(page)).toHaveCount(2);
  await expect(pane(page, B)).toHaveAttribute("data-focused", "true");
  await expect(pane(page, A)).toHaveAttribute("data-focused", "false");

  await row(page, A).click({ button: "right" });
  await page.getByRole("menuitem", { name: "Open in split" }).click();
  await expect(panes(page)).toHaveCount(2);
  await expect(pane(page, A)).toHaveAttribute("data-focused", "true");
});

test("Mod+W closes only the session in the focused pane", async ({ page }) => {
  const { calls } = await openApp(page);
  await splitByMenu(page, B);
  await heading(page, B).click();
  await page.keyboard.press("ControlOrMeta+w");
  await expect.poll(() => calls.filter((call) => call.cmd === "end_session").map((call) => call.args)).toEqual([{ job_id: "job-b" }]);
});

test("Mod+Enter approves only the plan in the focused pane and only that pane has the accent primary", async ({ page }) => {
  const { calls } = await openApp(page, { status: "awaiting_approval" });
  await splitByMenu(page, B);
  await heading(page, A).click();
  await expect(page.locator("[data-variant=primary]")).toHaveCount(1);
  await expect(pane(page, A).locator("[data-variant=primary]")).toHaveText("Approve plan");
  await page.keyboard.press("ControlOrMeta+Enter");
  await expect.poll(() => calls.filter((call) => call.cmd === "approve_plan").map((call) => call.args)).toEqual([{ job_id: "job-a" }]);
});

test("a question in the other pane does not take the keys of the focused pane", async ({ page }) => {
  const { calls, emit } = await openApp(page);
  await splitByMenu(page, B);
  await heading(page, A).click();
  await emit("job-b", "lead-b", {
    ControlRequest: {
      request_id: "q-b",
      tool_name: "AskUserQuestion",
      input: { questions: [{ question: "Which docs?", header: "Docs", multiSelect: false, options: [{ label: "README", description: "" }, { label: "Guide", description: "" }] }] },
    },
  });
  await expect(pane(page, B).getByText("Which docs?")).toBeVisible();
  await page.keyboard.press("1");
  await page.keyboard.press("Escape");
  await expect(pane(page, B).getByRole("radio", { name: /README/ })).not.toBeChecked();
  expect(calls.some((call) => call.cmd === "answer_permission")).toBe(false);
});

test("permission keys answer only the card in the focused pane", async ({ page }) => {
  const { calls, emit } = await openApp(page);
  await splitByMenu(page, B);
  for (const [jobId, agentId, id] of [["job-a", "lead-a", "p-a"], ["job-b", "lead-b", "p-b"]]) {
    await emit(jobId, agentId, { ControlRequest: { request_id: id, tool_name: "Bash", input: { command: "npm test" } } });
  }
  await expect(page.getByRole("button", { name: "Allow once" })).toHaveCount(2);
  await pane(page, A).getByText("npm test").first().click();
  await page.keyboard.press("Enter");
  await expect.poll(() => calls.filter((call) => call.cmd === "answer_permission").map((call) => call.args.agent_id)).toEqual(["lead-a"]);
});

test("a palette session action acts only on the focused pane", async ({ page }) => {
  await openApp(page, {}, true);
  await splitByMenu(page, B);
  await heading(page, B).click();
  await page.keyboard.press("ControlOrMeta+k");
  await page.getByRole("dialog").getByRole("option", { name: /Review changes/ }).first().click();
  await expect(page.getByRole("separator", { name: "Resize review panel" })).toHaveCount(1);
  await expect(pane(page, B).getByRole("separator", { name: "Resize review panel" })).toBeVisible();
});
