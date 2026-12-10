import { useEffect, useState } from "react";
import { Check, CircleDashed, CircleDot, GitMerge, GitPullRequest, GitPullRequestClosed, GitPullRequestDraft, X, type LucideIcon } from "lucide-react";
import { openUrl } from "@tauri-apps/plugin-opener";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { jobLinks, onAgentEvent, type JobLinks, type PullRequest } from "@/ipc";
import { cached, fetchCached } from "@/lib/cache";

const STATES: Record<PullRequest["state"], { icon: LucideIcon; ink: string; word: string }> = {
  open: { icon: GitPullRequest, ink: "text-running", word: "Open" },
  draft: { icon: GitPullRequestDraft, ink: "text-faint", word: "Draft" },
  merged: { icon: GitMerge, ink: "text-done", word: "Merged" },
  closed: { icon: GitPullRequestClosed, ink: "text-failed", word: "Closed" },
};

const CHECKS: Record<NonNullable<PullRequest["checks"]>, { icon: LucideIcon; ink: string; word: string }> = {
  passing: { icon: Check, ink: "text-done", word: "Checks passing" },
  failing: { icon: X, ink: "text-failed", word: "Checks failing" },
  pending: { icon: CircleDashed, ink: "text-running", word: "Checks running" },
};

const open = (url: string) => () => void openUrl(url).catch(() => undefined);

export function useJobLinks(jobId: string) {
  const key = `links:${jobId}`;
  const [links, setLinks] = useState<JobLinks | undefined>(() => cached(key));
  useEffect(() => {
    const load = () => fetchCached(key, () => jobLinks(jobId)).then(setLinks, () => undefined);
    load();
    window.addEventListener("focus", load);
    const stop = onAgentEvent(({ event }) => "Result" in event && load());
    return () => {
      window.removeEventListener("focus", load);
      stop();
    };
  }, [jobId, key]);
  return links;
}

export function PullRequestMenuItem({ pullRequest }: { pullRequest: PullRequest }) {
  const state = STATES[pullRequest.state];
  const checks = pullRequest.checks && CHECKS[pullRequest.checks];
  return (
    <>
      <DropdownMenuItem onClick={open(pullRequest.url)} title={pullRequest.title}>
        <state.icon aria-hidden className={state.ink} />
        <span className="flex-1">Pull request #{pullRequest.number}</span>
        <span className="text-caption text-faint">{[state.word, checks?.word].filter(Boolean).join(", ")}</span>
      </DropdownMenuItem>
      {pullRequest.issues.map((issue) => (
        <DropdownMenuItem key={issue.number} onClick={open(issue.url)}>
          <CircleDot aria-hidden className="text-faint" />
          <span className="flex-1">Linked issue #{issue.number}</span>
        </DropdownMenuItem>
      ))}
    </>
  );
}
