import { expect, test, type Page } from "@playwright/test";

const api = `/@fs${process.cwd()}/node_modules/@tauri-apps/api`;

const SOLO = [{ id: "lead-1", name: "lead", role: "solo-agent", kind: "lead", model: "opus", effort: "high", why: "", worktree: "/tmp/wt", status: "running", permission_mode: "default" }];
const TEAM = [
  { id: "orch-1", name: "orchestrator", role: "orchestrator", kind: "lead", model: "opus", effort: "high", why: "", worktree: "/tmp/wt", status: "running", permission_mode: "default" },
  { id: "build-1", name: "builder", role: "builder", kind: "builder", model: "sonnet", effort: "medium", why: "", worktree: "/tmp/wt", status: "running", permission_mode: "default" },
];

type Seen = { properties: string[]; duration: number; zone: string; label: string };

async function openApp(page: Page, agents: typeof SOLO) {
  const jobs: Record<string, unknown>[] = [{ id: "job-0", title: "Earlier work", status: "done", project_path: "~/code/app", project_name: "app", mode: "solo", view: "chat" }];
  await page.exposeFunction("ipc", (cmd: string, args: Record<string, unknown>) => {
    if (cmd === "list_jobs") return jobs;
    if (cmd === "list_agents") return jobs.length ? agents : [];
    if (cmd === "agent_history") return [];
    if (cmd === "set_job_view") {
      jobs.find((job) => job.id === "job-1")!.view = (args as { view: string }).view;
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
        mockWindows("main");
        mockIPC((cmd, args) => window.ipc(cmd, args), { shouldMockEvents: true });
      `,
    }),
  );
  await page.route(/\/src\/main\.tsx/, async (route) => {
    const original = await (await route.fetch()).text();
    await route.fulfill({ contentType: "text/javascript", body: `import "/mock-ipc.js";\n${original}` });
  });
  await page.addInitScript(() => {
    const seen: Record<string, unknown>[] = [];
    (window as unknown as { seen: unknown }).seen = seen;
    const zoneOf = (target: Element | null) => (target?.closest("[data-motion]") as HTMLElement | null)?.dataset.motion ?? (target?.closest('[role="dialog"]') ? "dialog" : "other");
    const record = () => {
      for (const animation of document.getAnimations()) {
        const effect = animation.effect as KeyframeEffect;
        const properties = animation instanceof CSSTransition ? [animation.transitionProperty] : effect.getKeyframes().flatMap((frame) => Object.keys(frame));
        seen.push({ properties, duration: Number(effect.getTiming().duration), zone: zoneOf(effect.target as Element | null), label: String((effect.target as Element)?.className).slice(0, 80) });
      }
      requestAnimationFrame(record);
    };
    requestAnimationFrame(record);
  });
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
}

const start = (page: Page) => page.evaluate(() => ((window as unknown as { seen: unknown[] }).seen.length = 0));
const seen = (page: Page) => page.evaluate(() => (window as unknown as { seen: Seen[] }).seen);
const moves = (entries: Seen[]) => entries.filter((entry) => entry.duration >= 1 && entry.properties.some((name) => name === "transform" || name === "translate" || name === "scale"));
const fades = (entries: Seen[], zone: string) => entries.filter((entry) => entry.zone === zone && entry.properties.some((name) => name === "opacity" || name === "transform") && entry.duration >= 120 && entry.duration <= 220);

async function startSession(page: Page) {
  const composer = page.getByRole("combobox", { name: "What should we build?" });
  await composer.fill("Fix the typo");
  await page.getByRole("button", { name: "Chat" }).click();
  await start(page);
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByRole("navigation", { name: "Sessions" }).getByRole("button", { name: /^Fix the typo/ })).toBeVisible();
}

async function openSession(page: Page) {
  await page.getByRole("navigation", { name: "Sessions" }).getByRole("button", { name: /^Fix the typo/ }).click();
  await expect(page.getByRole("combobox", { name: "Message" })).toBeVisible();
}

async function openPalette(page: Page) {
  await start(page);
  await page.keyboard.press("Meta+k");
  await expect(page.getByRole("dialog")).toBeVisible();
}

const actions: Record<string, (page: Page) => Promise<void>> = {
  "session-row": async (page) => {
    await openApp(page, SOLO);
    await startSession(page);
  },
  "agent-panel": async (page) => {
    await openApp(page, TEAM);
    await startSession(page);
    await openSession(page);
    await start(page);
    await page.getByRole("tab", { name: /builder/ }).click();
  },
  view: async (page) => {
    await openApp(page, SOLO);
    await startSession(page);
    await openSession(page);
    await start(page);
    await page.getByRole("group", { name: "Session view" }).getByRole("button", { name: "Terminal" }).click();
    await expect(page.locator(".xterm-rows")).toContainText("$ claude");
  },
  dialog: async (page) => {
    await openApp(page, SOLO);
    await openPalette(page);
  },
};

test.describe("motion", () => {
  for (const [zone, act] of Object.entries(actions)) {
    test(`${zone} starts a 120-220ms transform or opacity animation`, async ({ page }) => {
      await act(page);
      await expect.poll(async () => fades(await seen(page), zone).length).toBeGreaterThan(0);
    });
  }
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  for (const [zone, act] of Object.entries(actions)) {
    test(`${zone} changes no transform`, async ({ page }) => {
      await act(page);
      await page.waitForTimeout(400);
      expect(moves(await seen(page)).map((entry) => `${entry.zone} ${entry.duration} ${entry.label}`)).toEqual([]);
    });
  }
});
