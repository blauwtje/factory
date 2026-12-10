import { useEffect, useRef, useState, type ClipboardEvent, type Dispatch, type ReactNode, type RefObject, type SetStateAction } from "react";
import { toast } from "sonner";
import { AttachmentChips, useAttachments, withAttachments } from "@/components/ai/attachments";
import { ModelMenu } from "@/components/ai/model-menu";
import { insertAtCursor, PromptInput, PromptInputFooter, PromptInputSubmit, PromptInputTextarea, PromptInputTools } from "@/components/ai/prompt-input";
import { Card } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { parseGithubUrl, withGithubLinks, type GithubLink } from "@/chat/github";
import { AddMenu } from "@/chat/AddMenu";
import { GithubChips } from "@/chat/GithubChip";
import { SlashMenu, useSlashMenu } from "@/chat/SlashMenu";
import { createJob, listProjects, projectAccounts, setProjectAccount } from "@/ipc";
import { PermissionMenu } from "@/job/AgentControls";
import { usePref } from "@/lib/prefs";
import { useLeadItems } from "@/new-job/lead";
import { AccountChip } from "@/usage/AccountChip";
import { folderAccountId } from "@/usage/folderRules";
import { accountFor, useAccounts } from "@/usage/useAccounts";
import { DictateButton } from "@/voice/DictateButton";
import { JOB_OF_MODE } from "./ModeSwitch";
import { ProjectNotice } from "./ProjectNotice";
import { ProjectPicker } from "./ProjectPicker";
import { dayPart } from "./greeting";
import type { ProjectSummary } from "./types";

type Props = {
  projects: ProjectSummary[];
  compose: Compose;
  onCreated: (id: string) => void;
};

export type Compose = { key: number; project_path?: string };

const PROMPT = "What should we build?";

const STEPS = [
  { title: "Plan", text: "The Orchestrator reads the project and writes a plan for you to approve." },
  { title: "Build", text: "Agents work in their own git worktree and branch, so your checkout stays as it is." },
  { title: "Merge", text: "Review the changes, then merge the branch back into your project." },
];

type StartBoxProps = {
  prompt: string;
  onPrompt: Dispatch<SetStateAction<string>>;
  projectPath: string;
  textarea: RefObject<HTMLTextAreaElement | null>;
  onCreated: Props["onCreated"];
};

