import { useEffect, useRef, useState, type ClipboardEvent, type Dispatch, type RefObject, type SetStateAction } from "react";
import { toast } from "sonner";
import { AttachmentChips, useAttachments, withAttachments } from "@/components/ai/attachments";
import { ComposerMenu } from "@/components/ai/composer-menu";
import { insertAtCursor, PromptInput, PromptInputFooter, PromptInputSubmit, PromptInputTextarea, PromptInputTools } from "@/components/ai/prompt-input";
import { Button } from "@/components/ui/button";
import { parseGithubUrl, withGithubLinks, type GithubLink } from "@/chat/github";
import { GithubChips } from "@/chat/GithubChip";
import { SlashMenu, useSlashMenu } from "@/chat/SlashMenu";
import { createJob, listProjects, projectAccounts, setProjectAccount, type InterfaceMode, type NewJob, type RecentProject } from "@/ipc";
import { useDefaultInterface, usePref } from "@/lib/prefs";
import { useLeadItems } from "@/new-job/lead";
import { OnboardingFlow, useFirstRun } from "@/onboarding/OnboardingFlow";
import { folderAccountId } from "@/usage/folderRules";
import { accountFor, useAccounts } from "@/usage/useAccounts";
import { DictateButton } from "@/voice/DictateButton";
import { ProjectNotice } from "./ProjectNotice";
import { ProjectPicker } from "./ProjectPicker";
import { Segmented } from "./Segmented";
import { dayPart } from "./greeting";
import type { ProjectSummary } from "./types";

type Props = {
  projects: ProjectSummary[];
  compose: Compose;
  initialProject?: string;
  onCreated: (id: string) => void;
};

export type Compose = { key: number; project_path?: string };

type Kind = "normal" | "factory";

const PROMPT = "What should we build?";

const PLACEHOLDER: Record<InterfaceMode | "factory", string> = {
  chat: PROMPT,
  cli: "Give Claude a first prompt",
  factory: "Describe what you want built, fixed, or refactored…",
};

type StartBoxProps = {
  kind: Kind;
  face: InterfaceMode;
  prompt: string;
  onPrompt: Dispatch<SetStateAction<string>>;
  projectPath: string;
  textarea: RefObject<HTMLTextAreaElement | null>;
  onCreated: Props["onCreated"];
};

