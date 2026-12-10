import { expect, test, type Page } from "@playwright/test";

type Agent = { id: string; name: string; role: string; kind?: string; model: string; effort: string; why: string; status: string };
type Job = { id: string; title: string; status: string; project_path: string; project_name: string; mode?: string; workspace?: string; branch?: string };
type Call = { cmd: string; args: Record<string, unknown> };

const api = `/@fs${process.cwd()}/node_modules/@tauri-apps/api`;

const SOLO: Agent[] = [
  { id: "solo-1", name: "solo", role: "solo-agent", kind: "lead", model: "claude-opus-5-5", effort: "high", why: "works alone", status: "running" },
];

const CHANGE = { path: "README.md", old_path: null, status: "Added", binary: false, before: "", after: "# App\n" };

const TEAM: Agent[] = [
  { id: "orch-1", name: "orchestrator", role: "orchestrator", kind: "lead", model: "claude-opus-5-5", effort: "high", why: "splits the work", status: "running" },
  { id: "design-1", name: "designer", role: "designer", kind: "designer", model: "claude-opus-5-5", effort: "xhigh", why: "the design needs depth", status: "running" },
  { id: "build-1", name: "builder", role: "builder", kind: "builder", model: "claude-sonnet-5-5", effort: "medium", why: "the build is routine", status: "running" },
];

const TRIGGERS: Record<string, string> = {
  orchestrator: "Opus 5.5 · High",
  designer: "Opus 5.5 · Extra high",
  builder: "Sonnet 5.5 · Medium",
};

