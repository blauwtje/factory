import { useReducedMotion } from "motion/react";

export const ease = {
  out: [0.23, 1, 0.32, 1],
  inOut: [0.77, 0, 0.175, 1],
  drawer: [0.32, 0.72, 0, 1],
} as const;

export const duration = {
  press: 0.12,
  tooltip: 0.15,
  menu: 0.18,
  panel: 0.2,
  swap: 0.12,
  dialog: 0.22,
  toast: 0.22,
} as const;

export const tween = { duration: 0.22, ease: ease.out } as const;

const RISE = "translateY(4px)";
const SHOWN = { opacity: 1, transform: "none" };

export function useRise() {
  const reduced = useReducedMotion();
  const hidden = { opacity: 0, transform: reduced ? "none" : RISE };
  return {
    hidden,
    shown: SHOWN,
    presence: {
      initial: hidden,
      animate: SHOWN,
      exit: { ...hidden, transition: { duration: duration.swap, ease: ease.out } },
      transition: { duration: reduced ? duration.tooltip : duration.menu, ease: ease.out },
    },
  };
}
