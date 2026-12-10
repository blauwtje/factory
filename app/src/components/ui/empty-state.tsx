import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type EmptyStateProps = {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
};

export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-start gap-2 rounded-xl border border-edge bg-raised/50 p-5 text-left", className)}>
      {Icon && (
        <span className="flex size-8 items-center justify-center rounded-lg bg-active text-muted">
          <Icon className="size-4" aria-hidden />
        </span>
      )}
      <div className="flex flex-col gap-0.5">
        <p className="text-body font-medium text-ink">{title}</p>
        {description && <p className="text-label text-pretty text-muted">{description}</p>}
      </div>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}