function StartBox({ kind, face, prompt, onPrompt, projectPath, textarea, onCreated }: StartBoxProps) {
  const [leadModel] = usePref("leadModel", "");
  const [leadEffort] = usePref("leadEffort", "");
  const [factoryModel] = usePref("factoryModel", "");
  const [factoryEffort] = usePref("factoryEffort", "");
  const [requirePlanApproval] = usePref("requirePlanApproval", true);
  const [autoMerge] = usePref("autoMerge", false);
  const [model, setModel] = useState(leadModel);
  const [effort, setEffort] = useState(leadEffort);
  const [permissionMode, setPermissionMode] = usePref("leadPermissionMode", "");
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
  const canStart = projectPath !== "" && !busy;
  const ready = canStart && (prompt.trim() !== "" || links.length > 0);
  const factory = kind === "factory";
  const cli = !factory && face === "cli";

  useEffect(() => {
    if (!projectPath) return;
    void projectAccounts().then((map) => setRemembered({ projectPath, id: folderAccountId(map ?? {}, projectPath) }));
  }, [projectPath]);

  const factoryJob = (): Partial<NewJob> => ({ mode: "auto", view: "chat", require_plan_approval: requirePlanApproval, auto_merge: autoMerge, ...(factoryModel && { model: factoryModel }), ...(factoryEffort && { effort: factoryEffort }) });
  const normalJob = (): Partial<NewJob> => ({ mode: "solo", view: cli ? "terminal" : "chat", ...(model && { model }), ...(effort && { effort }), ...(permissionMode && { permission_mode: permissionMode }) });

  async function launch(job: Partial<NewJob>, text: string) {
    setBusy(true);
    try {
      const accountId = account && (pickedId !== null || projectAccount !== undefined) ? { account_id: account.id } : {};
      const { id, initialized } = await createJob({ project_path: projectPath, ...accountId, prompt: text, ...job });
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

  const typed = () => withAttachments(withGithubLinks(prompt, links), attachments.items);

  function submit() {
    if (ready) void launch(factory ? factoryJob() : normalJob(), typed());
  }

  function paste(event: ClipboardEvent<HTMLTextAreaElement>) {
    const link = parseGithubUrl(event.clipboardData.getData("text/plain"));
    if (!link) return attachments.paste(event);
    event.preventDefault();
    setLinks((current) => (current.some(({ url }) => url === link.url) ? current : [...current, link]));
  }

  const insert = (text: string) => onPrompt(insertAtCursor(textarea.current, text));

  return (
    <PromptInput ref={form} onSubmit={submit}>
      <AttachmentChips items={attachments.items} onRemove={attachments.remove} />
      <GithubChips links={links} onRemove={(url) => setLinks((current) => current.filter((link) => link.url !== url))} />
      {slash.open && <SlashMenu matches={slash.matches} selected={slash.selected} onPick={slash.pick} />}
      <PromptInputTextarea
        ref={textarea}
        autoFocus
        aria-label={PROMPT}
        placeholder={PLACEHOLDER[factory ? "factory" : face]}
        value={prompt}
        onChange={(event) => {
          onPrompt(event.target.value);
          slash.track(event.target);
        }}
        onSelect={(event) => slash.track(event.currentTarget)}
        onKeyDown={(event) => slash.keyDown(event)}
        {...slash.textareaProps}
        onPaste={paste}
        className={factory ? "min-h-40" : "min-h-16"}
      />
      <PromptInputFooter>
        <PromptInputTools>
          {!factory && (
            <ComposerMenu
              onAttach={attachments.pick}
              entries={slash.entries}
              onInsert={insert}
              model={{
                model,
                effort,
                models,
                efforts,
                onChange: (next) => {
                  setModel(next.model);
                  setEffort(next.effort);
                },
              }}
              permission={{ mode: permissionMode, onChange: setPermissionMode }}
              account={
                accounts && account
                  ? {
                      accounts,
                      account,
                      onPick: (id) => setPicked({ projectPath, id }),
                      forProject: pickedId !== null && pickedId !== projectAccount,
                      onUseForProject: () => {
                        if (!pickedId) return;
                        void setProjectAccount(projectPath, pickedId).then(() => setRemembered({ projectPath, id: pickedId }));
                      },
                    }
                  : undefined
              }
            />
          )}
        </PromptInputTools>
        <PromptInputTools className="gap-1.5">
          <DictateButton onText={insert} />
          {factory && (
            <Button type="submit" variant="primary" size="sm" disabled={!ready}>
              Start Factory
            </Button>
          )}
          {cli && (
            <>
              <Button type="button" variant="ghost" size="sm" disabled={!canStart} onClick={() => void launch({ mode: "solo", view: "shell" }, "")}>
                Open terminal
              </Button>
              <Button type="button" variant="primary" size="sm" disabled={!ready} onClick={() => void launch(normalJob(), typed())}>
                Start Claude
              </Button>
            </>
          )}
          {!factory && !cli && <PromptInputSubmit variant="primary" disabled={!ready} />}
        </PromptInputTools>
      </PromptInputFooter>
    </PromptInput>
  );
}

function Desk({ initialPath, onCreated }: Pick<Props, "onCreated"> & { initialPath?: string }) {
  const [prompt, setPrompt] = useState("");
  const [projectPath, setProjectPath] = useState(initialPath ?? "");
  const [known, setKnown] = useState<RecentProject[]>([]);
  const [kind, setKind] = useState<Kind>("normal");
  const [defaultInterface] = useDefaultInterface();
  const textarea = useRef<HTMLTextAreaElement>(null);
  const face = known.find((project) => project.path === projectPath)?.interface_mode ?? defaultInterface;

  useEffect(() => {
    void listProjects().then((list) => {
      setKnown(list);
      setProjectPath((current) => current || list[0]?.path || "");
    });
  }, [projectPath]);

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
          <Segmented
            label="Work mode"
            segments={[
              { value: "normal", label: `Normal · ${face === "cli" ? "CLI" : "Chat"}`, title: "Work with Claude Code directly" },
              { value: "factory", label: "Factory", title: "Agents plan, build, review and merge for you" },
            ]}
            value={kind}
            onChange={(next) => {
              setKind(next);
              textarea.current?.focus();
            }}
          />
          <StartBox kind={kind} face={face} prompt={prompt} onPrompt={setPrompt} projectPath={projectPath} textarea={textarea} onCreated={onCreated} />
          {projectPath && <ProjectNotice path={projectPath} />}
        </div>
      </div>
    </div>
  );
}

export function Home({ projects, compose, initialProject, onCreated }: Props) {
  const { firstRun, finish } = useFirstRun(projects.length > 0);
  const [chosen, setChosen] = useState<string>();
  if (firstRun === null) return null;
  if (firstRun)
    return (
      <OnboardingFlow
        onFinish={(projectPath) => {
          setChosen(projectPath);
          finish();
        }}
      />
    );
  return <Desk key={compose.key} initialPath={chosen ?? initialProject ?? compose.project_path} onCreated={onCreated} />;
}
