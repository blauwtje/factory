import { expect, test, type Page } from "@playwright/test";

type Call = { cmd: string; args: Record<string, unknown> };

const api = `/@fs${process.cwd()}/node_modules/@tauri-apps/api`;

const project = (interface_mode: "chat" | "cli" | null) => ({ path: "~/code/app", name: "app", last_used: 1, interface_mode, is_git: true, busy: false });

async function openHome(page: Page, options: { interface_mode?: "chat" | "cli" | null; prefs?: Record<string, unknown> } = {}) {
  const calls: Call[] = [];
  const projects = [project(options.interface_mode ?? null)];

  await page.exposeFunction("ipc", (cmd: string, args: Record<string, unknown>) => {
    calls.push({ cmd, args });
    if (cmd === "list_jobs" || cmd === "list_agents" || cmd === "agent_history" || cmd === "list_accounts") return [];
    if (cmd === "list_projects") return projects;
    if (cmd === "add_project") {
      projects.push({ ...project(null), path: args.path as string, name: "new-app" });
      return null;
    }
    if (cmd === "plugin:dialog|open") return "~/code/new-app";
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
  await page.evaluate((prefs) => {
    localStorage.clear();
    for (const [key, value] of Object.entries(prefs)) localStorage.setItem(`factory.${key}`, JSON.stringify(value));
  }, { onboardingDone: true, ...options.prefs });
  await page.reload();
  return calls;
}

const toggle = (page: Page) => page.getByRole("group", { name: "Work mode" });
const prompt = (page: Page) => page.getByRole("combobox", { name: "What should we build?" });
const created = async (calls: Call[]) => {
  await expect.poll(() => calls.some((call) => call.cmd === "create_job")).toBe(true);
  return calls.find((call) => call.cmd === "create_job")!.args;
};

test("Normal Chat is the default with one menu, the mic and Send", async ({ page }) => {
  const calls = await openHome(page);
  await expect(toggle(page).getByRole("button", { name: "Normal · Chat" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: /Start in app/ })).toBeVisible();
  for (const pill of [/^Model,/, /^Permissions,/, /^Account /, "Add"]) await expect(page.getByRole("button", { name: pill })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Dictate" })).toBeVisible();

  await page.getByRole("button", { name: "More options" }).click();
  for (const name of [/^Model/, /^Permissions/, /^Attach file$/]) await expect(page.getByRole("menuitem", { name })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: /^Account/ })).toHaveCount(0);
  await page.keyboard.press("Escape");

  await prompt(page).fill("Fix the typo");
  await page.getByRole("button", { name: "Send" }).click();
  expect(await created(calls)).toEqual({ job: { project_path: "~/code/app", prompt: "Fix the typo", mode: "solo", view: "chat" } });
});

test("Normal CLI starts Claude with the prompt", async ({ page }) => {
  const calls = await openHome(page, { interface_mode: "cli" });
  await expect(toggle(page).getByRole("button", { name: "Normal · CLI" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "Open terminal" })).toBeVisible();
  await prompt(page).fill("Run the tests");
  await page.getByRole("button", { name: "Start Claude" }).click();
  expect(await created(calls)).toEqual({ job: { project_path: "~/code/app", prompt: "Run the tests", mode: "solo", view: "terminal" } });
});

test("Normal CLI opens a plain terminal without a prompt", async ({ page }) => {
  const calls = await openHome(page, { interface_mode: "cli" });
  await page.getByRole("button", { name: "Open terminal" }).click();
  expect(await created(calls)).toEqual({ job: { project_path: "~/code/app", prompt: "", mode: "solo", view: "shell" } });
});

test("the default interface applies to projects that inherit it", async ({ page }) => {
  await openHome(page, { prefs: { defaultInterface: "cli" } });
  await expect(toggle(page).getByRole("button", { name: "Normal · CLI" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Start Claude" })).toBeVisible();
});

test("Factory shows a brief card without pickers and passes the Factory settings", async ({ page }) => {
  const calls = await openHome(page, { prefs: { requirePlanApproval: false, autoMerge: true } });
  await toggle(page).getByRole("button", { name: "Factory" }).click();
  await expect(prompt(page)).toHaveAttribute("placeholder", /Describe what you want built/);
  await expect(page.getByRole("button", { name: "More options" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Start Claude" })).toHaveCount(0);
  await prompt(page).fill("Add search to the header");
  await page.getByRole("button", { name: "Start Factory" }).click();
  expect(await created(calls)).toEqual({
    job: { project_path: "~/code/app", prompt: "Add search to the header", mode: "auto", view: "chat", require_plan_approval: false, auto_merge: true },
  });
});

test("Factory asks for plan approval and does not auto-merge by default", async ({ page }) => {
  const calls = await openHome(page);
  await toggle(page).getByRole("button", { name: "Factory" }).click();
  await prompt(page).fill("Plan the release");
  await prompt(page).press("Enter");
  expect(await created(calls)).toMatchObject({ job: { mode: "auto", view: "chat", require_plan_approval: true, auto_merge: false } });
});

test("Add project registers the chosen folder and selects it", async ({ page }) => {
  const calls = await openHome(page);
  await page.getByRole("button", { name: /Start in app/ }).click();
  await page.getByRole("menuitem", { name: /Add project/ }).click();
  await expect.poll(() => calls.find((call) => call.cmd === "add_project")?.args).toEqual({ path: "~/code/new-app" });
  await expect(page.getByRole("button", { name: /Start in new-app/ })).toBeVisible();
});
