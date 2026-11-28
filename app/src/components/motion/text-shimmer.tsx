import { useReducedMotion } from "motion/react";
import { memo, useEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";

export type TextShimmerProps = {
  children: string;
  as?: "span" | "p" | "div";
  className?: string;
  duration?: number;
  spread?: number;
};

function TextShimmerComponent({ children, as: Component = "span", className, duration, spread = 2 }: TextShimmerProps) {
  const still = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    if (still || !ref.current) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [still]);
  if (still) return <Component className={cn("text-muted", className)}>{children}</Component>;
  return (
    <Component
      ref={ref as never}
      className={cn(
        "relative inline-block animate-[text-shimmer_var(--duration-loop)_linear_infinite] bg-size-[250%_100%,auto] bg-clip-text [background-repeat:no-repeat,padding-box]",
        "[--shimmer-base:var(--muted)] [--shimmer-glint:var(--ink)]",
        className,
      )}
      style={{
        "--spread": `${children.length * spread}px`,
        WebkitTextFillColor: "transparent",
        animationDuration: duration === undefined ? undefined : `${duration}s`,
        animationPlayState: visible ? "running" : "paused",
        backgroundImage:
          "linear-gradient(90deg, #0000 calc(50% - var(--spread)), var(--shimmer-glint), #0000 calc(50% + var(--spread))), linear-gradient(var(--shimmer-base), var(--shimmer-base))",
      } as CSSProperties}
    >
      {children}
    </Component>
  );
}

export const TextShimmer = memo(TextShimmerComponent);
