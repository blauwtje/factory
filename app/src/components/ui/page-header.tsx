import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type PageHeaderProps = {
  title: string;
  description?: string;
  aside?: ReactNode;
  className?: string;
};

export function PageHeader({ title, description, aside, className }: PageHeaderProps) {
  return (
    <div className={cn("flex flex-wrap items-start justify-between gap-x-6 gap-y-3", className)}>
      <div className="flex min-w-0 flex-1 basis-80 flex-col gap-1">
        <h3 className="text-heading font-semibold text-ink">{title}</h3>
        {description && <p className="text-body text-pretty text-muted">{description}</p>}
      </div>
      {aside && <div className="flex shrink-0 items-center gap-2">{aside}</div>}
    </div>
  );
}
