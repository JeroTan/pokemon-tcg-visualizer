import js from "@eslint/js";
import tseslint from "typescript-eslint";
import hooks from "eslint-plugin-react-hooks";
import refresh from "eslint-plugin-react-refresh";

// Colour tokens retired by DESIGN.md §2.1 (60:30:10 white/blue palette).
// `blue` is retired but `blue-100/200/300/600/700` are valid, so `blue`
// only matches when it is not followed by `-`.
const retiredColour =
  /\b(?:paper|paper-2|pink|orange|teal|yellow|green|red)\b|\bblue\b(?!-)/;

/** @type {import("eslint").Rule.RuleModule} */
const noRetiredColourTokens = {
  meta: {
    type: "problem",
    docs: { description: "Disallow references to retired colour tokens" },
    schema: [],
  },
  create(context) {
    /** @param {import("estree").Node} node @param {string} value */
    const check = (node, value) => {
      if (retiredColour.test(value)) {
        context.report({
          node,
          message: `Retired colour token reference "${value}". Use the DESIGN.md §2.1 role tokens (bg, bg-subtle, surface, ink, ink-muted, blue-100/200/300/600/700, accent, success, danger, danger-soft) instead.`,
        });
      }
    };
    return {
      Literal(node) {
        if (typeof node.value === "string") check(node, node.value);
      },
      TemplateElement(node) {
        check(node, node.value.raw);
      },
    };
  },
};

export default tseslint.config(
  {
    ignores: [
      "dist",
      "node_modules",
      ".agents",
      ".claude",
      ".gemini",
      ".codex",
      ".opencode",
      "**/skills/**",
      "playwright-report",
      "test-results",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx}"],
    plugins: { "react-hooks": hooks, "react-refresh": refresh },
    rules: {
      ...hooks.configs.recommended.rules,
      "react-refresh/only-export-components": [
        "warn",
        { allowConstantExport: true },
      ],
    },
  },
  {
    files: ["src/**/*.{ts,tsx}", "tailwind.config.ts"],
    plugins: { local: { rules: { "no-retired-colour-tokens": noRetiredColourTokens } } },
    rules: { "local/no-retired-colour-tokens": "error" },
  },
);
