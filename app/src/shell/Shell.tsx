import { House, PanelLeftOpen } from "lucide-react";
import { AnimatePresence, motion, useIsPresent, type Variants } from "motion/react";
import { Fragment, lazy, Suspense, useEffect, useRef, useState, type MouseEvent, type ReactNode, type Ref } from "react";
import { Group, Panel, Separator, useDefaultLayout, usePanelRef } from "react-resizable-panels";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { Focus } from "@/chat/ChatView";
import { guardLeave } from "@/customize/guard";
import { JobView } from "@/job/JobView";
import { duration, ease } from "@/lib/motion";
import { usePref } from "@/lib/prefs";
import { isMac } from "@/lib/platform";
import { cn } from "@/lib/utils";
import { renameJob, type SearchHit } from "@/ipc";
import { toast } from "sonner";
import { CommandPalette } from "./CommandPalette";
import { Home, type Compose } from "./Home";
import { RenameSessionDialog } from "./RenameSessionDialog";
import { loadSettingsPage, preloadPages } from "./pages";
import { NAV_LABELS, SECTIONS, SettingsNav } from "./SettingsNav";
import type { ClaudeResult } from "./SettingsPage";
import { archiveSession, closeSession, copyResume, pinSession, runSessionAction, useShortcuts, type ActionId } from "./shortcuts";
import { Sidebar, SidebarHeader } from "./Sidebar";
import { PaneContext } from "./pane";
import { activeId, closePane, openInSplit, show, shownIds, SINGLE, without, type Side, type Split } from "./split";
import { DragGhost, DropPreview, useSplitDrag, type DropZone } from "./SplitDrag";
import { useNotices } from "./notices";
import { enableTranslucency } from "./translucency";
import { withoutArchived, type Page, type ProjectSummary, type SettingsSection } from "./types";
import "./shell.css";

const SettingsPage = lazy(loadSettingsPage);

const CLAUDE_UNCHECKED: ClaudeResult = { error: "Claude was not checked" };

const POPUPS = '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]';

type Slide = "in-right" | "in-left" | null;

const slideOnClick = (event: MouseEvent, direction: "in-right" | "in-left"): Slide => (event.detail > 0 ? direction : null);

const PANE_SHIFT = 16;

const shift = (slide: Slide, leaving: boolean) => ((slide === "in-left") !== leaving ? -PANE_SHIFT : PANE_SHIFT);

const paneMotion: Variants = {
  enter: (slide: Slide) => ({ opacity: 0, x: shift(slide, false) }),
  center: (slide: Slide) => ({ opacity: 1, x: 0, transition: slide ? { duration: duration.panel, delay: duration.swap, ease: ease.out } : { duration: 0 } }),
  exit: (slide: Slide) => ({ opacity: 0, x: shift(slide, true), transition: slide ? { duration: duration.swap, ease: ease.out } : { duration: 0 } }),
};

function NavPane({ slide, children, ref }: { slide: Slide; children: ReactNode; ref?: Ref<HTMLDivElement> }) {
  const present = useIsPresent();
  return (
    <motion.div
      ref={ref}
      custom={slide}
      variants={paneMotion}
      initial="enter"
      animate="center"
      exit="exit"
      inert={!present}
      aria-hidden={!present || undefined}
      data-pane
      data-slide={slide ?? undefined}
      className="flex min-h-0 flex-1 flex-col"
    >
      {children}
    </motion.div>
  );
}

const isTyping = (element: Element | null) => element?.matches("input, textarea, select, [contenteditable='true']") ?? false;

type Overlay = "settings";

const isOverlay = (page: Page): page is Overlay => page === "settings";

function Breadcrumb({ page, section, onRoot }: { page: Page; section: SettingsSection; onRoot: () => void }) {
  if (isOverlay(page)) {
    return (
      <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-label">
        <Button type="button" variant="ghost" size="sm" onClick={onRoot} className="-ml-2 px-2 text-muted hover:text-ink">
          {NAV_LABELS[page]}
        </Button>
        <span aria-hidden className="text-faint">
          /
        </span>
        <span aria-current="page" className="px-1 font-medium text-ink">
          {SECTIONS.find((entry) => entry.id === section)?.label}
        </span>
      </nav>
    );
  }
  return (
    <span className="flex items-center gap-2 text-label text-ink">
      <House className="size-3.5 text-muted" aria-hidden />
      Home
    </span>
  );
}

