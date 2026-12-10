import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Card, cardVariants } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { duration, ease } from "@/lib/motion";
import { usePref } from "@/lib/prefs";
import { cn } from "@/lib/utils";

export const cardClass = cardVariants({ className: "p-4" });

type SectionProps = { title: string; description: string; wide?: boolean; fill?: boolean; aside?: ReactNode; children: ReactNode };

export function Section({ title, description, wide, fill, aside, children }: SectionProps) {
  return (
    <section aria-label={title} className={cn("flex w-full flex-col gap-5", fill ? "min-h-0 flex-1" : wide ? "max-w-[960px]" : "max-w-[720px]")}>
      <PageHeader title={title} description={description} aside={aside} />
      <div className={cn("flex flex-col gap-5", fill && "min-h-0 flex-1")}>{children}</div>
    </section>
  );
}

export function Panel({ title, description, children, className }: { title: string; description?: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="flex flex-col gap-0.5 px-1">
        <h4 className="text-body font-medium text-ink">{title}</h4>
        {description && <p className="text-label text-pretty text-muted">{description}</p>}
      </div>
      <Card className="overflow-hidden p-0">{children}</Card>
    </div>
  );
}

export function Rows({ children }: { children: ReactNode }) {
  return <dl className="divide-y divide-rule">{children}</dl>;
}

export function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-12 items-center gap-4 px-4 py-3">
      <dt className="min-w-0 flex-1 text-body text-ink">{label}</dt>
      <dd className="flex min-w-0 max-w-[70%] items-center justify-end gap-2 text-body text-ink">{children}</dd>
    </div>
  );
}

function useSaved(value: unknown) {
  const [saved, setSaved] = useState(false);
  const previous = useRef(value);
  useEffect(() => {
    if (previous.current === value) return;
    previous.current = value;
    setSaved(true);
    const timer = setTimeout(() => setSaved(false), 1400);
    return () => clearTimeout(timer);
  }, [value]);
  return saved;
}

export function SavedNote({ value }: { value: unknown }) {
  const saved = useSaved(value);
  return (
    <span role="status" aria-live="polite" className="text-caption text-faint">
      <AnimatePresence>
        {saved && (
          <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: duration.press, ease: ease.out } }} transition={{ duration: duration.press, ease: ease.out }}>
            Saved
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

export function SectionTabs<T extends string>({ label, tabs, value, onChange, children }: { label: string; tabs: { id: T; label: string }[]; value: T; onChange: (next: T) => void; children: ReactNode }) {
  return (
    <Tabs value={value} onValueChange={(next: T) => onChange(next)} className="min-h-0 flex-1 gap-5">
      <TabsList variant="line" aria-label={label}>
        {tabs.map(({ id, label: name }) => (
          <TabsTrigger key={id} value={id}>
            {name}
          </TabsTrigger>
        ))}
      </TabsList>
      <TabsContent value={value} className="flex min-h-0 flex-col">
        {children}
      </TabsContent>
    </Tabs>
  );
}

type BooleanPref = "confirmMerge" | "showUsage" | "requirePlanApproval" | "autoMerge";

export function PrefSwitch({ prefKey, label, fallback }: { prefKey: BooleanPref; label: string; fallback: boolean }) {
  const [on, setOn] = usePref(prefKey, fallback);
  return <Switch aria-label={label} checked={on} onCheckedChange={setOn} />;
}

export function SettingRow({ label, description, descriptionId, value, children }: { label: ReactNode; description: string; descriptionId?: string; value: unknown; children: ReactNode }) {
  return (
    <div className="flex min-h-13 items-center gap-4 px-4 py-2.5">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-body text-ink">{label}</span>
        <span id={descriptionId} className="text-label text-pretty text-muted">{description}</span>
      </div>
      <SavedNote value={value} />
      <div className="flex shrink-0 items-center justify-end gap-2">{children}</div>
    </div>
  );
}
