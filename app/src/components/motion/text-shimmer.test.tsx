import { afterEach, expect, test, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { TextShimmer } from "./text-shimmer";

type Callback = (entries: { isIntersecting: boolean }[]) => void;

const observers = vi.hoisted(() => [] as { callback: Callback; disconnect: () => void }[]);

vi.stubGlobal(
  "IntersectionObserver",
  class {
    disconnect = vi.fn();
    constructor(callback: Callback) {
      observers.push({ callback, disconnect: this.disconnect });
    }
    observe() {}
    unobserve() {}
  },
);

afterEach(() => {
  cleanup();
  observers.length = 0;
});

test("the shimmer animation pauses while the text is offscreen and resumes when visible", () => {
  render(<TextShimmer>Thinking</TextShimmer>);
  const el = screen.getByText("Thinking");
  act(() => observers[0].callback([{ isIntersecting: false }]));
  expect(el.style.animationPlayState).toBe("paused");
  act(() => observers[0].callback([{ isIntersecting: true }]));
  expect(el.style.animationPlayState).toBe("running");
});

test("the shimmer stops observing when it unmounts", () => {
  const { unmount } = render(<TextShimmer>Thinking</TextShimmer>);
  unmount();
  expect(observers[0].disconnect).toHaveBeenCalled();
});
