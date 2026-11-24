import { expect, test } from "vitest";
import { nextStep } from "@/shell/nextStep";
import type { JobStatus, SessionSummary } from "@/shell/types";

const project = { path: "~/code/app", name: "app", sessions: [] };
const entry = (id: string, status: JobStatus, extra: Partial<SessionSummary> = {}) => ({ project, session: { id, title: id, status, ...extra } });

test("nothing needs you gives no next step", () => {
  expect(nextStep([entry("a", "building"), entry("b", "waiting"), entry("c", "merged")])).toBeNull();
});

test("a question beats an approval, a failure and a finished session", () => {
  const found = nextStep([entry("done", "done"), entry("failed", "failed"), entry("plan", "awaiting_approval"), entry("ask", "waiting", { needsReply: true })]);
  expect(found?.session.id).toBe("ask");
  expect(found?.action).toBe("Answer the request");
});

test("approval beats failed, and failed beats done", () => {
  expect(nextStep([entry("done", "done"), entry("failed", "failed"), entry("plan", "awaiting_approval")])?.action).toBe("Approve the plan");
  expect(nextStep([entry("done", "done"), entry("failed", "failed")])?.action).toBe("Look at what failed");
  expect(nextStep([entry("done", "done")])?.action).toBe("Merge the changes");
});

test("within a kind the session untouched the longest comes first", () => {
  const found = nextStep([entry("new", "failed", { lastActiveAt: 30 }), entry("old", "failed", { lastActiveAt: 10 }), entry("mid", "failed", { lastActiveAt: 20 })]);
  expect(found?.session.id).toBe("old");
});

test("archived sessions are skipped", () => {
  expect(nextStep([entry("gone", "awaiting_approval", { archived: true }), entry("kept", "done")])?.session.id).toBe("kept");
});

test("a plan awaiting approval that also needs a reply is the plan to approve", () => {
  const found = nextStep([entry("plan", "awaiting_approval", { needsReply: true })]);
  expect(found?.action).toBe("Approve the plan");
});
