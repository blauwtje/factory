import { expect, test, type Page } from "@playwright/test";

type Call = { cmd: string; args: Record<string, unknown> };

const api = `/@fs${process.cwd()}/node_modules/@tauri-apps/api`;

async function openApp(page: Page) {
  const calls: Call[] = [];
  const jobs: Record<string, unknown>[] = [];

  await page.exposeFunction("ipc", (cmd: string, args: Record<string, unknown>) => {
    calls.push({ cmd, args });
    if (cmd === "list_jobs") return jobs;
    if (cmd === "list_agents" && jobs.length)
      return [{ id: "lead-1", name: "lead", role: "lead", model: "opus", effort: "high", why: "", worktree: "/tmp/wt", status: "running", kind: "lead", permission_mode: "default" }];
    if (cmd === "list_agents" || cmd === "agent_history") return [];
    if (cmd === "terminal_open") return { replay: "$ claude\r\n" };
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
  await page.getByRole("button", { name: /Open the shell/ }).click();
  await expect.poll(() => app.calls.some((call) => call.cmd === "terminal_open")).toBe(true);
  await expect(page.locator(".xterm-rows")).toContainText("$ claude");
  await app.emit("terminal-data", { agent_id: "lead-1", data: "hello from claude" });
  await expect(page.locator(".xterm-rows")).toContainText("hello from claude");
  await expect(page.getByRole("combobox", { name: "Message" })).toHaveCount(0);
  await page.locator(".xterm-helper-textarea").focus();
  await page.keyboard.type("y");
  await expect.poll(() => app.calls.some((call) => call.cmd === "terminal_write" && call.args.data === "y")).toBe(true);
  expect(app.calls.find((call) => call.cmd === "terminal_write")!.args.agent_id).toBe("lead-1");
});
