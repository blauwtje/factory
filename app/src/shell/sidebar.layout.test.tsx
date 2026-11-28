import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createElement } from "react";
import { act, cleanup, render } from "@testing-library/react";
import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { Sidebar } from "./Sidebar";
import type { ProjectSummary } from "./types";

const layouts = vi.hoisted(() => [] as unknown[]);

vi.mock("motion/react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("motion/react")>();
  const div = actual.motion.div;
  const spy = (props: Record<string, unknown>) => {
    if (props["data-motion"] === "session-row") layouts.push(props.layout);
    return createElement(div as never, props);
  };
  return { ...actual, motion: new Proxy(actual.motion, { get: (target, key) => (key === "div" ? spy : Reflect.get(target, key)) }) };
});

beforeEach(() => {
  layouts.length = 0;
  mockIPC(() => undefined, { shouldMockEvents: true });
});

afterEach(async () => {
  cleanup();
  localStorage.clear();
  await act(async () => {});
  clearMocks();
});

const NOW = Date.now() / 1000;

function projectsOf(count: number): ProjectSummary[] {
  const sessions = Array.from({ length: count }, (_, index) => ({ id: `s${index}`, title: `Session ${index}`, status: "waiting" as const, createdAt: NOW - index, lastActiveAt: NOW - index }));
  return [{ path: "~/code/app", name: "app", sessions }];
}

function renderSidebar(count: number) {
  const noop = () => {};
  render(<Sidebar projects={projectsOf(count)} page="home" selectedId={null} onSelect={noop} onHome={noop} onUsage={noop} onNewSession={noop} onSearch={noop} onCustomize={noop} onSettings={noop} onChanged={noop} />);
}

test("a short list animates row moves", () => {
  renderSidebar(5);
  expect(layouts.length).toBeGreaterThan(0);
  expect(new Set(layouts)).toEqual(new Set(["position"]));
});

test("a list of 80 rows skips layout tracking", () => {
  renderSidebar(80);
  expect(layouts.length).toBeGreaterThan(0);
  expect(new Set(layouts)).toEqual(new Set([false]));
});
