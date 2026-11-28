import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverDescription, PopoverTitle } from "@/components/ui/popover";
import type { JobView } from "@/shell/types";
import { Segmented } from "@/shell/Segmented";
import { modalOpen, useSessionActions } from "@/shell/shortcuts";

const SEGMENTS = [
  { value: "chat", label: "Chat", title: "Chat (Ctrl+`)" },
  { value: "terminal", label: "Terminal", title: "Terminal (Ctrl+`)" },
] as const;

type Confirm = { target: JobView; question: string; action: string };

const END_TERMINAL: Confirm = { target: "chat", question: "End the terminal and continue in chat?", action: "End terminal" };
const STOP_AGENT: Confirm = { target: "terminal", question: "The agent is working. Stop it and continue in the terminal?", action: "Stop and switch" };

type Props = { view: JobView; onSwitch: (view: JobView, force: boolean) => Promise<void> };

export function ViewSwitch({ view, onSwitch }: Props) {
  const anchor = useRef<HTMLSpanElement>(null);
  const [confirm, setConfirm] = useState<Confirm>();
  const focusComposer = useRef(false);

  useEffect(() => {
    if (view !== "chat" || !focusComposer.current) return;
    focusComposer.current = false;
    document.querySelector<HTMLElement>('textarea[aria-label="Message"]')?.focus();
  }, [view]);

  const request = async (target: JobView) => {
    if (target === view) return;
    if (view === "terminal") return setConfirm(END_TERMINAL);
    try {
      await onSwitch(target, false);
    } catch (error) {
      if (!String(error).includes("agent is busy")) throw error;
      setConfirm(STOP_AGENT);
    }
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!event.ctrlKey || event.code !== "Backquote" || modalOpen()) return;
      event.preventDefault();
      request(view === "chat" ? "terminal" : "chat");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useSessionActions({ "switch-chat": () => void request("chat"), "switch-terminal": () => void request("terminal") });

  const accept = async () => {
    if (!confirm) return;
    setConfirm(undefined);
    focusComposer.current = confirm.target === "chat";
    await onSwitch(confirm.target, true);
  };

  return (
    <>
      <span ref={anchor} className="mr-1 inline-flex">
        <Segmented label="Session view" segments={[...SEGMENTS]} value={view} onChange={request} />
      </span>
      <Popover open={confirm !== undefined} onOpenChange={(open) => !open && setConfirm(undefined)}>
        <PopoverContent anchor={anchor} align="end">
          <PopoverTitle className="sr-only">Switch view</PopoverTitle>
          <PopoverDescription>{confirm?.question}</PopoverDescription>
          <div className="flex justify-end gap-2">
            <Button size="sm" onClick={() => setConfirm(undefined)}>
              Cancel
            </Button>
            <Button size="sm" variant="outline" onClick={accept}>
              {confirm?.action}
            </Button>
          </div>
        </PopoverContent>
      </Popover>
    </>
  );
}
