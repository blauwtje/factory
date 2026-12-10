import { ContextMenu } from "@base-ui/react/context-menu";
import { Archive, ArchiveRestore, ChevronRight, CircleAlert, Columns2, Ellipsis, PanelLeftClose, Pencil, Pin, PinOff, Plus, Search, Settings, SquarePen, Trash2, X, type LucideIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState, type MouseEvent, type PointerEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/ui/empty-state";
import { ListRowButton } from "@/components/ui/list-row";
import { ScrollArea } from "@/components/ui/scroll-area";
import { popupClass } from "@/components/ui/surface";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { archiveJob, deleteJob, pinJob, renameJob } from "@/ipc";
import { useRise } from "@/lib/motion";
import { isMac, TRAFFIC_LIGHTS } from "@/lib/platform";
import { cn } from "@/lib/utils";
import { Mark, ProjectAvatar } from "./brand";
import { DeleteSessionDialog } from "./DeleteSessionDialog";
import { RenameSessionDialog } from "./RenameSessionDialog";
import { arrange, needsReply, type Arranged } from "./arrange";
import { closeSession, type ActionId } from "./shortcuts";
import { StatusIcon } from "./status";
import { relativeTime } from "./time";
import { statusLabel, type Page, type ProjectSummary, type SessionSummary } from "./types";

type Props = {
  projects: ProjectSummary[];
  page: Page;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onHome: () => void;
  onNewSession: (projectPath?: string) => void;
  onSearch: () => void;
  onSettings: (event: MouseEvent<HTMLButtonElement>) => void;
  onCollapse: () => void;
  onChanged: (removedId?: string) => void;
  onOpenInSplit?: (id: string) => void;
  onDragStart?: (id: string, title: string, event: PointerEvent<HTMLElement>) => void;
};

type RowProps = {
  session: SessionSummary;
  selected: boolean;
} & Pick<Props, "onSelect" | "onChanged" | "onOpenInSplit" | "onDragStart">;

type ActionsProps = { session: SessionSummary; onOpenInSplit?: () => void; onRename: () => void; onPin: () => void; onArchive: () => void; onClose: () => void; onDelete: () => void };

function SessionActions({ session, onOpenInSplit, onRename, onPin, onArchive, onClose, onDelete }: ActionsProps) {
  return (
    <>
      {onOpenInSplit && (
        <DropdownMenuItem onClick={onOpenInSplit}>
          <Columns2 />
          Open in split
        </DropdownMenuItem>
      )}
      <DropdownMenuItem onClick={onPin}>
        {session.pinned ? <PinOff /> : <Pin />}
        {session.pinned ? "Unpin" : "Pin"}
      </DropdownMenuItem>
      <DropdownMenuItem onClick={onRename}>
        <Pencil />
        Rename
      </DropdownMenuItem>
      <DropdownMenuItem onClick={onArchive}>
        {session.archived ? <ArchiveRestore /> : <Archive />}
        {session.archived ? "Unarchive" : "Archive"}
      </DropdownMenuItem>
      <DropdownMenuItem onClick={onClose}>
        <X />
        Close session
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem variant="destructive" onClick={onDelete}>
        <Trash2 />
        Delete
      </DropdownMenuItem>
    </>
  );
}

async function attempt(task: Promise<unknown>, failure: string) {
  try {
    await task;
    return true;
  } catch (reason) {
    toast.error(failure, { description: String(reason) });
    return false;
  }
}

function SessionRow({ session, selected, onSelect, onChanged, onOpenInSplit, onDragStart }: RowProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const asking = needsReply(session);
  const word = session.needsReply && session.status !== "awaiting_approval" ? "Needs reply" : statusLabel(session);
  const stamp = session.lastActiveAt ?? session.createdAt;
  const actions: ActionsProps = {
    session,
    onOpenInSplit: onOpenInSplit && (() => onOpenInSplit(session.id)),
    onRename: () => setRenaming(true),
    onPin: async () => {
      if (await attempt(pinJob(session.id, !session.pinned), "Could not pin the session")) onChanged();
    },
    onArchive: async () => {
      const archived = !session.archived;
      if (await attempt(archiveJob(session.id, archived), `Could not ${archived ? "archive" : "unarchive"} the session`)) onChanged();
    },
    onClose: () => void closeSession(session, onChanged),
    onDelete: () => setConfirmingDelete(true),
  };
  async function confirmRename(title: string) {
    setRenaming(false);
    if (await attempt(renameJob(session.id, title), "Could not rename the session")) onChanged();
  }
  async function confirmDelete() {
    setConfirmingDelete(false);
    if (await attempt(deleteJob(session.id), "Could not delete the session")) onChanged(session.id);
  }
  return (
    <>
      <ContextMenu.Root>
        <ContextMenu.Trigger className="group/row relative" onPointerDown={onDragStart && ((event) => onDragStart(session.id, session.title, event))}>
          <ListRowButton
            variant={selected ? "selected" : "interactive"}
            title={session.title}
            onClick={() => onSelect(session.id)}
            aria-current={selected}
            className={cn("min-h-9 items-center gap-2 rounded-lg px-2.5 py-1.5 font-normal", selected ? "hover:bg-active" : asking && "bg-approval-soft/70")}
          >
            {asking && session.status !== "awaiting_approval" ? <CircleAlert aria-hidden className="size-3.5 shrink-0 text-approval-ink" /> : <StatusIcon status={session.status} />}
            <span className={cn("min-w-0 flex-1 truncate text-left text-body", session.status === "merged" ? "text-muted" : "text-ink")}>{session.title}</span>
            <span className="sr-only">{word}</span>
            {stamp !== undefined && (
              <span
                title={new Date(stamp * 1000).toLocaleString()}
                className="shrink-0 font-mono text-caption font-medium text-faint transition-opacity duration-(--duration-press) ease-(--ease-out) group-focus-within/row:opacity-0 group-hover/row:opacity-0"
              >
                {relativeTime(stamp)}
              </span>
            )}
          </ListRowButton>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`More options for ${session.title}`}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 opacity-0 transition-[background-color,color,opacity] ease-(--ease-out) group-focus-within/row:opacity-100 group-hover/row:opacity-100 data-[popup-open]:opacity-100"
                />
              }
            >
              <Ellipsis />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" side="right" sideOffset={4}>
              <SessionActions {...actions} />
            </DropdownMenuContent>
          </DropdownMenu>
        </ContextMenu.Trigger>
        <ContextMenu.Portal>
          <ContextMenu.Positioner className="isolate z-50 outline-none">
            <ContextMenu.Popup className={cn(popupClass, "min-w-44 p-1")}>
              <SessionActions {...actions} />
            </ContextMenu.Popup>
          </ContextMenu.Positioner>
        </ContextMenu.Portal>
      </ContextMenu.Root>
      <RenameSessionDialog title={session.title} open={renaming} onOpenChange={setRenaming} onConfirm={(title) => void confirmRename(title)} />
      <DeleteSessionDialog title={session.title} open={confirmingDelete} onOpenChange={setConfirmingDelete} onConfirm={() => void confirmDelete()} />
    </>
  );
}

