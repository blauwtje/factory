import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { emit } from "@tauri-apps/api/event";

type FakeTerminal = {
  options: { cursorBlink: boolean };
  written: string[];
  focused: number;
  typed: ((data: string) => void) | undefined;
};

const terminals = vi.hoisted((): FakeTerminal[] => []);

vi.mock("@xterm/xterm", () => ({
  Terminal: class {
    cols = 80;
    rows = 24;
    written: string[] = [];
    focused = 0;
    disposed = false;
    typed: ((data: string) => void) | undefined;
    constructor(public options: { cursorBlink: boolean }) {
      terminals.push(this);
    }
    loadAddon() {}
    attachCustomKeyEventHandler() {}
    open() {}
    focus() {
      this.focused += 1;
    }
    write(data: string) {
      if (this.disposed) throw new Error("write after dispose");
      this.written.push(data);
    }
    onData(handler: (data: string) => void) {
      this.typed = handler;
      return { dispose() {} };
    }
    dispose() {
      this.disposed = true;
    }
  },
}));
vi.mock("@xterm/addon-fit", () => ({ FitAddon: class { fit() {} } }));
vi.mock("@xterm/xterm/css/xterm.css", () => ({}));

import { TerminalView } from "./TerminalView";

let opens: number;
let openError: string | undefined;
let replay: Promise<{ replay: string }> | undefined;
let writeError: string | undefined;

beforeEach(() => {
  terminals.length = 0;
  opens = 0;
  openError = undefined;
  replay = undefined;
  writeError = undefined;
  mockIPC(
    (cmd) => {
      if (cmd === "terminal_open") {
        opens += 1;
        if (openError) throw openError;
        return replay ?? { replay: "" };
      }
      if (cmd === "terminal_write" && writeError) throw writeError;
    },
    { shouldMockEvents: true },
  );
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
});

afterEach(async () => {
  cleanup();
  await act(async () => {});
  clearMocks();
  vi.unstubAllGlobals();
});

test("an exited terminal shows a line with a Restart button that opens it again", async () => {
  render(<TerminalView agentId="a1" />);
  await act(async () => {});
  expect(opens).toBe(1);

  await act(async () => {
    await emit("terminal-exit", { agent_id: "a1", code: 3 });
  });
  expect(screen.getByRole("status").textContent).toContain("exited");

  fireEvent.click(screen.getByRole("button", { name: "Restart" }));
  await act(async () => {});
  expect(opens).toBe(2);
  expect(screen.queryByRole("status")).toBeNull();
});

test("a failed open shows its error in the pane", async () => {
  openError = "worktree is gone";
  render(<TerminalView agentId="a1" />);
  await act(async () => {});
  expect(screen.getByRole("status").textContent).toContain("worktree is gone");
});

test("a failed write shows its error in the pane", async () => {
  writeError = "no terminal for agent";
  render(<TerminalView agentId="a1" />);
  await act(async () => {});
  await act(async () => terminals[0].typed?.("x"));
  expect(screen.getByRole("status").textContent).toContain("no terminal for agent");
});

test("a replay that arrives after the view closed is not written", async () => {
  let arrive!: (value: { replay: string }) => void;
  replay = new Promise((resolve) => (arrive = resolve));
  const view = render(<TerminalView agentId="a1" />);
  await act(async () => {});
  view.unmount();
  await act(async () => arrive({ replay: "old output" }));
  expect(terminals[0].written).toEqual([]);
});

test("the terminal takes focus when the view opens", async () => {
  render(<TerminalView agentId="a1" />);
  await act(async () => {});
  expect(terminals[0].focused).toBeGreaterThan(0);
});

test("the cursor does not blink under reduced motion", async () => {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: true, media: query, addEventListener() {}, removeEventListener() {} }));
  render(<TerminalView agentId="a1" />);
  await act(async () => {});
  expect(terminals[0].options.cursorBlink).toBe(false);
});

test("the view adds no fade of its own on top of the shared view transition", async () => {
  const view = render(<TerminalView agentId="a1" />);
  await act(async () => {});
  expect(view.container.innerHTML).not.toContain("terminal-in");
});