async function openApp(page: Page, agentsFor: (jobId: string) => Agent[], seed: Job[] = []) {
  const calls: Call[] = [];
  const jobs: Job[] = [...seed];

  await page.exposeFunction("ipc", (cmd: string, args: Record<string, unknown>) => {
    calls.push({ cmd, args });
    if (cmd === "list_jobs") return jobs;
    if (cmd === "list_agents") return agentsFor(String(args.job_id));
    if (cmd === "agent_history") return [];
    if (cmd === "create_job") {
      const { project_path, prompt, mode } = (args as { job: { project_path: string; prompt: string; mode: string } }).job;
      jobs.push({ id: "job-1", title: prompt, status: "building", project_path, project_name: "app", mode, workspace: "worktree", branch: "factory/job-1" });
      return { id: "job-1", initialized: false };
    }
    if (cmd === "list_projects") return [{ path: "~/code/app", name: "app", last_used: 1, interface_mode: null, is_git: true, busy: false }];
    if (cmd === "job_changes") return (args.scope as { kind: string }).kind === "branch" ? [CHANGE] : [];
    if (cmd === "merge_forecast") return "Clean";
    if (cmd === "merge_job") return { Merged: { commit: "abc1234" } };
    if (["list_accounts", "job_commits", "job_overlaps", "search_sessions"].includes(cmd)) return [];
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
  return {
    calls,
    jobs,
    emit: (event: string, payload: unknown) =>
      page.evaluate(([name, data]) => (window as unknown as { emitEvent: (n: string, d: unknown) => Promise<void> }).emitEvent(name as string, data), [event, payload]),
  };
}

async function mergeFromHeader(page: Page) {
  await page.getByRole("button", { name: "Review changes" }).click();
  await page.getByRole("button", { name: "Merge" }).click();
  await page.getByRole("button", { name: "Confirm merge" }).click();
  await expect(page.getByRole("region", { name: "Merged" }).getByText("abc1234")).toBeVisible();
}

async function startSession(page: Page, prompt: string) {
  const composer = page.getByRole("combobox", { name: "What should we build?" });
  await composer.fill(prompt);
  await composer.press("Enter");
  await page.getByRole("button", { name: new RegExp(`^${prompt}`) }).click();
}

test("Solo: from the composer to a merged job", async ({ page }) => {
  const app = await openApp(page, () => SOLO);
  await startSession(page, "Write a README");

  const created = app.calls.find((c) => c.cmd === "create_job")!;
  expect(created.args).toEqual({
    job: { project_path: "~/code/app", prompt: "Write a README", mode: "solo", view: "chat" },
  });
  await expect(page.getByRole("button", { name: /Model/ })).toBeVisible();
  await expect(page.getByRole("tab")).toHaveCount(0);

  await app.emit("agent-event", { agent_id: "solo-1", event: { TextDelta: { text: "Writing the README" } } });
  await expect(page.getByText("Writing the README")).toBeVisible();

  await page.getByRole("combobox", { name: "Message" }).fill("add a license section");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("add a license section")).toBeVisible();
  expect(app.calls.find((c) => c.cmd === "send_message")!.args).toEqual({
    agent_id: "solo-1",
    text: "add a license section",
  });

  app.jobs[0].status = "done";
  await app.emit("agent-event", { agent_id: "solo-1", event: { Result: { session_id: "s1", is_error: false } } });
  await mergeFromHeader(page);
  expect(app.calls.find((c) => c.cmd === "merge_job")!.args).toEqual({ job_id: "job-1", overwrite: false });
});

const line = (page: Page, name: string) => page.getByRole("list", { name: "Agents" }).getByRole("button", { name: new RegExp(`^${name === "orchestrator" ? "Orchestrator" : name}`) });
const back = (page: Page) => page.getByRole("button", { name: "Back to progress" }).click();

test("Factory: each agent line shows why and opens with model and effort, and an agent asks permission", async ({ page }) => {
  const app = await openApp(page, () => TEAM);
  await page.getByRole("group", { name: "Work mode" }).getByRole("button", { name: "Factory" }).click();
  await startSession(page, "Design and build search");

  await expect(page.getByRole("list", { name: "Agents" }).getByRole("button")).toHaveCount(3);
  await expect(page.getByRole("tab")).toHaveCount(0);
  for (const agent of TEAM) {
    await line(page, agent.name).hover();
    await expect(page.getByText(agent.why)).toBeVisible();
    await line(page, agent.name).click();
    await expect(page.getByRole("button", { name: /Model/ })).toHaveText(TRIGGERS[agent.name]);
    await back(page);
  }

  await app.emit("agent-event", {
    agent_id: "orch-1",
    event: { ToolUse: { id: "t1", name: "mcp__factory__spawn_agent", input: { name: "builder" } } },
  });
  await expect(page.getByRole("status")).toHaveText("Orchestrator started builder");

  await line(page, "builder").click();
  await app.emit("agent-event", { agent_id: "build-1", event: { TextDelta: { text: "Building the index" } } });
  await app.emit("agent-event", {
    agent_id: "build-1",
    event: { ControlRequest: { request_id: "r1", tool_name: "Bash", input: { command: "npm test" } } },
  });
  await page.getByRole("button", { name: "Allow once" }).click();
  expect(app.calls.find((c) => c.cmd === "answer_permission")!.args).toEqual({
    agent_id: "build-1",
    request_id: "r1",
    decision: "AllowOnce",
  });

  await back(page);
  await line(page, "designer").click();
  await back(page);
  await line(page, "builder").click();
  await expect(page.getByText("Building the index")).toBeVisible();

  app.jobs[0].status = "done";
  await app.emit("agent-event", { agent_id: "orch-1", event: { Result: { session_id: "s1", is_error: false } } });
  await mergeFromHeader(page);
});

test("A long chat scrolls back to its first message", async ({ page }) => {
  const app = await openApp(page, () => SOLO, [{ id: "job-1", title: "Explain the repo", status: "planning", project_path: "~/code/app", project_name: "app" }]);
  await page.getByRole("button", { name: /^Explain the repo/ }).first().click();
  await expect(page.getByRole("button", { name: /Model/ })).toBeVisible();
  await expect(page.getByRole("tab")).toHaveCount(0);
  const long = Array.from({ length: 80 }, (_, i) => `Line ${i + 1} of the answer.`).join("\n\n");
  await app.emit("agent-event", { agent_id: "solo-1", event: { Assistant: { content: long } } });
  await app.emit("agent-event", { agent_id: "solo-1", event: { Result: { session_id: "s1", is_error: false } } });
  await expect(page.getByText("Line 80 of the answer.")).toBeVisible();

  await page.getByText("Line 80 of the answer.").hover();
  await page.mouse.wheel(0, -20000);
  await expect(page.getByText("Line 1 of the answer.", { exact: true })).toBeInViewport();
});
