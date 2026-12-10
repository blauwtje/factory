import { useState, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import type { Side } from "./split";

export type DropZone = Side | "full";

type Drag = { title: string; x: number; y: number; zone: DropZone | null };

const THRESHOLD = 4;

function zoneAt(workspace: HTMLElement | null, x: number, y: number, splitting: boolean): DropZone | null {
  const rect = workspace?.getBoundingClientRect();
  if (!rect || x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) return null;
  if (!splitting) return "full";
  return x < rect.left + rect.width / 2 ? "left" : "right";
}

function swallowNextClick() {
  const stop = (event: MouseEvent) => event.stopPropagation();
  window.addEventListener("click", stop, { capture: true, once: true });
  setTimeout(() => window.removeEventListener("click", stop, { capture: true }));
}

export function useSplitDrag(workspace: RefObject<HTMLElement | null>, splitting: boolean, onDrop: (id: string, zone: DropZone) => void) {
  const [drag, setDrag] = useState<Drag>();

  function start(id: string, title: string, event: ReactPointerEvent<HTMLElement>) {
    if (event.button !== 0 || (event.target as Element).closest("[aria-haspopup]")) return;
    const from = { x: event.clientX, y: event.clientY };
    let moving = false;
    const at = (move: PointerEvent) => zoneAt(workspace.current, move.clientX, move.clientY, splitting);
    const onMove = (move: PointerEvent) => {
      if (!moving && Math.hypot(move.clientX - from.x, move.clientY - from.y) < THRESHOLD) return;
      moving = true;
      document.body.style.userSelect = "none";
      setDrag({ title, x: move.clientX, y: move.clientY, zone: at(move) });
    };
    const finish = (end: PointerEvent | KeyboardEvent) => {
      if (end instanceof KeyboardEvent && end.key !== "Escape") return;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
      window.removeEventListener("keydown", finish);
      document.body.style.userSelect = "";
      setDrag(undefined);
      if (!moving) return;
      swallowNextClick();
      const zone = end instanceof PointerEvent && end.type === "pointerup" ? at(end) : null;
      if (zone) onDrop(id, zone);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
    window.addEventListener("keydown", finish);
  }

  return { drag, start };
}

export function DropPreview({ zone }: { zone: DropZone }) {
  return (
    <div
      aria-hidden
      data-drop-zone={zone}
      className="pointer-events-none absolute inset-y-2 left-2 z-40 rounded-lg border border-accent/60 bg-accent/8 transition-transform duration-(--duration-tooltip) ease-(--ease-out) motion-reduce:transition-none"
      style={zone === "full" ? { right: 8 } : { width: "calc(50% - 12px)", transform: zone === "right" ? "translateX(calc(100% + 8px))" : undefined }}
    />
  );
}

export function DragGhost({ title, x, y }: Pick<Drag, "title" | "x" | "y">) {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 z-50 max-w-56 truncate rounded-lg border border-edge bg-overlay px-2.5 py-1.5 text-label text-ink shadow-md"
      style={{ transform: `translate3d(${x + 12}px, ${y + 8}px, 0)` }}
    >
      {title}
    </div>
  );
}
