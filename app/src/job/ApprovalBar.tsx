import { Card } from "@/components/ui/card";

export function ApprovalBar() {
  return (
    <Card variant="tinted" tone="approval" className="mb-2 flex items-center gap-3 px-4 py-2.5" render={<section aria-label="Plan approval" />}>
      <p className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2 text-label">
        <span className="font-medium text-approval-ink">Plan ready for approval</span>
        <span className="text-muted">Approve it above, or reply below: typing a message asks for changes.</span>
      </p>
    </Card>
  );
}
