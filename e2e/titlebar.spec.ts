import { expect, test } from "@playwright/test";

const api = `/@fs${process.cwd()}/node_modules/@tauri-apps/api`;
const title = "Fix the login flow so that a returning user with an expired session lands back on the page they asked for";

test("a long session title truncates before the primary and the session menu", async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 700 });
  await page.exposeFunction("ipc", (cmd: string) => {
    if (cmd === "list_jobs") return [{ id: "job-1", title, status: "done", active: true, project_path: "~/code/app", project_name: "app", mode: "solo", view: "chat", branch: "factory/fix-login", workspace: "worktree", cleaned_up: false }];
    if (cmd === "list_agents") return [{ id: "lead-1", name: "lead", role: "solo-agent", model: "opus", effort: "high", why: "", worktree: "/tmp/wt", status: "running", kind: "lead", permission_mode: "default" }];
    if (cmd === "list_projects") return [];
    if (cmd === "agent_history") return [];
    if (cmd === "job_changes") return [{ path: "src/login.ts", old_path: null, status: "Modified", binary: false, before: "", after: "x" }];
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
  const header = page.locator("[data-slot=session-header]");
  const heading = header.getByRole("heading", { name: title });
  const primary = header.getByRole("button", { name: "Review changes" });
  const menu = header.getByRole("button", { name: "Session actions" });
  await expect(primary).toBeVisible();
  await expect(menu).toBeVisible();
  const titleBox = (await heading.boundingBox())!;
  expect(titleBox.width).toBeGreaterThanOrEqual(64);
  const primaryBox = (await primary.boundingBox())!;
  const menuBox = (await menu.boundingBox())!;
  expect(titleBox.x + titleBox.width).toBeLessThanOrEqual(primaryBox.x);
  expect(primaryBox.x + primaryBox.width).toBeLessThanOrEqual(menuBox.x);
  expect(await heading.evaluate((node) => node.scrollWidth > node.clientWidth)).toBe(true);
});
