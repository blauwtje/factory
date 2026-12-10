import { lazy, Suspense, useState } from "react";
import { guardLeave } from "@/customize/guard";
import { loadCustomizePage } from "@/shell/pages";
import { sectionsOf } from "@/shell/SettingsNav";
import type { SettingsSection } from "@/shell/types";
import { SectionTabs } from "./parts";

const CustomizePage = lazy(loadCustomizePage);

export function KitSettings() {
  const [tab, setTab] = useState<SettingsSection>("overview");
  const [project, setProject] = useState("");
  const open = (next: SettingsSection) => guardLeave(() => setTab(next));
  return (
    <SectionTabs label="Kit" tabs={sectionsOf("customize")} value={tab} onChange={open}>
      <Suspense fallback={null}>
        <CustomizePage section={tab} project={project} onProject={setProject} onSection={open} />
      </Suspense>
    </SectionTabs>
  );
}
