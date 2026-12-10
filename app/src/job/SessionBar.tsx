import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { AlertDialog } from "@base-ui/react/alert-dialog";
import { motion } from "motion/react";
import { Activity, Archive, ArchiveRestore, CircleCheck, CircleX, Columns2, Ellipsis, GitCompare, GitMerge, Gauge, Hand, Loader2, Pencil, Sparkles, Trash2, X, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { dialogPopup } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Popover, PopoverClose, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { duration, ease } from "@/lib/motion";
import { isMac } from "@/lib/platform";
import { usePref } from "@/lib/prefs";
import { cn } from "@/lib/utils";
import { usePane } from "@/shell/pane";
import { modalOpen } from "@/shell/shortcuts";
import type { Summary, Tone } from "./summary";

export type Action = { kind: "approve" | "review" | "merge"; run: () => Promise<void>; confirm?: boolean; disabled?: boolean };

type Look = { icon: LucideIcon; ink: string; title: string; band?: string };

const TONES: Record<Tone, Look> = {
  approval: { icon: Hand, ink: "text-approval-ink", title: "text-approval-ink", band: "border border-[color-mix(in_oklab,var(--approval)_36%,var(--edge))] bg-approval-soft/40" },
  running: { icon: Sparkles, ink: "text-running", title: "text-ink" },
  done: { icon: CircleCheck, ink: "text-done", title: "text-ink" },
  failed: { icon: CircleX, ink: "text-failed-ink", title: "text-failed-ink", band: "border border-[color-mix(in_oklab,var(--failed)_36%,var(--edge))] bg-failed-soft/40" },
};

function isTyping(target: EventTarget | null) {
  return target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
}

function useShortcut(action: Action | undefined, run: () => void) {
  const { focused } = usePane();
  useEffect(() => {
    if (action?.kind !== "approve" || !focused) return;
    const onKey = (event: KeyboardEvent) => {
      if (!(isMac ? event.metaKey : event.ctrlKey) || event.key !== "Enter" || isTyping(event.target) || modalOpen()) return;
      event.preventDefault();
      run();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [action, run, focused]);
}

function ConfirmMerge({ pending, variant, onConfirm, children }: { pending: boolean; variant: "primary" | "outline"; onConfirm: () => void; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const confirm = () => {
    setOpen(false);
    onConfirm();
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={<Button variant={variant} disabled={pending} className="shrink-0 gap-1.5" />}>{children}</PopoverTrigger>
      <PopoverContent side="bottom" align="end">
        <PopoverTitle>Merge the changes?</PopoverTitle>
        <PopoverDescription>Every agent's finished changes go into your current branch in one merge commit.</PopoverDescription>
        <div className="mt-1 flex justify-end gap-2">
          <PopoverClose render={<Button variant="ghost" size="sm" />}>Cancel</PopoverClose>
          <Button variant="primary" size="sm" autoFocus onClick={confirm}>
            Confirm merge
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function ActionButton({ action }: { action: Action }) {
  const [pending, setPending] = useState(false);
  const [confirmMerge] = usePref("confirmMerge", true);
  const run = async () => {
    if (pending) return;
    setPending(true);
    await action.run().finally(() => setPending(false));
  };
  useShortcut(action, run);
  const variant = usePane().focused ? "primary" : "outline";
  const spinner = pending && <Loader2 aria-hidden data-loader className="animate-spin" />;
  if (action.kind !== "merge") {
    const Icon = action.kind === "review" ? GitCompare : undefined;
    return (
      <Button data-shortcut={action.kind === "approve" ? "approve" : "diff"} variant={variant} onClick={run} disabled={pending || action.disabled} className="shrink-0 gap-1.5">
        {spinner || (Icon && <Icon aria-hidden />)}
        {action.kind === "approve" ? "Approve plan" : "Review changes"}
      </Button>
    );
  }
  const label = (
    <>
      {spinner || <GitMerge aria-hidden />}
      Merge
    </>
  );
  if (confirmMerge && action.confirm !== false) return <ConfirmMerge pending={pending} variant={variant} onConfirm={run}>{label}</ConfirmMerge>;
  return (
    <Button data-shortcut="merge" variant={variant} onClick={run} disabled={pending} className="shrink-0 gap-1.5">
      {label}
    </Button>
  );
}

export function SessionStatus({ summary, onRetry, retryLabel = "Retry" }: { summary: Summary; onRetry?: () => void; retryLabel?: string }) {
  const look = TONES[summary.tone];
  const Icon = look.icon;
  return (
    <section aria-label="Session status" aria-live="polite" className="chat-column pt-3">
      <motion.div
        key={look.band ? summary.tone : "quiet"}
        initial={{ opacity: 0, y: -4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: duration.panel, ease: ease.out }}
        className={cn("flex items-center gap-2.5 text-label", look.band && ["rounded-xl px-4 py-3", look.band])}
      >
        <Icon aria-hidden className={cn("size-4 shrink-0", look.ink)} />
        <p className="flex min-w-0 flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
          <span className={cn("min-w-0 font-medium [overflow-wrap:anywhere]", look.title)}>{summary.title}</span>
          <span className="text-pretty text-muted">{summary.detail}</span>
        </p>
        {onRetry && (
          <Button variant="outline" size="sm" className="ml-auto shrink-0" onClick={onRetry}>
            {retryLabel}
          </Button>
        )}
      </motion.div>
    </section>
  );
}

type TitleProps = { title: string; editing: boolean; onEditingChange: (editing: boolean) => void; onRename: (title: string) => void };

function SessionTitle({ title, editing, onEditingChange, onRename }: TitleProps) {
  const finished = useRef(false);
  useEffect(() => {
    if (editing) finished.current = false;
  }, [editing]);
  const finish = (value?: string) => {
    if (finished.current) return;
    finished.current = true;
    onEditingChange(false);
    const next = value?.trim();
    if (next && next !== title) onRename(next);
  };
  if (editing) {
    return (
      <input
        aria-label="Session title"
        defaultValue={title}
        autoFocus
        onFocus={(event) => event.currentTarget.select()}
        onBlur={(event) => finish(event.currentTarget.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") finish(event.currentTarget.value);
          if (event.key === "Escape") finish();
        }}
        className="-mx-1.5 h-7 min-w-0 flex-1 rounded-md bg-transparent px-1.5 text-body font-medium text-ink outline-none ring-1 ring-edge focus-visible:ring-accent"
      />
    );
  }
  return (
    <h1 title={title} onDoubleClick={() => onEditingChange(true)} className="min-w-0 truncate text-body font-medium text-ink">
      {title}
    </h1>
  );
}

type HeaderProps = TitleProps & { label?: ReactNode; inset?: ReactNode; children: ReactNode };

export function SessionHeader({ label, inset, children, ...title }: HeaderProps) {
  return (
    <header data-slot="session-header" data-tauri-drag-region className={cn("flex h-12 shrink-0 items-center gap-3 border-b border-rule pl-4 pr-3", inset && (isMac ? "pl-[78px]" : "pl-2"))}>
      {inset}
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <SessionTitle {...title} />
        {!title.editing && label}
      </div>
      <div className="flex shrink-0 items-center gap-1">{children}</div>
    </header>
  );
}

type MenuProps = {
  anchor: RefObject<HTMLButtonElement | null>;
  reviewOpen: boolean;
  onReview?: () => void;
  onActivity?: () => void;
  pullRequest?: ReactNode;
  onStatus: () => void;
  onRename: () => void;
  onOpenInSplit?: () => void;
  archived: boolean;
  onArchive: () => void;
  onCloseSession: () => void;
  onDelete: () => void;
};

export function SessionMenu({ anchor, reviewOpen, onReview, onActivity, pullRequest, onStatus, onRename, onOpenInSplit, archived, onArchive, onCloseSession, onDelete }: MenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button ref={anchor} variant="ghost" size="icon-sm" aria-label="Session actions" />}>
        <Ellipsis />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-48">
        {onReview && (
          <DropdownMenuItem onClick={onReview}>
            <GitCompare />
            {reviewOpen ? "Hide changes" : "Review changes"}
          </DropdownMenuItem>
        )}
        {onActivity && (
          <DropdownMenuItem onClick={onActivity}>
            <Activity />
            Activity
          </DropdownMenuItem>
        )}
        {pullRequest}
        <DropdownMenuItem onClick={onStatus}>
          <Gauge />
          Session status
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={onRename}>
          <Pencil />
          Rename
        </DropdownMenuItem>
        {onOpenInSplit && (
          <DropdownMenuItem onClick={onOpenInSplit}>
            <Columns2 />
            Open in split
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={onArchive}>
          {archived ? <ArchiveRestore /> : <Archive />}
          {archived ? "Unarchive" : "Archive"}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onCloseSession}>
          <X />
          Close session
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={onDelete}>
          <Trash2 />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

type ConflictProps = { files?: string[]; onCancel: () => void; onOverwrite: () => void };

export function MergeConflictDialog({ files, onCancel, onOverwrite }: ConflictProps) {
  return (
    <AlertDialog.Root open={files !== undefined} onOpenChange={(open) => !open && onCancel()}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="ui-backdrop fixed inset-0 bg-ink/15 dark:bg-black/50" />
        <AlertDialog.Popup className={cn(dialogPopup, "flex flex-col gap-2")}>
          <AlertDialog.Title className="text-title font-medium text-ink">These files also changed in your folder</AlertDialog.Title>
          <AlertDialog.Description className="text-body text-muted text-pretty">Merging replaces your edits to them with the session's version.</AlertDialog.Description>
          <ul className="mt-1 flex max-h-48 flex-col gap-1 overflow-y-auto rounded-lg border border-rule px-3 py-2">
            {files?.map((file) => (
              <li key={file} className="truncate font-mono text-label text-ink">
                {file}
              </li>
            ))}
          </ul>
          <div className="mt-4 flex justify-end gap-2">
            <AlertDialog.Close render={<Button variant="ghost" />}>Cancel</AlertDialog.Close>
            <Button variant="destructive" onClick={onOverwrite}>
              Overwrite
            </Button>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

export const SandboxLabel = () => <span className="shrink-0 font-mono text-label text-muted">Sandbox</span>;
