import { expect, test } from "@playwright/test";

const api = `/@fs${process.cwd()}/node_modules/@tauri-apps/api`;
const project = "northwind-industries-holdings-international-services";

test("a long project name truncates instead of running under the title bar actions", async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 700 });
  await page.exposeFunction("ipc", (cmd: string) => {
    if (cmd === "list_jobs") return [{ id: "job-1", title: "Fix the login flow", status: "building", active: true, project_path: `~/code/${project}`, project_name: project, mode: "solo", view: "chat", branch: "factory/fix-login" }];
    if (cmd === "list_agents") return [{ id: "lead-1", name: "lead", role: "solo-agent", model: "opus", effort: "high", why: "", worktree: "/tmp/wt", status: "running", kind: "lead", permission_mode: "default" }];
    if (cmd === "list_projects") return [];
    if (cmd === "agent_history") return [];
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
  await page.getByRole("button", { name: /Fix the login flow/ }).first().click();
  const crumb = page.getByRole("navigation", { name: "Breadcrumb" });
  const view = page.getByRole("button", { name: "Terminal" });
  await expect(view).toBeVisible();
  const title = (await crumb.getByText("Fix the login flow").boundingBox())!;
  expect(title.width).toBeGreaterThanOrEqual(64);
  const crumbBox = (await crumb.boundingBox())!;
  const viewBox = (await view.boundingBox())!;
  expect(crumbBox.x + crumbBox.width).toBeLessThanOrEqual(viewBox.x);
  const lastRight = await crumb.evaluate((nav) => nav.lastElementChild!.getBoundingClientRect().right);
  expect(lastRight).toBeLessThanOrEqual(crumbBox.x + crumbBox.width + 0.5);
});
