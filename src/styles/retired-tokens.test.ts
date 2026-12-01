import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

// Regression guard for colour tokens retired by DESIGN.md §2.1.
// Only colour USAGES are matched, not bare words: a Tailwind colour utility
// prefix + retired name, a `var(--retired)`, or a `--retired:` custom-property
// definition. The retired `blue` name must not match the scale tokens
// (`blue-100/200/300/600/700`, `bg-blue-100`, `--blue-100:`, …). This file is
// excluded from the scan by path.
const RETIRED_NAMES = [
  "paper-2",
  "paper",
  "pink",
  "orange",
  "teal",
  "yellow",
  "green",
  "red",
  "blue",
];

const TAILWIND_PREFIXES = [
  "bg",
  "text",
  "border",
  "ring",
  "outline",
  "fill",
  "stroke",
  "from",
  "via",
  "to",
  "shadow",
  "divide",
  "decoration",
  "placeholder",
  "caret",
];

const NAMES = RETIRED_NAMES.join("|");

const RETIRED_TOKENS = new RegExp(
  [
    `\\b(?:${TAILWIND_PREFIXES.join("|")})-(?:${NAMES})(?![-\\w])`, // utility
    `var\\(\\s*--(?:${NAMES})(?![-\\w])`, // var(--retired)
    `--(?:${NAMES})(?![-\\w])\\s*:`, // --retired: definition
  ].join("|"),
);

const ROOT = resolve(__dirname, "../..");
const SELF = resolve(__filename);

function collectFiles(dir: string, extensions: RegExp): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (full === SELF) continue;
    if (statSync(full).isDirectory()) {
      out.push(...collectFiles(full, extensions));
    } else if (extensions.test(entry)) {
      out.push(full);
    }
  }
  return out;
}

describe("retired colour tokens", () => {
  it("matches colour usages of retired tokens", () => {
    expect(RETIRED_TOKENS.test("bg-pink")).toBe(true);
    expect(RETIRED_TOKENS.test("var(--orange)")).toBe(true);
    expect(RETIRED_TOKENS.test("--paper-2: #efe1c6;")).toBe(true);
    expect(RETIRED_TOKENS.test("border-blue")).toBe(true);
    // non-colour words and the new blue scale must not match
    expect(RETIRED_TOKENS.test("Red Card")).toBe(false);
    expect(RETIRED_TOKENS.test("Green's Exploration")).toBe(false);
    expect(RETIRED_TOKENS.test("bg-blue-100")).toBe(false);
    expect(RETIRED_TOKENS.test("var(--blue-600)")).toBe(false);
    expect(RETIRED_TOKENS.test("--blue-700: #1a4fbf;")).toBe(false);
  });

  it("has no references to retired token names in src/ or tailwind.config.ts", () => {
    const files = [
      ...collectFiles(join(ROOT, "src"), /\.(ts|tsx|css|html)$/),
      join(ROOT, "tailwind.config.ts"),
    ];
    const offenders: string[] = [];
    for (const file of files) {
      const text = readFileSync(file, "utf8");
      text.split("\n").forEach((line, index) => {
        if (RETIRED_TOKENS.test(line)) {
          offenders.push(
            `${relative(ROOT, file)}:${index + 1}: ${line.trim()}`,
          );
        }
      });
    }
    expect(offenders).toEqual([]);
  });
});
