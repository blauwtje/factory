import { expect, test } from "vitest";
import { factorySteps } from "./phases";

const states = (...args: Parameters<typeof factorySteps>) => factorySteps(...args).map(({ step, state }) => `${step}:${state}`);

test("planning and awaiting approval make Plan the current step", () => {
  expect(states("planning")).toEqual(["Plan:current", "Build:todo", "Review:todo", "Merge:todo"]);
  expect(states("awaiting_approval")).toEqual(["Plan:current", "Build:todo", "Review:todo", "Merge:todo"]);
});

test("building makes Build current after a finished Plan", () => {
  expect(states("building")).toEqual(["Plan:done", "Build:current", "Review:todo", "Merge:todo"]);
});

test("done makes Review current", () => {
  expect(states("done")).toEqual(["Plan:done", "Build:done", "Review:current", "Merge:todo"]);
});

test("merged finishes every step", () => {
  expect(states("merged")).toEqual(["Plan:done", "Build:done", "Review:done", "Merge:done"]);
});

test("failed marks the step it failed in", () => {
  expect(states("failed")).toEqual(["Plan:failed", "Build:todo", "Review:todo", "Merge:todo"]);
  expect(states("failed", "Build")).toEqual(["Plan:done", "Build:failed", "Review:todo", "Merge:todo"]);
});
