import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export const fieldClass =
  "h-9 w-full rounded-lg border border-field-edge bg-surface px-3 text-body text-ink ui-focus transition-[border-color,box-shadow] duration-(--duration-press) placeholder:text-faint hover:border-muted focus:border-accent";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(fieldClass, className)} {...props} />;
}
