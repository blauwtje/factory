import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { useEffect, type ReactNode, type Ref } from "react";
import { Shell } from "./Shell";

const panel = vi.hoisted(() => ({ collapsed: false, resize: undefined as ((inPixels: number) => void) | undefined }));

vi.mock("react-resizable-panels", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react-resizable-panels")>()),
  usePanelRef: () => ({
    current: {
      isCollapsed: () => panel.collapsed,
      collapse: () => {
        panel.collapsed = true;
        panel.resize?.(0);
      },
      expand: () => {
        panel.collapsed = false;
        panel.resize?.(300);
      },
    },
  }),
  Panel: ({ id, children, elementRef, onResize }: { id: string; children: ReactNode; elementRef?: Ref<HTMLDivElement>; onResize?: (size: { inPixels: number }) => void }) => {
    useEffect(() => {
      if (id === "sidebar") panel.resize = (inPixels) => act(() => onResize?.({ inPixels }));
    }, [id, onResize]);
    return <div ref={elementRef}>{children}</div>;
  },
}));

beforeEach(() => {
  panel.collapsed = false;
  mockIPC((cmd) => (["list_roles", "list_projects", "list_jobs", "list_agents"].includes(cmd) ? [] : undefined), { shouldMockEvents: true });
});

afterEach(async () => {
  cleanup();
  await act(async () => {});
  clearMocks();
});

test("hiding the sidebar from inside it moves focus to Show sidebar", async () => {
  render(<Shell projects={[]} />);
  const hide = await screen.findByRole("button", { name: "Hide sidebar" });
  hide.focus();
  fireEvent.click(hide);
  const show = await screen.findByRole("button", { name: "Show sidebar" });
  expect(document.activeElement).toBe(show);
});
