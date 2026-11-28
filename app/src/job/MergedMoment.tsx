import { motion, useReducedMotion } from "motion/react";
import { Button } from "@/components/ui/button";
import { duration, ease } from "@/lib/motion";

export const mergedLines = ["Merged. Nice one.", "Merged. That one is done.", "Merged. Clean finish.", "Merged. Time for a breather.", "Merged. One less thing to hold."];

function lineFor(id: string) {
  const sum = [...id].reduce((total, char) => total + char.charCodeAt(0), 0);
  return mergedLines[id ? sum % mergedLines.length : 0];
}

export function MergedMoment({ id, title, commit, onNew, onHome }: { id: string; title: string; commit?: string; onNew: () => void; onHome: () => void }) {
  const still = useReducedMotion();
  return (
    <section aria-label="Merged" className="chat-column flex flex-col items-center gap-3 py-8 text-center">
      <svg aria-hidden viewBox="0 0 24 24" className="size-10 text-done" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" className="opacity-30" />
        <motion.path d="M7.5 12.5l3 3 6-6.5" initial={still ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: duration.toast, ease: ease.out }} />
      </svg>
      <h2 className="text-title font-medium text-ink">{lineFor(id)}</h2>
      <p className="text-label text-muted">{title}</p>
      {commit && <code className="rounded-md bg-active px-2 py-0.5 font-mono text-caption text-muted">{commit}</code>}
      <div className="mt-2 flex items-center gap-2">
        <Button variant="secondary" onClick={onNew}>Start the next one</Button>
        <Button variant="ghost" onClick={onHome}>
          Back to Home
        </Button>
      </div>
    </section>
  );
}
