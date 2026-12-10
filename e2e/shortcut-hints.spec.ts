import { expect, test, type Page } from "@playwright/test";

const api = `/@fs${process.cwd()}/node_modules/@tauri-apps/api`;

const MOD = process.platform === "darwin" ? "Meta" : "Control";
const GLYPH = process.platform === "darwin" ? "⌘" : "Ctrl";

async function openHome(page: Page) {
  await page.exposeFunction("ipc", (cmd: string) => {
    if (cmd === "list_jobs" || cmd === "list_agents" || cmd === "agent_history" || cmd === "list_accounts" || cmd === "list_projects") return [];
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
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem("factory.onboardingDone", "true");
  });
  await page.reload();
  await expect(page.getByRole("button", { name: "New session" })).toBeVisible();
}

const badges = (page: Page) => page.locator("[data-shortcut-hint]");

test("the resting UI shows no shortcut badges", async ({ page }) => {
  await openHome(page);
  await page.waitForTimeout(400);
  await expect(badges(page)).toHaveCount(0);
  await expect(page.locator("kbd")).toHaveCount(0);
});

test("holding the modifier for 250 ms shows badges on shortcut controls and keyup hides them", async ({ page }) => {
  await openHome(page);
  await page.keyboard.down(MOD);
  expect(await badges(page).count()).toBe(0);
  await expect(badges(page)).toHaveCount(3);
  await expect(page.locator('[data-shortcut-hint="new"]')).toHaveText(`${GLYPH}N`);
  await expect(page.locator('[data-shortcut-hint="search"]')).toHaveText(`${GLYPH}K`);
  await expect(page.locator('[data-shortcut-hint="settings"]')).toHaveText(`${GLYPH},`);
  await page.keyboard.up(MOD);
  await expect(badges(page)).toHaveCount(0);
});

test("badges show only for data-shortcut actions that have keys", async ({ page }) => {
  await openHome(page);
  await page.evaluate(() => {
    for (const id of ["merge", "home", "nonsense"]) {
      const button = document.createElement("button");
      button.textContent = id;
      button.dataset.shortcut = id;
      button.style.cssText = "position:fixed;top:200px;left:400px;width:120px;height:32px";
      document.body.append(button);
    }
  });
  await page.keyboard.down(MOD);
  await expect(badges(page)).toHaveCount(3);
  for (const id of ["merge", "home", "nonsense"]) await expect(page.locator(`[data-shortcut-hint="${id}"]`)).toHaveCount(0);
  await page.keyboard.up(MOD);
});

test("another key during the hold, like Mod+C, never shows badges", async ({ page }) => {
  await openHome(page);
  await page.keyboard.down(MOD);
  await page.keyboard.press("KeyC");
  await page.waitForTimeout(500);
  await expect(badges(page)).toHaveCount(0);
  await page.keyboard.up(MOD);
});

test("another key after the badges show hides them", async ({ page }) => {
  await openHome(page);
  await page.keyboard.down(MOD);
  await expect(badges(page)).toHaveCount(3);
  await page.keyboard.press("KeyC");
  await expect(badges(page)).toHaveCount(0);
  await page.keyboard.up(MOD);
});

for (const [name, fire] of [
  ["window blur", () => window.dispatchEvent(new Event("blur"))],
  ["visibilitychange", () => document.dispatchEvent(new Event("visibilitychange"))],
] as const) {
  test(`${name} hides the badges`, async ({ page }) => {
    await openHome(page);
    await page.keyboard.down(MOD);
    await expect(badges(page)).toHaveCount(3);
    await page.evaluate(fire);
    await expect(badges(page)).toHaveCount(0);
    await page.keyboard.up(MOD);
  });
}

test("badges fade with opacity only", async ({ page }) => {
  await openHome(page);
  await page.keyboard.down(MOD);
  const badge = page.locator('[data-shortcut-hint="new"]');
  await expect(badge).toBeVisible();
  expect(await badge.evaluate((node) => getComputedStyle(node).transitionProperty)).toBe("opacity");
  expect(await badge.evaluate((node) => getComputedStyle(node).transitionDuration)).not.toBe("0s");
  await page.keyboard.up(MOD);
});

test("badges do not animate under reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openHome(page);
  await page.keyboard.down(MOD);
  const badge = page.locator('[data-shortcut-hint="new"]');
  await expect(badge).toBeVisible();
  expect(await badge.evaluate((node) => getComputedStyle(node).transitionDuration)).toBe("0s");
  await page.keyboard.up(MOD);
});