function StartBox({ prompt, onPrompt, projectPath, textarea, onCreated }: StartBoxProps) {
  const [leadModel] = usePref("leadModel", "");
  const [leadEffort] = usePref("leadEffort", "");
  const [model, setModel] = useState(leadModel);
  const [effort, setEffort] = useState(leadEffort);
  const [permissionMode, setPermissionMode] = usePref("leadPermissionMode", "");
  const [workMode] = usePref("defaultMode", "orchestrator");
  const { models, efforts } = useLeadItems();
  const form = useRef<HTMLFormElement>(null);
  const attachments = useAttachments(form);
  const [busy, setBusy] = useState(false);
  const accounts = useAccounts();
  const [remembered, setRemembered] = useState<{ projectPath: string; id: string | null } | null>(null);
  const projectAccount = remembered?.projectPath === projectPath ? remembered.id : undefined;
  const [picked, setPicked] = useState<{ projectPath: string; id: string } | null>(null);
  const pickedId = picked?.projectPath === projectPath ? picked.id : null;
  const account = accounts && accountFor(accounts, pickedId ?? projectAccount);
  const [links, setLinks] = useState<GithubLink[]>([]);
  const slash = useSlashMenu(prompt, onPrompt, textarea, projectPath);
  const ready = (prompt.trim() !== "" || links.length > 0) && projectPath !== "" && !busy;

  useEffect(() => {
    if (!projectPath) return;
    void projectAccounts().then((map) => setRemembered({ projectPath, id: folderAccountId(map ?? {}, projectPath) }));
  }, [projectPath]);

  async function submit() {
    if (!ready) return;
    setBusy(true);
    try {
      const { id, initialized } = await createJob({ project_path: projectPath, ...(account && (pickedId !== null || projectAccount !== undefined) && { account_id: account.id }), prompt: withAttachments(withGithubLinks(prompt, links), attachments.items), ...JOB_OF_MODE[workMode], ...(model && { model }), ...(effort && { effort }), ...(permissionMode && { permission_mode: permissionMode }) });
      if (initialized) toast.info("Set up git in this folder", { description: "Added an empty first commit so sessions can use a worktree. Your files were not committed." });
      onPrompt("");
      setLinks([]);
      attachments.clear();
      onCreated(id);
    } catch (error) {
      toast.error("Could not start the session", { description: String(error) });
    } finally {
      setBusy(false);
    }
  }

  function paste(event: ClipboardEvent<HTMLTextAreaElement>) {
    const link = parseGithubUrl(event.clipboardData.getData("text/plain"));
    if (!link) return attachments.paste(event);
    event.preventDefault();
    setLinks((current) => (current.some(({ url }) => url === link.url) ? current : [...current, link]));
  }

  return (
    <PromptInput ref={form} onSubmit={submit}>
      <AttachmentChips items={attachments.items} onRemove={attachments.remove} />
      <GithubChips links={links} onRemove={(url) => setLinks((current) => current.filter((link) => link.url !== url))} />
      {slash.open && <SlashMenu matches={slash.matches} selected={slash.selected} onPick={slash.pick} />}
      <PromptInputTextarea
        ref={textarea}
        autoFocus
        aria-label={PROMPT}
        placeholder={PROMPT}
        value={prompt}
        onChange={(event) => {
          onPrompt(event.target.value);
          slash.track(event.target);
        }}
        onSelect={(event) => slash.track(event.currentTarget)}
        onKeyDown={(event) => slash.keyDown(event)}
        {...slash.textareaProps}
        onPaste={paste}
        className="min-h-28"
      />
      <PromptInputFooter>
        <PromptInputTools>
          <AddMenu entries={slash.entries} onAttach={attachments.pick} onInsert={(text) => onPrompt(insertAtCursor(textarea.current, text))} />
          <Tooltip>
            <TooltipTrigger render={<span className="inline-flex" />}>
              <ModelMenu
                header="Orchestrator"
                model={model}
                effort={effort}
                models={models}
                efforts={efforts}
                onChange={(next) => {
                  setModel(next.model);
                  setEffort(next.effort);
                }}
              />
            </TooltipTrigger>
            <TooltipContent>Model and effort of the Orchestrator. Subagents get theirs from the Agents settings.</TooltipContent>
          </Tooltip>
        </PromptInputTools>
        <PromptInputTools className="gap-1.5">
          {accounts && account && (
            <AccountChip
              accounts={accounts}
              account={account}
              onPick={(id) => setPicked({ projectPath, id })}
              forProject={pickedId !== null && pickedId !== projectAccount}
              onUseForProject={() => {
                if (!pickedId) return;
                void setProjectAccount(projectPath, pickedId).then(() => setRemembered({ projectPath, id: pickedId }));
              }}
            />
          )}
          <PermissionMenu mode={permissionMode} title="Permissions · new sessions" onChange={setPermissionMode} />
          <DictateButton onText={(text) => onPrompt(insertAtCursor(textarea.current, text))} />
          <PromptInputSubmit variant="primary" disabled={!ready} />
        </PromptInputTools>
      </PromptInputFooter>
    </PromptInput>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-2">
      <h2 className="px-1 text-label font-medium text-muted">{title}</h2>
      {children}
    </section>
  );
}

function Steps() {
  return (
    <Section title="How a session runs">
      <ol className="grid gap-3 @3xl:grid-cols-3">
        {STEPS.map(({ title, text }) => (
          <Card key={title} className="flex flex-col gap-1.5 p-4" render={<li />}>
            <span className="text-body font-medium text-ink">{title}</span>
            <span className="text-label text-pretty text-muted">{text}</span>
          </Card>
        ))}
      </ol>
    </Section>
  );
}

function Desk({ projects, initialPath, onCreated }: Omit<Props, "compose"> & { initialPath?: string }) {
  const [prompt, setPrompt] = useState("");
  const [projectPath, setProjectPath] = useState(initialPath ?? "");
  const textarea = useRef<HTMLTextAreaElement>(null);
  const hasSessions = projects.some((project) => project.sessions.length > 0);

  useEffect(() => {
    void listProjects().then((recent) => setProjectPath((current) => current || recent[0]?.path || ""));
  }, []);

  return (
    <div className="@container h-full overflow-y-auto">
      <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col justify-center gap-5 px-8 py-10">
        <div className="flex min-w-0 flex-col gap-4">
          <h1 className="flex flex-wrap items-center gap-x-2 gap-y-1 text-heading font-normal text-muted">
            <span>
              {dayPart()}
              {projectPath ? "," : "."}
            </span>{" "}
            <ProjectPicker value={projectPath} onChange={setProjectPath} />{" "}
            <span>{projectPath ? "is on the bench." : "to start."}</span>
          </h1>
          <StartBox prompt={prompt} onPrompt={setPrompt} projectPath={projectPath} textarea={textarea} onCreated={onCreated} />
          {projectPath && <ProjectNotice path={projectPath} />}
          {!hasSessions && (
            <div className="pt-4">
              <Steps />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function Home({ compose, ...rest }: Props) {
  return <Desk key={compose.key} initialPath={compose.project_path} {...rest} />;
}
