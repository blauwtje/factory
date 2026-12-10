import { useRender } from "@base-ui/react/use-render";
import { mergeProps } from "@base-ui/react/merge-props";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export const listRowVariants = cva(
  "flex w-full min-h-11 items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-body text-ink ui-focus transition-[background-color,color] duration-(--duration-press)",
  {
    variants: {
      variant: {
        default: "",
        interactive: "hover:bg-active/60 focus-visible:bg-active/60",
        selected: "bg-active text-ink",
      },
    },
    defaultVariants: { variant: "interactive" },
  },
);

type ListRowProps = useRender.ComponentProps<"div"> & VariantProps<typeof listRowVariants>;

export function ListRow({ className, variant, render, ...props }: ListRowProps) {
  return useRender({
    defaultTagName: "div",
    render,
    props: mergeProps<"div">({ className: cn(listRowVariants({ variant }), className) }, props),
  });
}

type ListRowButtonProps = ComponentProps<"button"> & VariantProps<typeof listRowVariants>;

export function ListRowButton({ className, variant = "interactive", type = "button", ...props }: ListRowButtonProps) {
  return <button type={type} className={cn(listRowVariants({ variant }), className)} {...props} />;
}
