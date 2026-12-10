import { expect, test, type Page } from "@playwright/test";

type Call = { cmd: string; args: Record<string, unknown> };

const api = `/@fs${process.cwd()}/node_modules/@tauri-apps/api`;

const now = Math.floor(Date.now() / 1000);

const project = (path: string, name: string, is_git: boolean) => ({ path, name, last_used: 1, interface_mode: null, is_git, busy: false });

const ACCOUNT = {
  id: "default",
  label: "user@example.com",
  email: "user@example.com",
  plan: "Max",
  config_dir: null,
  is_default: true,
  limits: [],
  updated_at: null,
  error: null,
  refreshing: false,
};

const JOB = {
  id: "j-1",
  title: "Earlier work",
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
};

type Options = { cli?: boolean; accounts?: boolean; jobs?: boolean; prefs?: Record<string, unknown> };

async function openApp(page: Page, options: Options = {}) {
  const calls: Call[] = [];
  const state = { cli: options.cli ?? true };
  const projects: ReturnType<typeof project>[] = [];

  await page.exposeFunction("ipc", (cmd: string, args: Record<string, unknown>) => {
    calls.push({ cmd, args });
    if (cmd === "claude_info") {
      if (!state.cli) throw new Error("claude not found");
      return { path: "/usr/local/bin/claude", version: "2.1.0" };
    }
    if (cmd === "list_accounts") return options.accounts === false ? [] : [ACCOUNT];
    if (cmd === "list_jobs") return options.jobs ? [JOB] : [];
    if (cmd === "list_agents" || cmd === "agent_history" || cmd === "search_sessions") return [];
    if (cmd === "list_projects") return projects;
    if (cmd === "add_project") {
      projects.push(project(args.path as string, "new-app", false));
      return null;
    }
    if (cmd === "plugin:dialog|open") return "~/code/new-app";
    if (cmd === "permission_modes") return ["acceptEdits", "bypassPermissions", "manual"];
    if (cmd === "claude_permission_mode") return "";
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
  }, options.prefs ?? {});
  await page.reload();
  return { calls, state };
}

const flow = (page: Page) => page.getByRole("region", { name: "Get started" });
const pref = (page: Page, key: string) => page.evaluate((name) => localStorage.getItem(`factory.${name}`), key);
const step = (page: Page, name: string) => flow(page).getByRole("heading", { name });
const next = (page: Page) => flow(page).getByRole("button", { name: "Continue" });

test("a first run walks through appearance, project, interface and Factory to Home", async ({ page }) => {
  const { calls } = await openApp(page);
  await expect(step(page, "Choose your look")).toBeVisible();
  await expect(flow(page).getByText("Step 1 of 4")).toBeVisible();
  await expect(step(page, "Install the Claude CLI")).toHaveCount(0);
  await expect(page.getByRole("combobox", { name: "What should we build?" })).toHaveCount(0);

  await flow(page).getByRole("radio", { name: /Dark/ }).click();
  await expect.poll(() => pref(page, "theme")).toBe('"dark"');
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await next(page).click();

  await expect(step(page, "Add your first project")).toBeVisible();
  await flow(page).getByRole("button", { name: "Choose folder" }).click();
  await expect.poll(() => calls.find((call) => call.cmd === "add_project")?.args).toEqual({ path: "~/code/new-app" });
  await expect(flow(page).getByText("Folder without git")).toBeVisible();
  await next(page).click();

  await expect(step(page, "Chat or CLI?")).toBeVisible();
  await flow(page).getByRole("radio", { name: /CLI/ }).click();
  await expect.poll(() => pref(page, "defaultInterface")).toBe('"cli"');
  await next(page).click();

  await expect(step(page, "Meet Factory")).toBeVisible();
  await flow(page).getByRole("button", { name: "Start working" }).click();

  await expect(flow(page)).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Start in new-app/ })).toBeVisible();
  await expect(page.getByRole("group", { name: "Work mode" }).getByRole("button", { name: "Normal · CLI" })).toHaveAttribute("aria-pressed", "true");
  expect(await pref(page, "onboardingDone")).toBe("true");
});

test("a user with sessions never sees the onboarding and it is marked done", async ({ page }) => {
  await openApp(page, { jobs: true });
  await expect(page.getByRole("combobox", { name: "What should we build?" })).toBeVisible();
  await expect(flow(page)).toHaveCount(0);
  await expect.poll(() => pref(page, "onboardingDone")).toBe("true");
});

test("the onboarding stays hidden once done", async ({ page }) => {
  await openApp(page, { prefs: { onboardingDone: true } });
  await expect(page.getByRole("combobox", { name: "What should we build?" })).toBeVisible();
  await expect(flow(page)).toHaveCount(0);
});

test("a missing CLI adds the install step, which advances once Claude is found", async ({ page }) => {
  const { state } = await openApp(page, { cli: false, accounts: false });
  await expect(step(page, "Install the Claude CLI")).toBeVisible();
  await expect(flow(page).getByText("Step 1 of 6")).toBeVisible();
  await expect(flow(page).getByText("curl -fsSL https://claude.ai/install.sh | bash")).toBeVisible();

  await flow(page).getByRole("button", { name: "Re-check" }).click();
  await expect(step(page, "Install the Claude CLI")).toBeVisible();

  state.cli = true;
  await flow(page).getByRole("button", { name: "Re-check" }).click();
  await expect(step(page, "Connect your Claude account")).toBeVisible();
  await expect(flow(page).getByText("claude auth login")).toBeVisible();
});

test("the account step shows only without a logged-in account and can be skipped", async ({ page }) => {
  await openApp(page, { accounts: false });
  await expect(step(page, "Connect your Claude account")).toBeVisible();
  await expect(flow(page).getByText("Step 1 of 5")).toBeVisible();
  await flow(page).getByRole("button", { name: "Skip" }).click();
  await expect(step(page, "Choose your look")).toBeVisible();
});
