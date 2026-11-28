import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test } from "vitest";

const reduced = readFileSync(resolve(__dirname, "index.css"), "utf8").split("@media (prefers-reduced-motion: reduce)")[1];

test("toasts fade in and out under reduced motion within the toast duration", () => {
  const rule = /\[data-sonner-toast\]\[data-sonner-toast\]\s*\{([^}]*)\}/.exec(reduced)?.[1] ?? "";
  expect(rule).toMatch(/transition:\s*opacity var\(--duration-toast\) var\(--ease-out\)\s*!important;/);
});
