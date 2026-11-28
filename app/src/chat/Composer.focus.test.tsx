import { afterEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Composer } from "./Composer";

afterEach(cleanup);

test("after Send the message box keeps focus", () => {
  const onSend = vi.fn();
  render(<Composer working={false} onSend={onSend} />);
  const box = screen.getByLabelText("Message");
  fireEvent.change(box, { target: { value: "Add search" } });
  const send = screen.getByRole("button", { name: "Send" });
  send.focus();
  fireEvent.click(send);
  expect(onSend).toHaveBeenCalledWith("Add search");
  expect(document.activeElement).toBe(box);
});
