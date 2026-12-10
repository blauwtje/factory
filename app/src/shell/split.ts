export type Side = "left" | "right";

export type Split = { primary: string | null; secondary: string | null; focused: 0 | 1 };

export const SINGLE: Split = { primary: null, secondary: null, focused: 0 };

export const shownIds = ({ primary, secondary }: Split) => [primary, secondary].filter((id): id is string => id !== null);

export const activeId = (split: Split) => (split.focused === 1 && split.secondary ? split.secondary : split.primary);

export function show(split: Split, id: string): Split {
  if (id === split.primary) return { ...split, focused: 0 };
  if (id === split.secondary) return { ...split, focused: 1 };
  if (!split.secondary) return { primary: id, secondary: null, focused: 0 };
  return split.focused === 1 ? { ...split, secondary: id } : { ...split, primary: id };
}

export function openInSplit(split: Split, id: string, side: Side = "right"): Split {
  if (!split.primary || shownIds(split).includes(id)) return show(split, id);
  if (side === "right") return { primary: split.primary, secondary: id, focused: 1 };
  return { primary: id, secondary: split.secondary ?? split.primary, focused: 0 };
}

export function closePane(split: Split, pane: 0 | 1): Split {
  if (pane === 1 || !split.secondary) return { primary: split.primary, secondary: null, focused: 0 };
  return { primary: split.secondary, secondary: null, focused: 0 };
}

export function without(split: Split, id: string): Split {
  if (id === split.secondary) return closePane(split, 1);
  if (id === split.primary) return split.secondary ? closePane(split, 0) : SINGLE;
  return split;
}
