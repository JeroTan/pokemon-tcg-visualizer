import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

// Regression guard for the colour tokens retired by DESIGN.md §2.1.
// Names are assembled from fragments so this file never itself contains a
// retired token reference. The singular name is retired, but the scale
// tokens (…-100/200/300/600/700) are valid, so it must not match when
// followed by `-`. See also the `local/no-retired-colour-tokens` ESLint rule.
const RETIRED = [
  "pa" + "per",
  "pi" + "nk",
  "or" + "ange",
  "te" + "al",
  "ye" + "llow",
  "gr" + "een",
  "re" + "d",
].map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));

const BLUE = "bl" + "ue";

const RETIRED_TOKENS = new RegExp(
  `(?:\\b(?:${RETIRED.join("|")})\\b|\\b${BLUE}\\b(?!-))`,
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
