import { useRender } from "@base-ui/react/use-render";
import { mergeProps } from "@base-ui/react/merge-props";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export const cardVariants = cva("rounded-xl border border-edge bg-raised/70 text-ink transition-[background-color,border-color] duration-(--duration-press)", {
  variants: {
    variant: {
      default: "",
      interactive: "hover:border-control hover:bg-raised",
      selected: "border-accent/60 bg-accent-soft/25",
      tinted: "",
    },
    tone: {
      neutral: "",
      approval: "border-[color-mix(in_oklab,var(--approval)_36%,var(--edge))] bg-approval-soft/30",
      failed: "border-[color-mix(in_oklab,var(--failed)_36%,var(--edge))] bg-failed-soft/30",
      done: "border-[color-mix(in_oklab,var(--done)_36%,var(--edge))] bg-done-soft/30",
    },
  },
  defaultVariants: { variant: "default", tone: "neutral" },
});

type CardProps = useRender.ComponentProps<"div"> & VariantProps<typeof cardVariants>;

export function Card({ className, variant, tone, render, ...props }: CardProps) {
  return useRender({
    defaultTagName: "div",
    render,
    props: mergeProps<"div">({ className: cn(cardVariants({ variant, tone }), className) }, props),
  });
}

export function CardHeader({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("flex items-start justify-between gap-3 px-4 pt-4", className)} {...props} />;
}

export function CardTitle({ className, ...props }: ComponentProps<"h3">) {
  return <h3 className={cn("text-body font-medium text-ink", className)} {...props} />;
}

export function CardDescription({ className, ...props }: ComponentProps<"p">) {
  return <p className={cn("text-label text-pretty text-muted", className)} {...props} />;
}

export function CardContent({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("px-4 py-3.5", className)} {...props} />;
}

export function CardFooter({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("flex items-center justify-between gap-2 border-t border-rule px-4 py-3", className)} {...props} />;
}
