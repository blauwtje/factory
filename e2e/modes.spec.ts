import { expect, test, type Page } from "@playwright/test";

type Call = { cmd: string; args: Record<string, unknown> };

const api = `/@fs${process.cwd()}/node_modules/@tauri-apps/api`;

async function openApp(page: Page, options: { busy?: boolean } = {}) {
  const calls: Call[] = [];
  const jobs: Record<string, unknown>[] = [];

  await page.exposeFunction("ipc", (cmd: string, args: Record<string, unknown>) => {
    calls.push({ cmd, args });
    if (cmd === "list_jobs") return jobs;
    if (cmd === "list_agents" && jobs.length)
      return [{ id: "lead-1", name: "lead", role: "solo-agent", model: "opus", effort: "high", why: "", worktree: "/tmp/wt", status: "running", kind: "lead", permission_mode: "default" }];
    if (cmd === "list_agents" || cmd === "agent_history") return [];
    if (cmd === "set_job_view") {
      const { view, force } = args as { view: string; force: boolean };
      if (options.busy && view === "terminal" && !force) throw new Error("agent is busy");
      jobs[0].view = view;
      return null;
    }
    if (cmd === "terminal_open") return { replay: "$ claude\r\n", end: 10 };
    if (cmd === "create_job") {
      const { project_path, prompt, mode, view } = (args as { job: { project_path: string; prompt: string; mode: string; view: string } }).job;
      jobs.push({ id: "job-1", title: prompt, status: "building", project_path, project_name: "app", mode, view });
      return { id: "job-1", initialized: false };
    }
    if (cmd === "list_projects") return [{ path: "~/code/app", name: "app", last_used: 1 }];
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
  const emit = (event: string, payload: unknown) =>
    page.evaluate(([name, data]) => (window as unknown as { emitEvent: (n: string, d: unknown) => Promise<void> }).emitEvent(name as string, data), [event, payload]);
  return { calls, emit };
}

const created = (calls: Call[]) => calls.find((call) => call.cmd === "create_job")!.args;

test("starts an Orchestrator session", async ({ page }) => {
  const app = await openApp(page);
  const composer = page.getByRole("combobox", { name: "What should we build?" });
  await composer.fill("Plan the release");
  await expect(page.getByRole("button", { name: "Orchestrator" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Send" }).click();
  await expect.poll(() => app.calls.some((call) => call.cmd === "create_job")).toBe(true);
  expect(created(app.calls)).toEqual({ job: { project_path: "~/code/app", prompt: "Plan the release", mode: "auto", view: "chat" } });
});

test("starts a Chat session", async ({ page }) => {
  const app = await openApp(page);
  const composer = page.getByRole("combobox", { name: "What should we build?" });
  await composer.fill("Fix the typo");
  await page.getByRole("button", { name: "Chat" }).click();
  await page.getByRole("button", { name: "Send" }).click();
  await expect.poll(() => app.calls.some((call) => call.cmd === "create_job")).toBe(true);
  expect(created(app.calls)).toEqual({ job: { project_path: "~/code/app", prompt: "Fix the typo", mode: "solo", view: "chat" } });
});

test("starts a Terminal session", async ({ page }) => {
  const app = await openApp(page);
  const composer = page.getByRole("combobox", { name: "What should we build?" });
  await composer.fill("Open the shell");
  await composer.press("Meta+3");
  await expect(page.getByRole("button", { name: "Terminal" })).toHaveAttribute("aria-pressed", "true");
  await composer.press("Enter");
  await expect.poll(() => app.calls.some((call) => call.cmd === "create_job")).toBe(true);
  expect(created(app.calls)).toEqual({ job: { project_path: "~/code/app", prompt: "Open the shell", mode: "solo", view: "terminal" } });
});

test("terminal shows output and sends keystrokes", async ({ page }) => {
  const app = await openApp(page);
  const composer = page.getByRole("combobox", { name: "What should we build?" });
  await composer.fill("Open the shell");
  await composer.press("Meta+3");
  await composer.press("Enter");
  await page.getByRole("button", { name: /^Open the shell/ }).click();
  await expect.poll(() => app.calls.some((call) => call.cmd === "terminal_open")).toBe(true);
  await expect(page.locator(".xterm-rows")).toContainText("$ claude");
  await app.emit("terminal-data", { agent_id: "lead-1", data: "hello from claude", end: 27 });
  await expect(page.locator(".xterm-rows")).toContainText("hello from claude");
  await expect(page.getByRole("combobox", { name: "Message" })).toHaveCount(0);
  await page.locator(".xterm-helper-textarea").focus();
  await page.keyboard.type("y");
  await expect.poll(() => app.calls.some((call) => call.cmd === "terminal_write" && call.args.data === "y")).toBe(true);
  expect(app.calls.find((call) => call.cmd === "terminal_write")!.args.agent_id).toBe("lead-1");
});

async function openChatSession(page: Page) {
  const composer = page.getByRole("combobox", { name: "What should we build?" });
  await composer.fill("Fix the typo");
  await page.getByRole("button", { name: "Chat" }).click();
  await page.getByRole("button", { name: "Send" }).click();
  await page.getByRole("button", { name: /^Fix the typo/ }).click();
  await expect(page.getByRole("combobox", { name: "Message" })).toBeVisible();
}

const viewSwitch = (page: Page) => page.getByRole("group", { name: "Session view" });

test("switches chat to terminal and back", async ({ page }) => {
  const app = await openApp(page);
  await openChatSession(page);
  await viewSwitch(page).getByRole("button", { name: "Terminal" }).click();
  await expect(page.locator(".xterm-rows")).toContainText("$ claude");
  const names = app.calls.map((call) => call.cmd);
  expect(names.indexOf("set_job_view")).toBeGreaterThan(-1);
  expect(names.indexOf("set_job_view")).toBeLessThan(names.indexOf("terminal_open"));
  expect(app.calls.find((call) => call.cmd === "set_job_view")!.args).toEqual({ job_id: "job-1", view: "terminal", force: false });
  await expect(page.getByRole("combobox", { name: "Message" })).toHaveCount(0);

  await page.keyboard.press("Control+Backquote");
  await expect(page.getByText("End the terminal and continue in chat?")).toBeVisible();
  await page.getByRole("button", { name: "End terminal" }).click();
  await expect(page.getByRole("combobox", { name: "Message" })).toBeVisible();
  expect(app.calls.filter((call) => call.cmd === "set_job_view").at(-1)!.args).toEqual({ job_id: "job-1", view: "chat", force: true });
});

test("switches only after Stop and switch when the agent is busy", async ({ page }) => {
  const app = await openApp(page, { busy: true });
  await openChatSession(page);
  await viewSwitch(page).getByRole("button", { name: "Terminal" }).click();
  await expect(page.getByRole("button", { name: "Stop and switch" })).toBeVisible();
  await expect(page.locator(".xterm-rows")).toHaveCount(0);
  await page.getByRole("button", { name: "Stop and switch" }).click();
  await expect(page.locator(".xterm-rows")).toContainText("$ claude");
  expect(app.calls.filter((call) => call.cmd === "set_job_view").at(-1)!.args).toEqual({ job_id: "job-1", view: "terminal", force: true });
});