export function Shell({ projects, claude = CLAUDE_UNCHECKED, onSessionsChanged }: { projects: ProjectSummary[]; claude?: ClaudeResult; onSessionsChanged?: () => void }) {
  const [split, setSplit] = useState<Split>(SINGLE);
  const selectedId = activeId(split);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [pickingSplit, setPickingSplit] = useState(false);
  const [page, setPage] = useState<Page>("home");
  const [pageBefore, setPageBefore] = useState<Exclude<Page, Overlay>>("home");
  const [section, setSection] = useState<SettingsSection>("general");
  const [slide, setSlide] = useState<Slide>(null);
  const [compose, setCompose] = useState<Compose>({ key: 0 });
  const [focus, setFocus] = useState<Focus>();
  const [renaming, setRenaming] = useState(false);
  const [, setTheme] = usePref("theme", "system");
  const jumps = useRef(0);
  const [collapsed, setCollapsed] = useState(false);
  const sidebar = usePanelRef();
  const main = useRef<HTMLDivElement>(null);
  const workspace = useRef<HTMLElement>(null);
  const mainLeft = useRef<number>(undefined);
  const aside = useRef<HTMLElement>(null);
  const showSidebar = useRef<HTMLButtonElement>(null);
  const refocus = useRef(false);
  const sidebarPanel = useRef<HTMLDivElement>(null);
  const layout = useDefaultLayout({ id: "shell", storage: localStorage });

  const selected = projects.flatMap((project) => project.sessions.map((session) => ({ project, session }))).find(({ session }) => session.id === selectedId);
  function select(id: string | null) {
    setSplit((current) => (id ? show(current, id) : SINGLE));
    setFocus(undefined);
    setSlide(null);
    setPage(id ? "session" : "home");
  }
  function openSplit(id: string, side: Side = "right") {
    setSplit((current) => openInSplit(page === "session" ? current : SINGLE, id, side));
    setFocus(undefined);
    setSlide(null);
    setPage("session");
  }
  function dropped(id: string, zone: DropZone) {
    if (zone === "full") select(id);
    else openSplit(id, zone);
  }
  const { drag, start: startDrag } = useSplitDrag(workspace, page === "session" && split.primary !== null, dropped);
  function openHit({ job_id, agent_id, text, seq }: SearchHit) {
    if (pickingSplit) openSplit(job_id);
    else select(job_id);
    setFocus({ agentId: agent_id, text, seq, key: ++jumps.current });
  }
  function closeOverlay(direction: Slide = null) {
    setSlide(direction);
    setPage(pageBefore === "session" && !selected ? "home" : pageBefore);
  }
  function openOverlay(target: Overlay, nextSection: SettingsSection, direction: Slide = null) {
    if (!isOverlay(page)) setPageBefore(page);
    setSection(nextSection);
    setSlide(direction);
    setPage(target);
  }
  function newSession(project_path?: string) {
    select(null);
    setCompose(({ key }) => ({ key: key + 1, project_path }));
  }
  function created(id: string) {
    select(id);
    onSessionsChanged?.();
  }
  function toggleSidebar() {
    mainLeft.current = main.current?.getBoundingClientRect().left;
    if (sidebar.current?.isCollapsed()) sidebar.current.expand();
    else {
      refocus.current = aside.current?.contains(document.activeElement) ?? false;
      sidebar.current?.collapse();
    }
  }
  useEffect(() => {
    if (!collapsed || !refocus.current) return;
    refocus.current = false;
    showSidebar.current?.focus();
  }, [collapsed]);
  useEffect(() => {
    const observer = new MutationObserver(() => {
      const from = mainLeft.current;
      mainLeft.current = undefined;
      if (from === undefined || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const options = { duration: duration.panel * 1000, easing: getComputedStyle(document.documentElement).getPropertyValue("--ease-out") };
      const distance = from - (main.current?.getBoundingClientRect().left ?? from);
      main.current?.animate({ transform: [`translateX(${distance}px)`, "translateX(0)"] }, options);
      if (!sidebar.current?.isCollapsed()) aside.current?.animate({ opacity: [0, 1] }, options);
    });
    observer.observe(sidebarPanel.current!, { attributes: true, attributeFilter: ["style"] });
    return () => observer.disconnect();
  }, [sidebar]);
  const live = withoutArchived(projects);
  function sessionsChanged(removedId?: string) {
    if (removedId && shownIds(split).includes(removedId)) {
      const next = without(split, removedId);
      if (next.primary) setSplit(next);
      else select(null);
    }
    onSessionsChanged?.();
  }
  async function rename(title: string) {
    setRenaming(false);
    if (!selected) return;
    try {
      await renameJob(selected.session.id, title);
      onSessionsChanged?.();
    } catch (reason) {
      toast.error("Could not rename the session", { description: String(reason) });
    }
  }
  function run(id: ActionId) {
    const session = selected?.session;
    const actions: Partial<Record<ActionId, () => void>> = {
      new: () => newSession(),
      home: () => newSession(),
      search: () => setPaletteOpen(true),
      settings: () => openOverlay("settings", "general"),
      customize: () => openOverlay("settings", "kit"),
      statistics: () => openOverlay("settings", "statistics"),
      sidebar: toggleSidebar,
      "theme-light": () => setTheme("light"),
      "theme-dark": () => setTheme("dark"),
      "theme-system": () => setTheme("system"),
      rename: () => setRenaming(true),
      pin: () => session && void pinSession(session, sessionsChanged),
      archive: () => session && void archiveSession(session, sessionsChanged),
      resume: () => session && void copyResume(session),
      "close-session": () => page === "session" && session && void closeSession(session, sessionsChanged),
    };
    (actions[id] ?? (() => runSessionAction(id)))();
  }
  useShortcuts(run);

  useNotices(projects, select);

  useEffect(() => void enableTranslucency(), []);

  useEffect(preloadPages, []);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (!isOverlay(page) || paletteOpen || event.defaultPrevented) return;
      if (isTyping(document.activeElement) || document.querySelector(POPUPS)) return;
      closeOverlay();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  const showSidebarButton = (
    <Tooltip>
      <TooltipTrigger render={<Button variant="ghost" size="icon-sm" ref={showSidebar} aria-label="Show sidebar" onClick={toggleSidebar} />}>
        <PanelLeftOpen />
      </TooltipTrigger>
      <TooltipContent side="bottom">Show sidebar</TooltipContent>
    </Tooltip>
  );

  return (
    <div className="shell-frame h-screen bg-frame text-ink">
      <Group id="shell" orientation="horizontal" defaultLayout={layout.defaultLayout} onLayoutChanged={layout.onLayoutChanged}>
          <Panel
            id="sidebar"
            panelRef={sidebar}
            elementRef={sidebarPanel}
            defaultSize={260}
            minSize={240}
            maxSize={360}
            collapsible
            groupResizeBehavior="preserve-pixel-size"
            style={{ overflow: "hidden" }}
            onResize={(size) => setCollapsed(size.inPixels === 0)}
          >
            <aside ref={aside} inert={collapsed} className="flex h-full min-w-60 flex-col">
              <SidebarHeader onCollapse={toggleSidebar} />
              <div className="relative flex min-h-0 flex-1 flex-col">
                <AnimatePresence initial={false} mode="popLayout" custom={slide}>
                  <NavPane key={isOverlay(page) ? page : "app"} slide={slide}>
                      {isOverlay(page) ? (
                        <SettingsNav group={page} section={section} onSection={(next) => guardLeave(() => setSection(next))} onNew={(event) => {
                            newSession();
                            setSlide(slideOnClick(event, "in-left"));
                          }} />
                      ) : (
                        <Sidebar
                          projects={projects}
                          page={page}
                          selectedId={page === "session" ? selectedId : null}
                          onSelect={select}
                          onHome={() => newSession()}
                          onNewSession={newSession}
                          onSearch={() => setPaletteOpen(true)}
                          onSettings={(event) => openOverlay("settings", "general", slideOnClick(event, "in-right"))}
                          onChanged={sessionsChanged}
                          onOpenInSplit={(id) => openSplit(id)}
                          onDragStart={startDrag}
                        />
                      )}
                  </NavPane>
                </AnimatePresence>
              </div>
            </aside>
          </Panel>
          <Separator aria-label="Resize sidebar" className="relative w-px bg-transparent outline-none transition-colors duration-(--duration-press) before:absolute before:inset-y-0 before:-left-1 before:-right-2 hover:bg-accent/50 focus-visible:bg-accent focus-visible:shadow-[0_0_0_1px_var(--accent)] data-[separator=active]:bg-accent" />
          <Panel id="main" elementRef={main} minSize={480}>
            <div className={cn("flex h-full min-w-0 flex-col bg-surface", !collapsed && "border-l border-edge md:mt-1.5 md:h-[calc(100%-0.375rem)] md:rounded-tl-xl md:border-t")}>
              {page !== "session" && (
                <header data-tauri-drag-region className={cn("flex h-12 shrink-0 items-center gap-3 border-b border-rule pl-4 pr-3", collapsed && (isMac ? "pl-[78px]" : "pl-2"))}>
                  {collapsed && showSidebarButton}
                  <Breadcrumb page={page} section={section} onRoot={() => setSection("general")} />
                </header>
              )}
              <main ref={workspace} className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
                <div key={page === "session" ? split.primary : page} data-enter={isOverlay(page) ? undefined : ""} className="flex min-h-0 flex-1 flex-col">
                  {page === "settings" && (
                    <Suspense fallback={null}>
                      <SettingsPage claude={claude} section={section} onSection={setSection} />
                    </Suspense>
                  )}
                  {page === "session" && split.primary && (
                    <Group orientation="horizontal" className="min-h-0 flex-1">
                      {shownIds(split).map((jobId, index) => {
                        const pane = index as 0 | 1;
                        const splitting = split.secondary !== null;
                        const focused = !splitting || split.focused === pane;
                        return (
                          <Fragment key={jobId}>
                            {pane === 1 && <Separator aria-label="Resize split" className="relative w-px bg-rule outline-none transition-colors duration-(--duration-press) before:absolute before:inset-y-0 before:-left-1 before:-right-2 hover:bg-accent/50 focus-visible:bg-accent data-[separator=active]:bg-accent" />}
                            <Panel id={jobId} minSize={320}>
                              <div
                                data-split-pane
                                data-focused={focused}
                                data-enter={pane === 1 ? "forward" : undefined}
                                onPointerDownCapture={() => setSplit((current) => (current.focused === pane ? current : { ...current, focused: pane }))}
                                className="flex h-full min-w-0 flex-col [&[data-focused=false]_[data-slot=session-header]_h1]:text-muted"
                              >
                                <PaneContext.Provider value={{ focused, inset: pane === 0 && collapsed && showSidebarButton }}>
                                  <JobView
                                    jobId={jobId}
                                    focus={focused ? focus : undefined}
                                    onCustomizeMcp={() => openOverlay("settings", "kit")}
                                    onNew={() => newSession(selected?.project.path)}
                                    onHome={() => select(null)}
                                    onChanged={sessionsChanged}
                                    onClose={pane === 1 ? () => setSplit((current) => closePane(current, 1)) : undefined}
                                    onOpenInSplit={splitting ? undefined : () => {
                                      setPickingSplit(true);
                                      setPaletteOpen(true);
                                    }}
                                  />
                                </PaneContext.Provider>
                              </div>
                            </Panel>
                          </Fragment>
                        );
                      })}
                    </Group>
                  )}
                  {page === "home" && <Home projects={live} compose={compose} initialProject={compose.project_path} onCreated={created} />}
                </div>
                {drag?.zone && <DropPreview zone={drag.zone} />}
              </main>
            </div>
          </Panel>
        </Group>
      {drag && <DragGhost {...drag} />}
      <CommandPalette
        open={paletteOpen}
        onOpenChange={(open) => {
          setPaletteOpen(open);
          if (!open) setPickingSplit(false);
        }}
        projects={projects}
        onSelect={pickingSplit ? (id) => openSplit(id) : select}
        onOpenHit={openHit}
        session={page === "session" ? selected?.session : undefined}
        onRun={run}
      />
      <RenameSessionDialog title={selected?.session.title ?? ""} open={renaming} onOpenChange={setRenaming} onConfirm={(title) => void rename(title)} />
    </div>
  );
}
