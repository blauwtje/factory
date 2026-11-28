import { expect, test } from "@playwright/test";

const api = `/@fs${process.cwd()}/node_modules/@tauri-apps/api`;

type Frame = { layout: string; animations: number };

test("collapsing and expanding the sidebar never paints the main pane at its final place without a transform", async ({ page }) => {
  await page.exposeFunction("ipc", (cmd: string) => {
    if (cmd === "list_projects") return [{ path: "~/code/app", name: "app", last_used: 1 }];
    if (cmd === "list_jobs") return [];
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
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    const main = document.querySelector("#main") as HTMLElement;
    const sidebar = document.querySelector("#sidebar") as HTMLElement;
    const frames: Frame[] = [];
    (window as unknown as { frames: Frame[] }).frames = frames;
    const tick = () => {
      frames.push({ layout: sidebar.getAttribute("style") ?? "", animations: main.getAnimations().length });
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  for (const name of ["Hide sidebar", "Show sidebar"]) {
    const before = await page.evaluate(() => {
      const frames = (window as unknown as { frames: Frame[] }).frames;
      const last = frames.at(-1)!;
      frames.length = 0;
      return last.layout;
    });
    await page.getByRole("button", { name }).click();
    await page.waitForTimeout(400);
    const frames = await page.evaluate(() => (window as unknown as { frames: Frame[] }).frames);
    const moved = frames.findIndex((frame) => frame.layout !== before);
    expect(moved, `${name} changes the layout`).toBeGreaterThanOrEqual(0);
    expect(frames[moved].animations, `${name} animates in the frame the layout changes`).toBeGreaterThan(0);
  }
});
