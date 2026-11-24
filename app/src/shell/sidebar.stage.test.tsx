import { afterEach, expect, test } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { stageOf } from "./stage";
import { StageTrack } from "./StageTrack";
import type { JobStatus } from "./types";

afterEach(cleanup);

test.each<[JobStatus, number, string]>([
  ["planning", 0, "Plan"],
  ["awaiting_approval", 0, "Plan"],
  ["building", 1, "Build"],
  ["waiting", 1, "Build"],
  ["done", 2, "Review"],
  ["merged", 3, "Merged"],
  ["failed", 1, "Build"],
])("%s maps to stage index %i %s", (status, index, label) => {
  expect(stageOf(status)).toEqual({ index, label });
});

test("the track names its stage and fills the passed segments", () => {
  render(<StageTrack status="building" />);
  const track = screen.getByRole("img", { name: "Stage 2 of 4: Build" });
  expect(track.children).toHaveLength(4);
  expect([...track.children].map((segment) => segment.classList.contains("bg-accent"))).toEqual([true, true, false, false]);
});

test("a failed session paints its current segment in the failed tone, not the progress accent", () => {
  render(<StageTrack status="failed" />);
  const segments = [...screen.getByRole("img", { name: "Stage 2 of 4: Build" }).children];
  expect(segments.map((segment) => segment.classList.contains("bg-failed"))).toEqual([false, true, false, false]);
  expect(segments[1].classList.contains("bg-accent")).toBe(false);
});
