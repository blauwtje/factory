import { getVersion } from "@tauri-apps/api/app";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { Copy, RefreshCw } from "lucide-react";
import { lazy, Suspense, useEffect, useId, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { ModelMenu } from "@/components/ai/model-menu";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToggleGroup as SegmentedGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { claudeInfo, listProjects, outputStyles, setOutputStyle, type ClaudeInfo, type RecentProject } from "@/ipc";
import { PermissionMenu } from "@/job/AgentControls";
import { isMac } from "@/lib/platform";
import { useDefaultInterface, usePref, type Interface, type Theme, type UsageMode } from "@/lib/prefs";
import { PALETTES, useScheme, type Palette } from "@/lib/theme";
import { useLeadItems } from "@/new-job/lead";
import { cn } from "@/lib/utils";
import { UpdateRows } from "@/update/UpdateRows";
import { FactorySettings } from "@/settings/FactorySettings";
import { KitSettings } from "@/settings/KitSettings";
import { cardClass, Panel, PrefSwitch, Row, Rows, Section, SectionTabs, SettingRow } from "@/settings/parts";
import { interfaceLock, ProjectsSettings } from "@/settings/ProjectsSettings";
import { Mark } from "./brand";
import { loadPermissionLog, loadStatsTab, loadUsagePage } from "./pages";
import type { SettingsSection } from "./types";

const PermissionLog = lazy(loadPermissionLog);
const StatsTab = lazy(loadStatsTab);
const UsagePage = lazy(loadUsagePage);

export type ClaudeResult = { info: ClaudeInfo } | { error: string };

const THEMES: { id: Theme; label: string }[] = [
  { id: "system", label: "System" },
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
];

function SchemePreview({ scheme, palette, className }: { scheme: "light" | "dark"; palette: Palette; className?: string }) {
  return (
    <span data-palette={palette} className={cn(scheme === "light" ? "scheme-light" : "scheme-dark", "absolute inset-0 flex gap-1 bg-frame p-1.5", className)}>
      <span className="w-6 shrink-0 rounded-xs bg-edge/70" />
      <span className="flex flex-1 flex-col gap-1.5 rounded-xs bg-surface p-1.5 shadow-[0_0_0_1px_var(--edge)]">
        <span className="h-1 w-2/3 rounded-full bg-ink/70" />
        <span className="h-1 w-1/2 rounded-full bg-muted/60" />
        <span className="mt-auto h-2 w-6 self-end rounded-xs bg-accent" />
      </span>
    </span>
  );
}

function ThemeChoice() {
  const [theme, setTheme] = usePref("theme", "system");
  const [palette] = usePref("palette", "graphite");
  return (
    <ToggleGroup
      aria-label="Theme"
      value={[theme]}
      onValueChange={(values: Theme[]) => values[0] && setTheme(values[0])}
      className="grid grid-cols-6 gap-3"
    >
      {THEMES.map(({ id, label }) => (
        <Toggle key={id} value={id} className="group flex w-full flex-col items-start gap-2 rounded-lg text-left ui-focus">
          <span
            aria-hidden
            className="relative aspect-[8/5] w-full overflow-hidden rounded-lg shadow-card outline-2 outline-offset-0 outline-transparent transition-[outline-color,outline-offset] duration-(--duration-press) ease-(--ease-out) group-data-[pressed]:outline-offset-2 group-data-[pressed]:outline-accent"
          >
            <SchemePreview scheme={id === "dark" ? "dark" : "light"} palette={palette} />
            {id === "system" && <SchemePreview scheme="dark" palette={palette} className="[clip-path:inset(0_0_0_50%)]" />}
          </span>
          <span className="text-label text-muted group-data-[pressed]:font-medium group-data-[pressed]:text-ink">{label}</span>
        </Toggle>
      ))}
    </ToggleGroup>
  );
}

function PaletteChoice() {
  const [palette, setPalette] = usePref("palette", "graphite");
  const scheme = useScheme();
  return (
    <ToggleGroup
      aria-label="Color"
      value={[palette]}
      onValueChange={(values: Palette[]) => values[0] && setPalette(values[0])}
      className="grid grid-cols-6 gap-3"
    >
      {PALETTES.map(({ id, label }) => (
        <Toggle key={id} value={id} className="group flex w-full flex-col items-start gap-2 rounded-lg text-left ui-focus">
          <span
            aria-hidden
            className="relative aspect-[8/5] w-full overflow-hidden rounded-lg shadow-card outline-2 outline-offset-0 outline-transparent transition-[outline-color,outline-offset] duration-(--duration-press) ease-(--ease-out) group-data-[pressed]:outline-offset-2 group-data-[pressed]:outline-accent"
          >
            <SchemePreview scheme={scheme} palette={id} />
          </span>
          <span className="text-label text-muted group-data-[pressed]:font-medium group-data-[pressed]:text-ink">{label}</span>
        </Toggle>
      ))}
    </ToggleGroup>
  );
}

function UsageModeChoice() {
  const [mode, setMode] = usePref("usageMode", "used");
  return (
    <SegmentedGroup aria-label="Show used or remaining" value={[mode]} onValueChange={([next]) => next && setMode(next as UsageMode)}>
      <ToggleGroupItem value="used">Used</ToggleGroupItem>
      <ToggleGroupItem value="remaining">Remaining</ToggleGroupItem>
    </SegmentedGroup>
  );
}

function OutputStyleChoice() {
  const [styles, setStyles] = useState<{ current: string; available: string[] }>();
  useEffect(() => {
    outputStyles().then(setStyles, (reason) => toast.error("Could not load output styles", { description: String(reason) }));
  }, []);
  if (!styles) return null;
  const choose = (name: string | null) => {
    if (!name) return;
    setOutputStyle(name).then(
      () => setStyles({ ...styles, current: name }),
      (reason) => toast.error("Could not set the output style", { description: String(reason) }),
    );
  };
  return (
    <Select items={styles.available.map((name) => ({ value: name, label: name }))} value={styles.current} onValueChange={choose}>
      <SelectTrigger aria-label="Output style" size="sm" className="min-w-36">
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="end">
        {styles.available.map((name) => (
          <SelectItem key={name} value={name}>
            {name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

const INTERFACES: { value: Interface; label: string }[] = [
  { value: "chat", label: "Chat" },
  { value: "cli", label: "CLI" },
];

const names = new Intl.ListFormat("en", { type: "conjunction" });

function DefaultInterfaceRow() {
  const [value, setValue] = useDefaultInterface();
  const [projects, setProjects] = useState<RecentProject[]>([]);
  const lockId = useId();
  useEffect(() => {
    listProjects().then(setProjects, (reason) => toast.error("Could not load the projects", { description: String(reason) }));
  }, []);
  const busy = projects.filter((project) => project.busy && project.interface_mode === null).map((project) => project.name);
  const description = busy.length ? interfaceLock(names.format(busy)) : "New sessions open in Chat or CLI unless a project overrides it.";
  return (
    <SettingRow label="Default interface" description={description} descriptionId={lockId} value={value}>
      <Select items={INTERFACES} value={value} onValueChange={(next) => next && setValue(next)} disabled={busy.length > 0}>
        <SelectTrigger aria-label="Default interface" aria-describedby={lockId} size="sm" className="min-w-36">
          <SelectValue />
        </SelectTrigger>
        <SelectContent align="end">
          {INTERFACES.map(({ value: id, label }) => (
            <SelectItem key={id} value={id}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </SettingRow>
  );
}

function NewSessionRows() {
  const [model, setModel] = usePref("leadModel", "");
  const [effort, setEffort] = usePref("leadEffort", "");
  const [permissionMode, setPermissionMode] = usePref("leadPermissionMode", "");
  const { models, efforts } = useLeadItems();
  return (
    <Panel title="New sessions">
      <div className="divide-y divide-rule">
        <DefaultInterfaceRow />
        <SettingRow label="Default model" description="The model and effort a new Normal session starts on." value={`${model} ${effort}`}>
          <ModelMenu
            header="Normal sessions"
            model={model}
            effort={effort}
            models={models}
            efforts={efforts}
            onChange={(next) => {
              setModel(next.model);
              setEffort(next.effort);
            }}
          />
        </SettingRow>
        <SettingRow label="Permissions" description="What a new Normal session may do without asking." value={permissionMode}>
          <PermissionMenu mode={permissionMode} title="Permissions · new sessions" onChange={setPermissionMode} />
        </SettingRow>
        <SettingRow label="Output style" description="How agents write their replies. Applies to agents that start after you change it." value={undefined}>
          <OutputStyleChoice />
        </SettingRow>
      </div>
    </Panel>
  );
}

function UsageRows() {
  const [showUsage] = usePref("showUsage", true);
  const [mode] = usePref("usageMode", "used");
  return (
    <Panel title="Sidebar">
      <div className="divide-y divide-rule">
        <SettingRow label="Show limits in the sidebar" description="The limits of the selected session's Claude account." value={showUsage}>
          <PrefSwitch prefKey="showUsage" label="Show limits in the sidebar" fallback />
        </SettingRow>
        <SettingRow label="Show used or remaining" description="Count up what you have used, or down what is left." value={mode}>
          <UsageModeChoice />
        </SettingRow>
      </div>
    </Panel>
  );
}

function CheckAgain({ onResult }: { onResult: (result: ClaudeResult) => void }) {
  const [checking, setChecking] = useState(false);
  const check = async () => {
    setChecking(true);
    const result = await claudeInfo().then(
      (info): ClaudeResult => ({ info }),
      (reason): ClaudeResult => ({ error: String(reason) }),
    );
    setChecking(false);
    onResult(result);
  };
  return (
    <Button variant="outline" size="sm" disabled={checking} onClick={check}>
      <RefreshCw aria-hidden className={cn(checking && "animate-spin")} />
      Check again
    </Button>
  );
}

function ClaudeRows({ claude, onResult }: { claude: ClaudeResult; onResult: (result: ClaudeResult) => void }) {
  if ("error" in claude) {
    return (
      <Panel title="Installation">
        <Rows>
          <Row label="Status">
            <span className="text-right text-failed-ink">{claude.error}</span>
            <CheckAgain onResult={onResult} />
          </Row>
        </Rows>
      </Panel>
    );
  }
  const { info } = claude;
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className={cn(cardClass, "flex flex-col gap-2")}>
          <span className="text-label text-muted">Status</span>
          <div className="flex items-center justify-between gap-2">
            <Badge variant="done" className="h-6 px-2 text-label">
              Installed
            </Badge>
            <CheckAgain onResult={onResult} />
          </div>
        </div>
        <div className={cn(cardClass, "flex flex-col gap-2")}>
          <span className="text-label text-muted">Version</span>
          <span className="font-mono text-title tabular-nums text-ink">{info.version}</span>
        </div>
      </div>
      <Panel title="Location">
        <div className="flex items-center gap-3 px-4 py-4">
          <span className="min-w-0 flex-1 break-all rounded-lg border border-edge bg-surface px-3 py-2 font-mono text-note text-ink">{info.path}</span>
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Copy path"
                  onClick={async () => {
                    await navigator.clipboard.writeText(info.path);
                    toast.success("Copied path");
                  }}
                />
              }
            >
              <Copy />
            </TooltipTrigger>
            <TooltipContent>Copy path</TooltipContent>
          </Tooltip>
        </div>
      </Panel>
      <Panel title="Used for">
        <Rows>
          <Row label="Every agent">
            <span className="text-muted">Starts claude in its own worktree</span>
          </Row>
          <Row label="Statistics">
            <span className="text-muted">Reads the conversations claude saves</span>
          </Row>
        </Rows>
      </Panel>
    </>
  );
}

function AboutRows({ claude }: { claude: ClaudeResult }) {
  const [version, setVersion] = useState<string | null>(null);

  useEffect(() => {
    getVersion().then(setVersion, () => setVersion(null));
  }, []);

  return (
    <>
      <div className={cn(cardClass, "flex items-center gap-4")}>
        <Mark className="size-12 rounded-xl" />
        <div className="flex flex-col gap-0.5">
          <span className="text-heading font-semibold text-ink">Factory</span>
          {version && <span className="font-mono text-label text-muted">Version {version}</span>}
        </div>
      </div>
      <UpdateRows version={version} />
      <Panel title="Details">
        <Rows>
          {"info" in claude && (
            <Row label="Claude CLI">
              <span className="font-mono text-label">{claude.info.version}</span>
            </Row>
          )}
          <Row label="Built with">
            <span className="font-mono text-label">Tauri, React</span>
          </Row>
          <Row label="Claude conversations">
            <span className="font-mono text-label">~/.claude/projects</span>
          </Row>
          <Row label="Where sessions run">
            <span className="text-muted">Each in its own git worktree</span>
          </Row>
          <Row label="Licenses">
            <span className="text-muted">Listed in THIRD-PARTY-NOTICES.md, shipped with the app</span>
          </Row>
        </Rows>
      </Panel>
    </>
  );
}

function Content({
  section,
  claude,
  onResult,
  onSection,
}: {
  section: SettingsSection;
  claude: ClaudeResult;
  onResult: (result: ClaudeResult) => void;
  onSection: (section: SettingsSection) => void;
}) {
  if (section === "general") {
    return (
      <Section title="General" description="How Factory looks and how new sessions start.">
        <Panel title="Appearance">
          <div className="flex flex-col gap-4 px-4 py-4">
            <div className="flex flex-col gap-2">
              <ThemeChoice />
              <span className="text-label text-muted">System follows the {isMac ? "macOS" : "Windows"} light or dark setting</span>
            </div>
            <span className="text-label font-medium text-muted">Color</span>
            <PaletteChoice />
          </div>
        </Panel>
        <NewSessionRows />
      </Section>
    );
  }
  if (section === "projects") return <ProjectsSettings />;
  if (section === "factory") return <FactorySettings />;
  if (section === "accounts" || section === "statistics") return <AccountsSettings tab={section} onTab={onSection} />;
  if (section === "kit") return <KitSettings />;
  if (section === "about") return <AboutSettings claude={claude} onResult={onResult} />;
  return null;
}

const ACCOUNTS_TABS = [
  { id: "accounts", label: "Accounts" },
  { id: "statistics", label: "Statistics" },
] as const;

function AccountsSettings({ tab, onTab }: { tab: (typeof ACCOUNTS_TABS)[number]["id"]; onTab: (tab: (typeof ACCOUNTS_TABS)[number]["id"]) => void }) {
  return (
    <Section title="Accounts" description="Your Claude accounts, their limits and which projects use which." wide>
      <SectionTabs label="Accounts" tabs={[...ACCOUNTS_TABS]} value={tab} onChange={onTab}>
        {tab === "accounts" ? (
          <div className="flex flex-col gap-5">
            <Suspense fallback={null}>
              <UsagePage />
            </Suspense>
            <UsageRows />
          </div>
        ) : (
          <StatisticsTab />
        )}
      </SectionTabs>
    </Section>
  );
}

const ABOUT_TABS = [
  { id: "about", label: "About" },
  { id: "claude", label: "Claude CLI" },
  { id: "permissions", label: "Permission log" },
] as const;

function AboutSettings({ claude, onResult }: { claude: ClaudeResult; onResult: (result: ClaudeResult) => void }) {
  const [tab, setTab] = useState<(typeof ABOUT_TABS)[number]["id"]>("about");
  return (
    <Section title="About" description="Factory runs Claude Code sessions in their own git worktrees.">
      <SectionTabs label="About" tabs={[...ABOUT_TABS]} value={tab} onChange={setTab}>
        {tab === "about" ? (
          <div className="flex flex-col gap-4">
            <AboutRows claude={claude} />
          </div>
        ) : tab === "claude" ? (
          <Part title="Claude CLI" description="The command line tool every session runs through.">
            <ClaudeRows claude={claude} onResult={onResult} />
          </Part>
        ) : (
          <Part title="Permission log" description="Every permission you answered, per project. Kept on this computer only.">
            <Suspense fallback={null}>
              <PermissionLog />
            </Suspense>
          </Part>
        )}
      </SectionTabs>
    </Section>
  );
}

function Part({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-4">
      <div className="flex flex-col gap-0.5">
        <h3 className="text-title font-medium text-ink">{title}</h3>
        <p className="text-label text-pretty text-muted">{description}</p>
      </div>
      {children}
    </section>
  );
}

let statsProject = "";

function StatisticsTab() {
  const [project, setProject] = useState(statsProject);
  const pick = (path: string) => {
    statsProject = path;
    setProject(path);
  };
  return (
    <Suspense fallback={null}>
      <StatsTab key={project} project={project} onProject={pick} />
    </Suspense>
  );
}

export function SettingsPage({ claude, section, onSection = () => {} }: { claude: ClaudeResult; section: SettingsSection; onSection?: (section: SettingsSection) => void }) {
  const [rechecked, setRechecked] = useState<ClaudeResult | null>(null);
  return (
    <div key={section === "statistics" ? "accounts" : section} data-enter className={cn("relative min-h-0 min-w-0 flex-1 overflow-y-auto", section === "kit" && "flex flex-col")}>
      <div className={cn("w-full px-8 pb-5 pt-5", section === "kit" && "flex min-h-0 flex-1 flex-col pb-6")}>
        <Content section={section} claude={rechecked ?? claude} onResult={setRechecked} onSection={onSection} />
      </div>
    </div>
  );
}
