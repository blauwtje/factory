import { useEffect, useRef } from "react";
import { FitAddon } from "@xterm/addon-fit";
import { Terminal } from "@xterm/xterm";
import "@xterm/xterm/css/xterm.css";
import { onTerminalData, terminalOpen, terminalResize, terminalWrite } from "@/ipc";

function themeFrom(element: HTMLElement) {
  const style = getComputedStyle(element);
  const token = (name: string) => style.getPropertyValue(name).trim();
  return {
    background: token("--frame"),
    foreground: token("--ink"),
    cursor: token("--ink"),
    selectionBackground: token("--accent-soft"),
    red: token("--negative"),
    green: token("--positive"),
    yellow: token("--warning"),
    blue: token("--accent-text"),
  };
}

export function TerminalView({ agentId }: { agentId: string }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = host.current!;
    const terminal = new Terminal({
      fontFamily: getComputedStyle(element).getPropertyValue("--font-mono"),
      fontSize: 12,
      theme: themeFrom(element),
      cursorBlink: true,
    });
    const fit = new FitAddon();
    terminal.loadAddon(fit);
    terminal.attachCustomKeyEventHandler((event) => !(event.ctrlKey && event.code === "Backquote"));
    terminal.open(element);
    fit.fit();

    const stopData = onTerminalData((id, data) => id === agentId && terminal.write(data));
    const typing = terminal.onData((data) => terminalWrite(agentId, data));
    terminalOpen(agentId, terminal.cols, terminal.rows).then(({ replay }) => terminal.write(replay));

    const observer = new ResizeObserver(() => {
      fit.fit();
      terminalResize(agentId, terminal.cols, terminal.rows);
    });
    observer.observe(element);

    return () => {
      observer.disconnect();
      typing.dispose();
      stopData();
      terminal.dispose();
    };
  }, [agentId]);

  return (
    <div className="scheme-dark h-full rounded-lg bg-frame px-3 py-2 motion-safe:animate-[terminal-in_var(--duration-panel)_var(--ease-out)]">
      <div ref={host} className="h-full" />
    </div>
  );
}
