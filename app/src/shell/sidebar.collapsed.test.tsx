import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { useEffect, type ReactNode, type Ref } from "react";
import { Shell } from "./Shell";

vi.mock("react-resizable-panels", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react-resizable-panels")>()),
  Panel: ({ id, children, elementRef, onResize }: { id: string; children: ReactNode; elementRef?: Ref<HTMLDivElement>; onResize?: (size: { inPixels: number }) => void }) => {
    useEffect(() => onResize?.({ inPixels: id === "sidebar" ? 0 : 800 }), [id, onResize]);
    return <div ref={elementRef}>{children}</div>;
  },
}));

beforeEach(() => {
  mockIPC((cmd) => (["list_roles", "list_projects", "list_jobs", "list_agents"].includes(cmd) ? [] : undefined), { shouldMockEvents: true });
});

afterEach(async () => {
  cleanup();
  await act(async () => {});
  clearMocks();
});

test("the collapsed sidebar is inert", async () => {
  render(<Shell projects={[]} />);
  await screen.findByRole("button", { name: "Show sidebar" });
  expect(screen.getByRole("complementary", { hidden: true }).hasAttribute("inert")).toBe(true);
});
