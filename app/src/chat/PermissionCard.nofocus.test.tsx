import { afterEach, expect, test } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { PermissionCard } from "./PermissionCard";

afterEach(cleanup);

const item = { kind: "permission" as const, request_id: "r1", tool_name: "Bash", input: { command: "ls" } };

test("a new card takes focus from neither the page nor a focused textarea", () => {
  render(<PermissionCard item={item} onAnswer={() => {}} />);
  expect(document.activeElement).toBe(document.body);
  cleanup();
  const field = document.createElement("textarea");
  document.body.append(field);
  field.focus();
  render(<PermissionCard item={item} onAnswer={() => {}} />);
  expect(document.activeElement).toBe(field);
  field.remove();
});
