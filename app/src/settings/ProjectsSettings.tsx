import { open } from "@tauri-apps/plugin-dialog";
import { FolderPlus, X } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { addProject, listProjects, removeProject, setProjectInterface, type InterfaceMode, type RecentProject } from "@/ipc";
import { ProjectAvatar } from "@/shell/brand";
import { Section } from "./parts";

export const interfaceLock = (where: string) => `Close active sessions in ${where} to switch between Chat and CLI`;

const INHERIT = "inherit";
const INTERFACES = [
  { value: INHERIT, label: "Inherit default" },
  { value: "chat", label: "Chat" },
  { value: "cli", label: "CLI" },
];

function ProjectRow({ project, onChanged }: { project: RecentProject; onChanged: () => void }) {
  const lockId = useId();
  const choose = (value: string | null) => {
    if (!value) return;
    const mode = value === INHERIT ? null : (value as InterfaceMode);
    setProjectInterface(project.path, mode).then(onChanged, (reason) => {
      toast.error("Could not change the interface", { description: String(reason) });
      onChanged();
    });
  };
  const remove = () =>
    removeProject(project.path).then(onChanged, (reason) => toast.error("Could not remove the project", { description: String(reason) }));
  return (
    <li className="flex min-h-14 items-center gap-3 px-4 py-2.5">
      <ProjectAvatar name={project.name} className="size-7 shrink-0 rounded-md" />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-body font-medium text-ink">{project.name}</span>
        <span className="truncate font-mono text-caption text-faint">{project.path}</span>
        <span className="text-label text-muted">{project.is_git ? "Git repository" : "Folder without git"}</span>
        {project.busy && (
          <span id={lockId} className="text-label text-pretty text-muted">
            {interfaceLock("this project")}
          </span>
        )}
      </div>
      <Select items={INTERFACES} value={project.interface_mode ?? INHERIT} onValueChange={choose} disabled={project.busy}>
        <SelectTrigger aria-label={`Interface for ${project.name}`} aria-describedby={project.busy ? lockId : undefined} size="sm" className="min-w-36">
          <SelectValue />
        </SelectTrigger>
        <SelectContent align="end">
          {INTERFACES.map(({ value, label }) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Tooltip>
        <TooltipTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Remove ${project.name}`} onClick={() => void remove()} />}>
          <X />
        </TooltipTrigger>
        <TooltipContent>Remove from Factory. The folder and its sessions stay.</TooltipContent>
      </Tooltip>
    </li>
  );
}

export function ProjectsSettings() {
  const [projects, setProjects] = useState<RecentProject[]>();
  const reload = () => void listProjects().then(setProjects, (reason) => toast.error("Could not load the projects", { description: String(reason) }));

  useEffect(reload, []);

  async function add() {
    const folder = await open({ directory: true });
    if (!folder) return;
    await addProject(folder).then(reload, (reason) => toast.error("Could not add the project", { description: String(reason) }));
  }

  const addButton = (
    <Button variant="outline" size="sm" onClick={() => void add()}>
      <FolderPlus aria-hidden />
      Add project…
    </Button>
  );
  return (
    <Section title="Projects" description="The folders Factory works in. Each project can use Chat or CLI instead of the default." aside={addButton}>
      {projects?.length === 0 && <EmptyState title="No projects yet" description="Add a folder to start sessions in it." />}
      {projects && projects.length > 0 && (
        <Card className="overflow-hidden p-0">
          <ul className="divide-y divide-rule">
            {projects.map((project) => (
              <ProjectRow key={project.path} project={project} onChanged={reload} />
            ))}
          </ul>
        </Card>
      )}
    </Section>
  );
}
