import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Kbd } from "@/components/ui/kbd";
import { duration } from "@/lib/motion";
import { isMac } from "@/lib/platform";
import { cn } from "@/lib/utils";
import { ACTIONS, hintOf, modalOpen } from "./shortcuts";

const HOLD_MS = 250;
const MODIFIER = isMac ? "Meta" : "Control";
const WIDE = 160;

type Hint = { id: string; keys: string[]; top: number; left: number; inside: boolean };

function collectHints(): Hint[] {
  if (modalOpen()) return [];
  return [...document.querySelectorAll<HTMLElement>("[data-shortcut]")].flatMap((element) => {
    const keys = ACTIONS.find(({ id }) => id === element.dataset.shortcut)?.keys;
    const rect = element.getBoundingClientRect();
    if (!keys || rect.width === 0 || rect.height === 0) return [];
    const inside = rect.width >= WIDE;
    return [{ id: element.dataset.shortcut!, keys: hintOf(keys), inside, top: inside ? rect.top + rect.height / 2 : rect.bottom + 4, left: inside ? rect.right - 8 : rect.left + rect.width / 2 }];
  });
}

export function ShortcutHints() {
  const [hints, setHints] = useState<Hint[]>([]);
  const [isShown, setShown] = useState(false);

  useEffect(() => {
    let holding: number | undefined;
    const hide = () => {
      window.clearTimeout(holding);
      holding = undefined;
      setShown(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== MODIFIER || event.shiftKey || event.altKey || (isMac ? event.ctrlKey : event.metaKey)) return hide();
      if (event.repeat || holding !== undefined) return;
      holding = window.setTimeout(() => {
        setHints(collectHints());
        setShown(true);
      }, HOLD_MS);
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.key === MODIFIER) hide();
    };
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);
    window.addEventListener("blur", hide);
    document.addEventListener("visibilitychange", hide);
    return () => {
      hide();
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
      window.removeEventListener("blur", hide);
      document.removeEventListener("visibilitychange", hide);
    };
  }, []);

  useEffect(() => {
    if (isShown) return;
    const clearing = window.setTimeout(() => setHints([]), duration.tooltip * 1000);
    return () => window.clearTimeout(clearing);
  }, [isShown]);

  if (hints.length === 0) return null;
  return createPortal(
    <div aria-hidden className="pointer-events-none fixed inset-0 z-50">
      {hints.map(({ id, keys, top, left, inside }, index) => (
        <Kbd
          key={`${id}-${index}`}
          data-shortcut-hint={id}
          style={{ top, left }}
          className={cn(
            "absolute shadow-sm starting:opacity-0 motion-safe:transition-opacity motion-safe:duration-(--duration-tooltip)",
            inside ? "-translate-x-full -translate-y-1/2" : "-translate-x-1/2",
            isShown ? "opacity-100" : "opacity-0",
          )}
        >
          {keys.join("")}
        </Kbd>
      ))}
    </div>,
    document.body,
  );
}
