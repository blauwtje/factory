import { Blocks, Bot, Brain, ChartColumn, CircleUser, Factory, Folders, Info, LayoutDashboard, Package, Puzzle, ScrollText, Server, SlidersHorizontal, SquarePen, Webhook, type LucideIcon } from "lucide-react";
import type { MouseEvent } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { NavList } from "./Sidebar";
import type { SettingsSection } from "./types";

export type SectionGroup = "settings" | "customize";

export const NAV_LABELS: Record<SectionGroup, string> = { settings: "Settings", customize: "Customize" };

export const SECTIONS: { id: SettingsSection; label: string; icon: LucideIcon; group: SectionGroup; parent?: SettingsSection }[] = [
  { id: "general", label: "General", icon: SlidersHorizontal, group: "settings" },
  { id: "projects", label: "Projects", icon: Folders, group: "settings" },
  { id: "factory", label: "Factory", icon: Factory, group: "settings" },
  { id: "accounts", label: "Accounts", icon: CircleUser, group: "settings" },
  { id: "statistics", label: "Statistics", icon: ChartColumn, group: "settings", parent: "accounts" },
  { id: "kit", label: "Kit", icon: Package, group: "settings" },
  { id: "about", label: "About", icon: Info, group: "settings" },
  { id: "overview", label: "Overview", icon: LayoutDashboard, group: "customize" },
  { id: "plugins", label: "Plugins", icon: Puzzle, group: "customize" },
  { id: "skills", label: "Skills", icon: Blocks, group: "customize" },
  { id: "agents", label: "Agents", icon: Bot, group: "customize" },
  { id: "mcp", label: "MCP servers", icon: Server, group: "customize" },
  { id: "hooks", label: "Hooks", icon: Webhook, group: "customize" },
  { id: "rules", label: "Rules", icon: ScrollText, group: "customize" },
  { id: "memory", label: "Memory", icon: Brain, group: "customize" },
];

export const sectionsOf = (group: SectionGroup) => SECTIONS.filter((entry) => entry.group === group && !entry.parent);

export const parentOf = (section: SettingsSection) => SECTIONS.find((entry) => entry.id === section)?.parent ?? section;


type Props = {
  group: SectionGroup;
  section: SettingsSection;
  onSection: (section: SettingsSection) => void;
  onNew: (event: MouseEvent<HTMLButtonElement>) => void;
};

export function SettingsNav({ group, section, onSection, onNew }: Props) {
  const actions = sectionsOf(group).map(({ id, label, icon }) => ({ label, icon, onClick: () => onSection(id), active: id === parentOf(section) }));
  return (
    <ScrollArea className="flex-1">
      <nav aria-label={NAV_LABELS[group]} className="flex flex-col">
        <NavList actions={[{ label: "New", icon: SquarePen, onClick: onNew }, ...actions]} />
      </nav>
    </ScrollArea>
  );
}
