import { useEffect, useRef, useState } from "react";
import { AlertDialog } from "@base-ui/react/alert-dialog";
import { Button } from "@/components/ui/button";
import { dialogPopup } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { JobView } from "@/shell/types";
import { modalOpen, useSessionActions } from "@/shell/shortcuts";

const VIEWS: { value: JobView; label: string }[] = [
  { value: "chat", label: "Chat" },
  { value: "terminal", label: "Terminal" },
];

type Confirm = { target: JobView; question: string; action: string };

const END_TERMINAL: Confirm = { target: "chat", question: "End the terminal and continue in chat?", action: "End terminal" };
const STOP_AGENT: Confirm = { target: "terminal", question: "The agent is working. Stop it and continue in the terminal?", action: "Stop and switch" };

type Props = { view: JobView; onSwitch: (view: JobView, force: boolean) => Promise<void> };

export function ViewSwitch({ view, onSwitch }: Props) {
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
      void request(view === "chat" ? "terminal" : "chat");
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
      <Select
        items={VIEWS}
        value={view}
        onValueChange={(next) => {
          if (next) void request(next);
        }}
      >
        <SelectTrigger aria-label="Session view" size="sm" className="mr-1 min-w-28">
          <SelectValue />
        </SelectTrigger>
        <SelectContent align="end">
          {VIEWS.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <AlertDialog.Root open={confirm !== undefined} onOpenChange={(open) => !open && setConfirm(undefined)}>
        <AlertDialog.Portal>
          <AlertDialog.Backdrop className="ui-backdrop fixed inset-0 bg-ink/15 dark:bg-black/50" />
          <AlertDialog.Popup className={cn(dialogPopup, "flex flex-col gap-2")}>
            <AlertDialog.Title className="text-title font-medium text-ink">Switch view</AlertDialog.Title>
            <AlertDialog.Description className="text-body text-muted text-pretty">{confirm?.question}</AlertDialog.Description>
            <div className="mt-4 flex justify-end gap-2">
              <AlertDialog.Close render={<Button variant="ghost" />}>Cancel</AlertDialog.Close>
              <Button variant="destructive" onClick={accept}>
                {confirm?.action}
              </Button>
            </div>
          </AlertDialog.Popup>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </>
  );
}
