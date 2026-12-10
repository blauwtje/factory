import { useSyncExternalStore } from "react";
import { usePref } from "./prefs";

export type Scheme = "light" | "dark";

export const PALETTES = [
  { id: "graphite", label: "Blue" },
  { id: "mono", label: "Gray" },
] as const;

export type Palette = (typeof PALETTES)[number]["id"];

export function knownPalette(stored: unknown): Palette {
  return PALETTES.find(({ id }) => id === stored)?.id ?? "graphite";
}

const darkQuery = () => window.matchMedia("(prefers-color-scheme: dark)");

function subscribe(listener: () => void) {
  const query = darkQuery();
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}

export function useScheme(): Scheme {
  const [theme] = usePref("theme", "system");
  const system = useSyncExternalStore(subscribe, () => (darkQuery().matches ? "dark" : "light"));
  return theme === "system" ? system : theme;
}
