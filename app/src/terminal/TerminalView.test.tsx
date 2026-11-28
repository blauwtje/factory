import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { emit } from "@tauri-apps/api/event";

type FakeTerminal = {
  options: { cursorBlink: boolean; screenReaderMode?: boolean; minimumContrastRatio?: number };
  textarea: HTMLTextAreaElement;
  keyHandler: ((event: KeyboardEvent) => boolean) | undefined;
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
    textarea = document.createElement("textarea");
    keyHandler: ((event: KeyboardEvent) => boolean) | undefined;
    constructor(public options: { cursorBlink: boolean }) {
      terminals.push(this);
    }
    loadAddon() {}
    attachCustomKeyEventHandler(handler: (event: KeyboardEvent) => boolean) {
      this.keyHandler = handler;
    }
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
let replay: Promise<{ replay: string; end: number }> | undefined;
let writeError: string | undefined;
let resizeError: string | undefined;
let resizeObserved: (() => void) | undefined;

beforeEach(() => {
  terminals.length = 0;
  opens = 0;
  openError = undefined;
  replay = undefined;
  writeError = undefined;
  resizeError = undefined;
  resizeObserved = undefined;
  mockIPC(
    (cmd) => {
      if (cmd === "terminal_open") {
        opens += 1;
        if (openError) throw openError;
        return replay ?? { replay: "", end: 0 };
      }
      if (cmd === "terminal_write" && writeError) throw writeError;
      if (cmd === "terminal_resize" && resizeError) throw resizeError;
    },
    { shouldMockEvents: true },
  );
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: () => void) {
        resizeObserved = callback;
      }
      observe() {}
      disconnect() {}
    },
  );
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
  let arrive!: (value: { replay: string; end: number }) => void;
  replay = new Promise((resolve) => (arrive = resolve));
  const view = render(<TerminalView agentId="a1" />);
  await act(async () => {});
  view.unmount();
  await act(async () => arrive({ replay: "old output", end: 10 }));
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

test("a failed resize shows its error in the pane", async () => {
  resizeError = "no terminal for agent";
  render(<TerminalView agentId="a1" />);
  await act(async () => {});
  await act(async () => resizeObserved?.());
  expect(screen.getByRole("status").textContent).toContain("no terminal for agent");
});

test("Ctrl+Backquote is kept from the terminal and every other Ctrl key reaches it off Mac", async () => {
  render(<TerminalView agentId="a1" />);
  await act(async () => {});
  const key = (code: string) => terminals[0].keyHandler!({ ctrlKey: true, metaKey: false, shiftKey: false, altKey: false, code } as KeyboardEvent);
  expect(key("Backquote")).toBe(false);
  for (const code of ["KeyK", "KeyN", "KeyB", "Comma", "Enter", "KeyC"]) expect(key(code)).toBe(true);
});

test("Tab and Escape reach the terminal", async () => {
  render(<TerminalView agentId="a1" />);
  await act(async () => {});
  const plain = (code: string) => terminals[0].keyHandler!({ ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, code } as KeyboardEvent);
  expect(plain("Tab")).toBe(true);
  expect(plain("Escape")).toBe(true);
});

test("the terminal is readable to a screen reader and keeps ANSI colours at contrast 4.5", async () => {
  render(<TerminalView agentId="a1" />);
  await act(async () => {});
  expect(terminals[0].options.screenReaderMode).toBe(true);
  expect(terminals[0].options.minimumContrastRatio).toBe(4.5);
});

test("the terminal names the shortcut that leaves it", async () => {
  render(<TerminalView agentId="a1" />);
  await act(async () => {});
  expect(terminals[0].textarea.getAttribute("aria-description")).toContain("Ctrl+`");
});

test("output that the replay already holds is not written twice and live output follows the replay", async () => {
  let arrive!: (value: { replay: string; end: number }) => void;
  replay = new Promise((resolve) => (arrive = resolve));
  render(<TerminalView agentId="a1" />);
  await act(async () => {});
  await act(async () => {
    await emit("terminal-data", { agent_id: "a1", data: "BC", end: 3 });
  });
  expect(terminals[0].written).toEqual([]);
  await act(async () => arrive({ replay: "ABC", end: 3 }));
  await act(async () => {
    await emit("terminal-data", { agent_id: "a1", data: "D", end: 4 });
  });
  expect(terminals[0].written).toEqual(["ABC", "D"]);
});
