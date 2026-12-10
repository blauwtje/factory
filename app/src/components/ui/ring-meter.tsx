import { cn } from "@/lib/utils";

type Tone = "normal" | "warning" | "danger" | "accent";

const STROKE: Record<Tone, string> = {
  normal: "stroke-running",
  warning: "stroke-approval",
  danger: "stroke-failed",
  accent: "stroke-accent",
};

type RingMeterProps = {
  percent: number;
  size?: number;
  tone?: Tone;
  className?: string;
};

export function RingMeter({ percent, size = 18, tone = "normal", className }: RingMeterProps) {
  const clamped = Math.max(0, Math.min(100, percent));
  const strokeWidth = 2.25;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped / 100);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden className={cn("shrink-0 -rotate-90", className)}>
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={strokeWidth} className="stroke-active" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        className={cn("transition-[stroke-dashoffset] duration-(--duration-panel) ease-out", STROKE[tone])}
      />
    </svg>
  );
}
