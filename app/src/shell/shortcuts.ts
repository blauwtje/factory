import { useEffect } from "react";
import { toast } from "sonner";
import { archiveJob, endSession, pinJob, resumeCommand } from "@/ipc";
import { isMac } from "@/lib/platform";
import type { SessionSummary } from "./types";

export type ActionId =
  | "new"
  | "home"
  | "search"
  | "settings"
  | "customize"
  | "statistics"
  | "sidebar"
  | "theme-light"
  | "theme-dark"
  | "theme-system"
  | "switch-chat"
  | "switch-terminal"
  | "approve"
  | "merge"
  | "stop"
  | "diff"
  | "rename"
  | "pin"
  | "archive"
  | "resume"
  | "close-session";

type Keys = { modifier: "mod" | "ctrl"; code: string; glyph: string };

type Action = { id: ActionId; label: string; session?: true; keys?: Keys; handledElsewhere?: true };

const mod = (code: string, glyph: string): Keys => ({ modifier: "mod", code, glyph });

export const ACTIONS: Action[] = [
  { id: "new", label: "New session", keys: mod("KeyN", "N") },
  { id: "home", label: "Go home" },
  { id: "search", label: "Search sessions", keys: mod("KeyK", "K"), handledElsewhere: true },
  { id: "settings", label: "Settings", keys: mod("Comma", ",") },
  { id: "customize", label: "Customize" },
  { id: "statistics", label: "Statistics" },
  { id: "sidebar", label: "Toggle sidebar", keys: mod("KeyB", "B") },
  { id: "theme-light", label: "Theme light" },
  { id: "theme-dark", label: "Theme dark" },
  { id: "theme-system", label: "Theme system" },
  { id: "switch-chat", label: "Switch to Chat", session: true, keys: { modifier: "ctrl", code: "Backquote", glyph: "`" }, handledElsewhere: true },
  { id: "switch-terminal", label: "Switch to Terminal", session: true, keys: { modifier: "ctrl", code: "Backquote", glyph: "`" }, handledElsewhere: true },
  { id: "approve", label: "Approve plan", session: true, keys: mod("Enter", "↵"), handledElsewhere: true },
  { id: "merge", label: "Merge", session: true },
  { id: "stop", label: "Stop agent", session: true },
  { id: "diff", label: "Show diff", session: true },
  { id: "rename", label: "Rename", session: true },
  { id: "pin", label: "Pin", session: true },
  { id: "archive", label: "Archive", session: true },
  { id: "resume", label: "Copy resume command", session: true },
  { id: "close-session", label: "Close session", session: true, keys: mod("KeyW", "W") },
];

const APPLIES: Partial<Record<ActionId, (session: SessionSummary) => boolean>> = {
  "switch-chat": (session) => session.solo === true && session.view === "terminal",
  "switch-terminal": (session) => session.solo === true && session.view !== "terminal",
  approve: (session) => session.planReady === true,
  merge: (session) => session.status === "done",
  stop: (session) => session.status === "building" || session.status === "planning",
};

const LABELS: Partial<Record<ActionId, (session: SessionSummary) => string>> = {
  pin: (session) => (session.pinned ? "Unpin" : "Pin"),
  archive: (session) => (session.archived ? "Unarchive" : "Archive"),
};

export function actionsFor(session?: SessionSummary): Action[] {
  return ACTIONS.filter((action) => !action.session || (session && (APPLIES[action.id]?.(session) ?? true))).map((action) =>
    session && LABELS[action.id] ? { ...action, label: LABELS[action.id]!(session) } : action,
  );
}

export const hintOf = ({ modifier, glyph }: Keys) => [modifier === "mod" && isMac ? "⌘" : "Ctrl", glyph];

const pressed = (event: KeyboardEvent, { modifier, code }: Keys) =>
  event.code === code && !event.shiftKey && !event.altKey && (modifier === "mod" && isMac ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey);

export const isAppShortcut = (event: KeyboardEvent) => ACTIONS.some(({ keys }) => keys && (isMac || keys.modifier === "ctrl") && pressed(event, keys));

const MODALS = '[role="dialog"], [role="alertdialog"]';

export const modalOpen = () => document.querySelector(MODALS) !== null;

export function useShortcuts(run: (id: ActionId) => void) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (modalOpen()) return;
      const action = ACTIONS.find(({ keys, handledElsewhere }) => keys && !handledElsewhere && pressed(event, keys));
      if (!action) return;
      event.preventDefault();
      run(action.id);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });
}

const SESSION_ACTION = "factory:session-action";

export const runSessionAction = (id: ActionId) => window.dispatchEvent(new CustomEvent(SESSION_ACTION, { detail: id }));

export function useSessionActions(handlers: Partial<Record<ActionId, () => void>>) {
  useEffect(() => {
    const onAction = (event: Event) => handlers[(event as CustomEvent<ActionId>).detail]?.();
    window.addEventListener(SESSION_ACTION, onAction);
    return () => window.removeEventListener(SESSION_ACTION, onAction);
  });
}

const RESUME_RUNNING_WARNING = "Copied. This session still runs in Factory; resuming it in a terminal as well runs two agents in one worktree.";

async function attempt(task: Promise<unknown>, failure: string) {
  try {
    await task;
    return true;
  } catch (reason) {
    toast.error(failure, { description: String(reason) });
    return false;
  }
}

export async function pinSession(session: SessionSummary, onChanged: () => void) {
  if (await attempt(pinJob(session.id, !session.pinned), "Could not pin the session")) onChanged();
}

export async function archiveSession(session: SessionSummary, onChanged: () => void) {
  const archived = !session.archived;
  if (await attempt(archiveJob(session.id, archived), `Could not ${archived ? "archive" : "unarchive"} the session`)) onChanged();
}

export async function closeSession(session: SessionSummary, onChanged: () => void) {
  if (await attempt(endSession(session.id), "Could not close the session")) onChanged();
}

export async function copyResume(session: SessionSummary) {
  try {
    const { command, running } = await resumeCommand(session.id);
    await navigator.clipboard.writeText(command);
    if (running) toast.warning(RESUME_RUNNING_WARNING, { description: command });
    else toast.success("Copied resume command", { description: command });
  } catch (reason) {
    toast.error("Could not copy the resume command", { description: String(reason) });
  }
}