type RowsProps = { group: Arranged } & Pick<Props, "selectedId" | "onSelect" | "onChanged" | "onOpenInSplit" | "onDragStart">;

const LAYOUT_ROW_LIMIT = 50;

function Rows({ group, selectedId, ...row }: RowsProps) {
  const { presence } = useRise();
  return (
    <div className="flex flex-col gap-0.5 pb-2">
      <AnimatePresence initial={false}>
        {group.entries.map(({ session }) => (
          <motion.div key={session.id} layout={group.entries.length > LAYOUT_ROW_LIMIT ? false : "position"} data-motion="session-row" {...presence}>
            <SessionRow session={session} selected={session.id === selectedId} {...row} />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

function PinnedGroup(props: RowsProps) {
  return (
    <section aria-label="Pinned" className="flex flex-col">
      <h2 className="flex h-8 items-center px-2.5 text-label font-medium text-muted">Pinned</h2>
      <Rows {...props} />
    </section>
  );
}

function SessionGroup({ onNewSession, ...rows }: RowsProps & Pick<Props, "onNewSession">) {
  const { label, project } = rows.group;
  return (
    <Collapsible defaultOpen render={<section aria-label={label} />} className="flex flex-col">
      <h2 className="group/header flex items-center gap-0.5">
        <CollapsibleTrigger
          render={
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="group/project h-8 min-w-0 flex-1 justify-start gap-2 rounded-lg px-2.5 text-left font-medium text-muted hover:bg-active/50 aria-expanded:bg-transparent"
            />
          }
        >
          {project && <ProjectAvatar name={label} className="size-4 rounded-xs" />}
          <span className="min-w-0 flex-1 truncate text-left text-label font-medium text-muted transition-colors duration-(--duration-press) group-hover/project:text-ink">{label}</span>
          <ChevronRight
            aria-hidden
            className="size-3.5 text-faint transition-transform duration-(--duration-menu) ease-(--ease-out) group-data-[panel-open]/project:rotate-90"
          />
        </CollapsibleTrigger>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label={`New session in ${label}`}
                onClick={() => onNewSession(project?.path)}
                className="shrink-0 text-faint opacity-0 transition-[background-color,color,opacity] ease-(--ease-out) hover:text-ink focus-visible:opacity-100 group-hover/header:opacity-100"
              />
            }
          >
            <Plus />
          </TooltipTrigger>
          <TooltipContent side="right">New session in {label}</TooltipContent>
        </Tooltip>
      </h2>
      <CollapsibleContent>
        <Rows {...rows} />
      </CollapsibleContent>
    </Collapsible>
  );
}

const current = (active: boolean) => (active ? "page" : undefined);

export function SidebarHeader({ onCollapse }: Pick<Props, "onCollapse">) {
  return (
    <div
      data-tauri-drag-region
      className="flex h-12 shrink-0 items-center justify-between gap-2 pl-3 pr-2.5"
      style={isMac ? { paddingLeft: TRAFFIC_LIGHTS.inset } : undefined}
    >
      <h1 data-tauri-drag-region className="flex min-w-0 items-center gap-2 [&>*]:pointer-events-none">
        <Mark className="size-5" />
        <span className="shrink-0 text-body font-medium text-ink">Factory</span>
      </h1>
      <Tooltip>
        <TooltipTrigger render={<Button variant="ghost" size="icon-sm" aria-label="Hide sidebar" onClick={onCollapse} />}>
          <PanelLeftClose />
        </TooltipTrigger>
        <TooltipContent side="bottom">
          Hide sidebar
        </TooltipContent>
      </Tooltip>
    </div>
  );
}

export type NavAction = { label: string; icon: LucideIcon; onClick: (event: MouseEvent<HTMLButtonElement>) => void; active?: boolean; shortcut?: ActionId };

export function NavList({ actions }: { actions: NavAction[] }) {
  return (
    <div className="flex flex-col gap-1 px-2.5 pb-3">
      {actions.map(({ label, icon: Icon, onClick, active, shortcut }, index) => (
        <Button
          key={label}
          type="button"
          variant={index === 0 ? "secondary" : "ghost"}
          aria-label={label}
          aria-current={current(active ?? false)}
          data-shortcut={shortcut}
          onClick={onClick}
          className={cn(
            "h-9 w-full justify-start gap-2.5 rounded-lg px-3 text-left font-normal",
            index === 0 ? "bg-raised/90 text-ink" : "text-muted hover:bg-active/60 hover:text-ink",
            "aria-[current=page]:border-accent/50 aria-[current=page]:bg-active aria-[current=page]:font-medium aria-[current=page]:text-ink",
          )}
        >
          <Icon aria-hidden className="size-4 shrink-0" />
          <span aria-hidden className="min-w-0 flex-1 truncate">
            {label}
          </span>
        </Button>
      ))}
    </div>
  );
}

export function SidebarFooter({ action: { label, icon: Icon, onClick, shortcut } }: { action: NavAction }) {
  return (
    <div className="border-t border-rule px-2.5 py-2">
      <Button
        type="button"
        variant="ghost"
        data-shortcut={shortcut}
        onClick={onClick}
        className="h-9 w-full justify-start gap-2.5 rounded-lg px-2.5 text-left font-normal text-muted hover:bg-active/60 hover:text-ink"
      >
        <Icon aria-hidden className="size-4 shrink-0" />
        {label}
      </Button>
    </div>
  );
}

export function Sidebar({ projects, page, selectedId, onSelect, onHome, onNewSession, onSearch, onSettings, onChanged, onOpenInSplit, onDragStart }: Omit<Props, "onCollapse">) {
  const { pinned, groups } = arrange(projects);
  const actions: NavAction[] = [
    { label: "New session", icon: SquarePen, onClick: onHome, active: page === "home", shortcut: "new" },
    { label: "Search", icon: Search, onClick: onSearch, shortcut: "search" },
  ];
  const rows = { selectedId, onSelect, onChanged, onOpenInSplit, onDragStart };
  return (
    <>
      <NavList actions={actions} />

      <ScrollArea className="flex-1">
        <nav aria-label="Sessions" className="flex flex-col gap-0.5 px-2.5 pb-3">
          {groups.length === 0 && pinned.length === 0 && (
            <EmptyState
              title="No sessions yet"
              description="Start a session and its project appears here."
              className="border-transparent bg-transparent p-2"
            />
          )}
          {pinned.length > 0 && <PinnedGroup group={{ key: "pinned", label: "Pinned", entries: pinned }} {...rows} />}
          {groups.map((group) => (
            <SessionGroup key={group.key} group={group} onNewSession={onNewSession} {...rows} />
          ))}
        </nav>
      </ScrollArea>

      <SidebarFooter action={{ label: "Settings", icon: Settings, onClick: onSettings, shortcut: "settings" }} />
    </>
  );
}
