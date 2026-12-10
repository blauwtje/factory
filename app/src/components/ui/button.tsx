import { Button as BaseButton } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex shrink-0 select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-lg font-medium ui-focus transition-[background-color,color,border-color,box-shadow,transform,translate,scale] duration-(--duration-press) ease-out active:not-aria-[haspopup]:scale-(--press-scale) disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        primary: "bg-accent text-accent-ink hover:bg-accent-hover",
        secondary: "border border-edge bg-raised text-ink hover:border-control hover:bg-active",
        outline: "border border-edge bg-surface text-ink hover:border-control hover:bg-raised aria-expanded:bg-raised",
        ghost: "text-muted hover:bg-active hover:text-ink aria-expanded:bg-active aria-expanded:text-ink",
        destructive: "bg-failed-soft text-failed-ink hover:bg-failed/20",
        link: "text-accent-text underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-3.5 text-body",
        xs: "h-7 gap-1 rounded-md px-2.5 text-label [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1.5 rounded-lg px-3 text-label [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-10 rounded-lg px-4 text-body",
        icon: "size-9",
        "icon-xs": "size-7 rounded-md [&_svg:not([class*='size-'])]:size-3.5",
        "icon-sm": "size-8 rounded-lg",
        "icon-lg": "size-10 rounded-lg",
      },
    },
    defaultVariants: { variant: "ghost", size: "default" },
  },
);

export type ButtonProps = ComponentProps<typeof BaseButton> & VariantProps<typeof buttonVariants>;

export function Button({ className, variant = "ghost", size, ...props }: ButtonProps) {
  return <BaseButton data-slot="button" data-variant={variant} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
