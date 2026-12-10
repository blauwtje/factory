import { expect, test } from "vitest";
import { interfaceOf } from "./prefs";
import { knownPalette, PALETTES } from "./theme";

test("only the graphite and mono palettes exist", () => {
  expect(PALETTES.map(({ id }) => id)).toEqual(["graphite", "mono"]);
});

test.each([
  ["graphite", "graphite"],
  ["mono", "mono"],
  ["moss", "graphite"],
  ["tide", "graphite"],
  ["oxide", "graphite"],
  ["", "graphite"],
  [null, "graphite"],
  [42, "graphite"],
])("a stored palette %s reads as %s", (stored, palette) => {
  expect(knownPalette(stored)).toBe(palette);
});

test.each([
  ["chat", undefined, "chat"],
  ["cli", "orchestrator", "cli"],
  [undefined, "orchestrator", "chat"],
  [undefined, "chat", "chat"],
  [undefined, "terminal", "cli"],
  [undefined, undefined, "chat"],
  ["other", "terminal", "cli"],
])("defaultInterface %s with defaultMode %s reads as %s", (stored, mode, expected) => {
  expect(interfaceOf(stored, mode)).toBe(expected);
});
