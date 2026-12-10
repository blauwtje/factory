import { Ellipsis } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { SlashEntry, SlashGroup } from "@/chat/slash";
import type { Account } from "@/ipc";
import { usePermissionModes } from "@/job/AgentControls";
import { resolveChoice, storedChoice, type Choice } from "@/new-job/types";
import { PromptInputActionMenu, PromptInputActionMenuContent, PromptInputActionMenuItem } from "./prompt-input";

const INSERTS: { label: string; groups: SlashGroup[] }[] = [
  { label: "Skills", groups: ["Skills", "Commands"] },
  { label: "Agents", groups: ["Agents"] },
  { label: "Tools", groups: ["Tools"] },
];

export type ModelChoice = { model: string; effort: string; models: readonly Choice[]; efforts: readonly Choice[]; onChange: (next: { model: string; effort: string }) => void };
export type PermissionChoice = { mode: string; onChange: (mode: string) => void };
export type AccountChoice = { accounts: Account[]; account: Account; onPick: (id: string) => void; forProject: boolean; onUseForProject: () => void };

type Props = {
  onAttach: () => void;
  model?: ModelChoice;
  permission?: PermissionChoice;
  account?: AccountChoice;
  entries?: readonly SlashEntry[];
  onInsert?: (text: string) => void;
};

const labelIn = (items: readonly Choice[], value: string) => items.find((item) => item.value === value)?.label ?? (value || "Default");

function ModelSub({ model, effort, models, efforts, onChange }: ModelChoice) {
  const modelValue = resolveChoice(models, model);
  const effortValue = resolveChoice(efforts, effort);
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        Model
        <DropdownMenuShortcut>
          {labelIn(models, modelValue)} · {labelIn(efforts, effortValue)}
        </DropdownMenuShortcut>
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent className="min-w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Model</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={modelValue} onValueChange={(next) => onChange({ model: storedChoice(models, String(next)), effort })}>
            {models.map((item) => (
              <DropdownMenuRadioItem key={item.value} value={item.value} closeOnClick>
                {item.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>Effort</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={effortValue} onValueChange={(next) => onChange({ model, effort: storedChoice(efforts, String(next)) })}>
            {efforts.map((item) => (
              <DropdownMenuRadioItem key={item.value} value={item.value} closeOnClick>
                {item.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}

function PermissionSub({ mode, onChange }: PermissionChoice) {
  const { modes, current, labelOf } = usePermissionModes(mode);
  if (!modes.length) return null;
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        Permissions
        <DropdownMenuShortcut>{labelOf(current)}</DropdownMenuShortcut>
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent className="min-w-56">
        <DropdownMenuRadioGroup value={current} onValueChange={(next) => onChange(String(next))}>
          {modes.map((id) => (
            <DropdownMenuRadioItem key={id} value={id} closeOnClick>
              {labelOf(id)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}

function AccountSub({ accounts, account, onPick, forProject, onUseForProject }: AccountChoice) {
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        Account
        <DropdownMenuShortcut>{account.label.split("@")[0]}</DropdownMenuShortcut>
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent className="min-w-56">
        <DropdownMenuRadioGroup value={account.id} onValueChange={(next) => onPick(String(next))}>
          {accounts.map((item) => (
            <DropdownMenuRadioItem key={item.id} value={item.id} closeOnClick>
              {item.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        {forProject && (
          <>
            <DropdownMenuSeparator />
            <PromptInputActionMenuItem onClick={onUseForProject}>Use for this project</PromptInputActionMenuItem>
          </>
        )}
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}

function InsertSubs({ entries, onInsert }: { entries: readonly SlashEntry[]; onInsert: (text: string) => void }) {
  return INSERTS.map(({ label, groups }) => {
    const members = entries.filter((entry) => groups.includes(entry.group));
    return (
      <DropdownMenuSub key={label}>
        <DropdownMenuSubTrigger disabled={members.length === 0}>{label}</DropdownMenuSubTrigger>
        <DropdownMenuSubContent className="max-h-72 overflow-y-auto">
          {members.map((entry) => (
            <PromptInputActionMenuItem key={entry.id} onClick={() => onInsert(entry.insert)}>
              <span className="shrink-0 font-medium text-ink">{entry.label}</span>
              <span className="min-w-0 max-w-64 flex-1 truncate text-muted">{entry.description}</span>
              {entry.plugin && <Badge variant="outline">{entry.plugin}</Badge>}
            </PromptInputActionMenuItem>
          ))}
        </DropdownMenuSubContent>
      </DropdownMenuSub>
    );
  });
}

export function ComposerMenu({ onAttach, model, permission, account, entries, onInsert }: Props) {
  return (
    <PromptInputActionMenu>
      <DropdownMenuTrigger render={<Button type="button" variant="ghost" size="icon-sm" aria-label="More options" className="text-muted hover:text-ink" />}>
        <Ellipsis />
      </DropdownMenuTrigger>
      <PromptInputActionMenuContent align="start" side="top" className="min-w-56">
        {model && <ModelSub {...model} />}
        {permission && <PermissionSub {...permission} />}
        {account && account.accounts.length > 1 && <AccountSub {...account} />}
        <PromptInputActionMenuItem onClick={onAttach}>Attach file</PromptInputActionMenuItem>
        {entries && onInsert && (
          <>
            <DropdownMenuSeparator />
            <InsertSubs entries={entries} onInsert={onInsert} />
          </>
        )}
      </PromptInputActionMenuContent>
    </PromptInputActionMenu>
  );
}
