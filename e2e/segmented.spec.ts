import { expect, test, type Page } from "@playwright/test";

const api = `/@fs${process.cwd()}/node_modules/@tauri-apps/api`;

async function openHome(page: Page) {
  await page.exposeFunction("ipc", (cmd: string) => {
    if (cmd === "list_jobs" || cmd === "list_agents" || cmd === "agent_history") return [];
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
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem("factory.onboardingDone", "true");
  });
  await page.reload();
}

test("the thumb matches the selected segment", async ({ page }) => {
  await openHome(page);
  const group = page.getByRole("group", { name: "Work mode" });
  for (const name of ["Factory", "Normal · Chat"]) {
    await group.getByRole("button", { name }).click();
    await expect(group.getByRole("button", { name })).toHaveAttribute("aria-pressed", "true");
    await page.waitForTimeout(400);
    const thumb = await group.locator("span[aria-hidden]").boundingBox();
    const button = await group.getByRole("button", { name }).boundingBox();
    expect(Math.abs(thumb!.width - button!.width)).toBeLessThan(5);
    expect(Math.abs(thumb!.x - button!.x)).toBeLessThan(5);
  }
});

test("the command palette covers the segment labels", async ({ page }) => {
  await openHome(page);
  await page.keyboard.press("Control+k");
  await page.getByRole("dialog", { name: "Command palette" }).waitFor();
  await page.waitForTimeout(400);
  const covered = await page.locator('[aria-label="Work mode"] button', { hasText: "Chat" }).evaluate((label) => {
    const box = label.getBoundingClientRect();
    const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
    return !label.contains(top);
  });
  expect(covered).toBe(true);
});
