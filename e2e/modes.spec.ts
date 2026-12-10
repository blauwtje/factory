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
      return [{ id: "lead-1", name: "lead", role: "solo-agent", model: "opus", effort: "high", why: "", worktree: "/tmp/wt", status: "running", kind: "lead", permission_mode: "default" }];
    if (cmd === "list_agents" || cmd === "agent_history") return [];
    if (cmd === "terminal_open") return { replay: "$ claude\r\n", end: 10 };
    if (cmd === "create_job") {
      const { project_path, prompt, mode, view } = (args as { job: { project_path: string; prompt: string; mode: string; view: string } }).job;
      jobs.push({ id: "job-1", title: prompt, status: "building", project_path, project_name: "app", mode, view });
      return { id: "job-1", initialized: false };
    }
    if (cmd === "list_projects") return [{ path: "~/code/app", name: "app", last_used: 1, interface_mode: "cli", is_git: true, busy: false }];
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
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem("factory.onboardingDone", "true");
  });
  await page.reload();
  const emit = (event: string, payload: unknown) =>
    page.evaluate(([name, data]) => (window as unknown as { emitEvent: (n: string, d: unknown) => Promise<void> }).emitEvent(name as string, data), [event, payload]);
  return { calls, emit };
}

const created = (calls: Call[]) => calls.find((call) => call.cmd === "create_job")!.args;
const prompt = (page: Page) => page.getByRole("combobox", { name: "What should we build?" });

test("terminal shows output and sends keystrokes", async ({ page }) => {
  const app = await openApp(page);
  await prompt(page).fill("Open the shell");
  await page.getByRole("button", { name: "Start Claude" }).click();
  await expect.poll(() => app.calls.some((call) => call.cmd === "create_job")).toBe(true);
  expect(created(app.calls)).toEqual({ job: { project_path: "~/code/app", prompt: "Open the shell", mode: "solo", view: "terminal" } });
  await page.getByRole("button", { name: /^Open the shell/ }).first().click();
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

test("Open terminal starts a plain shell session without a prompt", async ({ page }) => {
  const app = await openApp(page);
  await page.getByRole("button", { name: "Open terminal" }).click();
  await expect.poll(() => app.calls.some((call) => call.cmd === "create_job")).toBe(true);
  expect(created(app.calls)).toEqual({ job: { project_path: "~/code/app", prompt: "", mode: "solo", view: "shell" } });
});
