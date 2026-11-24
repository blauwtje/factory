import { afterEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MergedMoment, mergedLines } from "./MergedMoment";

afterEach(cleanup);

function renderMoment(props: Partial<Parameters<typeof MergedMoment>[0]> = {}) {
  const onNew = vi.fn();
  const onHome = vi.fn();
  render(<MergedMoment id="j1" title="Add search" commit="abc1234" onNew={onNew} onHome={onHome} {...props} />);
  return { onNew, onHome };
}

test("shows a calm line, the session title and the merge commit", () => {
  renderMoment({ id: "" });
  expect(screen.getByText("Merged. Nice one.")).not.toBeNull();
  expect(screen.getByText("Add search")).not.toBeNull();
  expect(screen.getByText("abc1234")).not.toBeNull();
});

test("the two actions call onNew and onHome", () => {
  const { onNew, onHome } = renderMoment();
  fireEvent.click(screen.getByRole("button", { name: "Start the next one" }));
  fireEvent.click(screen.getByRole("button", { name: "Back to Home" }));
  expect(onNew).toHaveBeenCalledTimes(1);
  expect(onHome).toHaveBeenCalledTimes(1);
});

test("the line is stable per session and has no exclamation mark or gamified word", () => {
  expect(mergedLines.length).toBeLessThanOrEqual(5);
  for (const line of mergedLines) expect(line).not.toMatch(/!|streak|point|level|badge/i);
  const first = renderMoment({ id: "session-7" });
  const text = document.querySelector("h2")!.textContent;
  cleanup();
  renderMoment({ id: "session-7" });
  expect(document.querySelector("h2")!.textContent).toBe(text);
  expect(first).toBeDefined();
});

test("without a commit it shows no commit line", () => {
  renderMoment({ commit: undefined });
  expect(screen.queryByText("abc1234")).toBeNull();
});
