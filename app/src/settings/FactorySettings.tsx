import { ModelMenu } from "@/components/ai/model-menu";
import { usePref } from "@/lib/prefs";
import { useLeadItems } from "@/new-job/lead";
import { Panel, PrefSwitch, SettingRow, Section } from "./parts";

export function FactorySettings() {
  const [requirePlanApproval] = usePref("requirePlanApproval", true);
  const [autoMerge] = usePref("autoMerge", false);
  const [confirmMerge] = usePref("confirmMerge", true);
  const [model, setModel] = usePref("factoryModel", "");
  const [effort, setEffort] = usePref("factoryEffort", "");
  const { models, efforts } = useLeadItems();
  return (
    <Section title="Factory" description="How Factory sessions plan, build and merge. Changes apply to new sessions.">
      <Panel title="Plan and merge">
        <div className="divide-y divide-rule">
          <SettingRow label="Require plan approval before building" description="The lead waits for you to approve its plan. Off, it builds right away." value={requirePlanApproval}>
            <PrefSwitch prefKey="requirePlanApproval" label="Require plan approval before building" fallback />
          </SettingRow>
          <SettingRow label="Auto-merge when finished" description="A finished session that merges cleanly merges on its own. Auto-merge never asks first." value={autoMerge}>
            <PrefSwitch prefKey="autoMerge" label="Auto-merge when finished" fallback={false} />
          </SettingRow>
          <SettingRow label="Confirm before merging" description="Asks before a merge you start yourself." value={confirmMerge}>
            <PrefSwitch prefKey="confirmMerge" label="Confirm before merging" fallback />
          </SettingRow>
        </div>
      </Panel>
      <Panel title="Lead agent">
        <SettingRow label="Model" description="The model and effort the lead of a new Factory session starts on." value={`${model} ${effort}`}>
          <ModelMenu
            header="Factory lead"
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
      </Panel>
    </Section>
  );
}
