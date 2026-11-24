import { afterEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { PermissionCard } from "./PermissionCard";

afterEach(cleanup);

const item = { kind: "permission" as const, request_id: "r1", tool_name: "Edit", input: { file_path: "/tmp/app/main.ts" } };

test("a new permission card takes focus so Enter allows at once", () => {
  const onAnswer = vi.fn();
  render(<PermissionCard item={item} onAnswer={onAnswer} />);
  expect(document.activeElement).toBe(screen.getByLabelText("Permission Edit"));
  fireEvent.keyDown(document.activeElement as Element, { key: "Enter" });
  expect(onAnswer).toHaveBeenCalledWith("AllowOnce", "Allowed once");
});

test("a card does not take focus from a field the user has typed in", () => {
  const field = document.createElement("textarea");
  document.body.append(field);
  field.value = "half a message";
  field.focus();
  render(<PermissionCard item={item} onAnswer={() => {}} />);
  expect(document.activeElement).toBe(field);
  field.remove();
});

test("a card takes focus from an empty field", () => {
  const field = document.createElement("textarea");
  document.body.append(field);
  field.focus();
  render(<PermissionCard item={item} onAnswer={() => {}} />);
  expect(document.activeElement).toBe(screen.getByLabelText("Permission Edit"));
  field.remove();
});
