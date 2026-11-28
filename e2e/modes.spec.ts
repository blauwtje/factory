import { expect, test, type Page } from "@playwright/test";

type Call = { cmd: string; args: Record<string, unknown> };

const api = `/@fs${process.cwd()}/node_modules/@tauri-apps/api`;

async function openApp(page: Page) {
  const calls: Call[] = [];
  const jobs: Record<string, unknown>[] = [];

  await page.exposeFunction("ipc", (cmd: string, args: Record<string, unknown>) => {
    calls.push({ cmd, args });
    if (cmd === "list_jobs") return jobs;
    if (cmd === "list_agents" || cmd === "agent_history") return [];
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
  return { calls };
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
