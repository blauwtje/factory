import { afterEach, expect, test } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { Button } from "./button";

afterEach(cleanup);

test("a button without a variant is ghost and has no accent fill", () => {
  render(<Button>Plain</Button>);
  const button = screen.getByRole("button", { name: "Plain" });
  expect(button.dataset.variant).toBe("ghost");
  expect(button.className).not.toContain("bg-accent");
});

test("the primary variant has the accent fill", () => {
  render(<Button variant="primary">Next</Button>);
  const button = screen.getByRole("button", { name: "Next" });
  expect(button.dataset.variant).toBe("primary");
  expect(button.className).toContain("bg-accent");
});
