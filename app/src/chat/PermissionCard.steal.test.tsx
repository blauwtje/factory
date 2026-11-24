import { afterEach, expect, test } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { PermissionCard } from "./PermissionCard";

afterEach(cleanup);

const item = { kind: "permission" as const, request_id: "r1", tool_name: "Edit", input: { file_path: "/tmp/app/main.ts" } };

test.each(["textarea", "input"] as const)("a card does not take focus from an empty %s", (tag) => {
  const field = document.createElement(tag);
  document.body.append(field);
  field.focus();
  render(<PermissionCard item={item} onAnswer={() => {}} />);
  expect(document.activeElement).toBe(field);
  field.remove();
});
