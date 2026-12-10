import { expect, test, type Page } from "@playwright/test";

type Call = { cmd: string; args: Record<string, unknown> };

const api = `/@fs${process.cwd()}/node_modules/@tauri-apps/api`;

const now = Math.floor(Date.now() / 1000);

const agent = (id: string, name: string, kind: string, status: string) => ({ id, name, role: kind, kind, model: "opus", effort: "high", why: "", worktree: "/tmp/wt", status, permission_mode: "default" });

const AGENTS = [agent("lead-1", "lead", "lead", "running"), agent("build-1", "builder", "builder", "running"), agent("review-1", "reviewer", "reviewer", "waiting")];

async function openFactory(page: Page, job: Record<string, unknown> = {}) {
  const calls: Call[] = [];
  const row = {
    id: "job-1",
    title: "Add search",
    status: "building",
    project_path: "~/code/app",
    project_name: "app",
    branch: "factory/add-search",
    archived: false,
    pinned: false,
    view: "chat",
    mode: "auto",
    workspace: "worktree",
    active: true,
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
    if (cmd === "list_projects") return [{ path: "~/code/app", name: "app", last_used: 1, interface_mode: null, is_git: true, busy: false }];
    if (cmd === "list_agents") return AGENTS;
    if (["agent_history", "job_changes", "job_commits", "list_accounts", "search_sessions", "job_overlaps"].includes(cmd)) return [];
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
  await page.getByRole("button", { name: /^Add search/ }).first().click();
  await expect(agentList(page)).toBeVisible();
  return {
    calls,
    emit: (agent_id: string, event: unknown) =>
      page.evaluate((payload) => (window as unknown as { emitEvent: (n: string, d: unknown) => Promise<void> }).emitEvent("agent-event", payload), { job_id: "job-1", agent_id, event }),
  };
}

const agentList = (page: Page) => page.getByRole("list", { name: "Agents" });
const row = (page: Page, name: RegExp) => agentList(page).getByRole("button", { name });
const stepper = (page: Page) => page.getByRole("list", { name: "Factory progress" });

test("a Factory session shows the Plan, Build, Review, Merge stepper with the current step", async ({ page }) => {
  await openFactory(page);
  await expect(stepper(page).getByRole("listitem")).toHaveText([/Plan/, /Build/, /Review/, /Merge/]);
  await expect(stepper(page).locator("[aria-current=step]")).toHaveText(/Build/);
  await expect(page.getByRole("tab")).toHaveCount(0);
});

test("each agent has one line with its status, then its latest action", async ({ page }) => {
  const app = await openFactory(page);
  await expect(agentList(page).getByRole("button")).toHaveCount(3);
  await expect(row(page, /Orchestrator/)).toBeVisible();
  await expect(row(page, /reviewer/)).toContainText("Waiting");
  await expect(row(page, /builder/)).toContainText("Running");
  await app.emit("build-1", { ToolUse: { id: "t1", name: "Bash", input: { command: "npm test" } } });
  await expect(row(page, /builder/)).toContainText("Running npm test");
});

test("clicking a line opens that agent's stream and Back returns to the progress", async ({ page }) => {
  const app = await openFactory(page);
  await row(page, /builder/).click();
  await app.emit("build-1", { Assistant: { content: "Indexing the docs" } });
  await expect(page.getByText("Indexing the docs")).toBeVisible();
  await expect(agentList(page)).toHaveCount(0);
  await page.getByRole("button", { name: "Back to progress" }).click();
  await expect(agentList(page)).toBeVisible();
  await expect(page.getByRole("button", { name: "Back to progress" })).toHaveCount(0);
  await expect(row(page, /^builder/)).toContainText("Indexing the docs");
});

test("a plan waiting for approval shows one decision card and one primary", async ({ page }) => {
  await openFactory(page, { status: "awaiting_approval" });
  await expect(page.getByRole("region", { name: "Plan approval" })).toBeVisible();
  await expect(stepper(page).locator("[aria-current=step]")).toHaveText(/Plan/);
  await expect(page.locator("[data-variant=primary]")).toHaveCount(1);
  await expect(page.locator("[data-variant=primary]")).toHaveText("Approve plan");
});

test("a permission prompt shows a decision card that opens the asking agent", async ({ page }) => {
  const app = await openFactory(page);
  await app.emit("build-1", { ControlRequest: { request_id: "r1", tool_name: "Bash", input: { command: "rm -rf dist" } } });
  const card = page.getByRole("region", { name: "Permission needed" });
  await expect(card).toContainText("builder");
  await card.getByRole("button", { name: "Open builder" }).click();
  await expect(page.getByRole("button", { name: "Allow once" })).toBeVisible();
});

test("the steer composer messages the lead", async ({ page }) => {
  const app = await openFactory(page);
  await page.getByRole("combobox", { name: "Message" }).fill("Skip the docs");
  await page.getByRole("button", { name: "Send" }).click();
  await expect.poll(() => app.calls.find((call) => call.cmd === "send_message")?.args).toEqual({ agent_id: "lead-1", text: "Skip the docs" });
});
