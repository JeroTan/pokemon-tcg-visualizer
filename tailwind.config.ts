import type { Config } from "tailwindcss";

const types = [
  "grass",
  "fire",
  "water",
  "lightning",
  "psychic",
  "fighting",
  "darkness",
  "metal",
  "dragon",
  "fairy",
  "colorless",
];

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    screens: { sm: "640px", md: "768px", lg: "1024px", xl: "1280px" },
    colors: {
      bg: "var(--bg)",
      "bg-subtle": "var(--bg-subtle)",
      surface: "var(--surface)",
      ink: "var(--ink)",
      "ink-muted": "var(--ink-muted)",
      "blue-100": "var(--blue-100)",
      "blue-200": "var(--blue-200)",
      "blue-300": "var(--blue-300)",
      "blue-600": "var(--blue-600)",
      "blue-700": "var(--blue-700)",
      accent: "var(--accent)",
      success: "var(--success)",
      danger: "var(--danger)",
      "danger-soft": "var(--danger-soft)",
      focus: "var(--focus)",
      white: "#ffffff",
      transparent: "transparent",
      current: "currentColor",
      type: Object.fromEntries(
        types.map((name) => [name, `var(--type-${name})`]),
      ),
    },
    spacing: Object.fromEntries([
      ["0", "0px"],
      ["11", "44px"],
      ...[1, 2, 3, 4, 6, 8, 12, 16].map((n) => [
        String(n),
        `var(--space-${n})`,
      ]),
    ]),
    extend: {
      fontFamily: {
        display: ["var(--font-display)"],
        sans: ["var(--font-sans)"],
      },
      fontSize: {
        display: ["var(--text-display)", ".95"],
        h2: ["var(--text-h2)", "1.15"],
        h3: ["var(--text-h3)", "1.2"],
        body: ["var(--text-body)", "1.55"],
        label: ["var(--text-label)", "1.2"],
      },
      borderWidth: { DEFAULT: "var(--border-w)" },
      borderRadius: {
        field: "var(--radius-sm)",
        panel: "var(--radius-md)",
        pill: "var(--radius-pill)",
      },
      boxShadow: {
        "brutal-sm": "var(--shadow-sm)",
        "brutal-md": "var(--shadow-md)",
        "brutal-lg": "var(--shadow-lg)",
      },
      maxWidth: { content: "var(--content-max)" },
      zIndex: {
        base: "var(--z-base)",
        nav: "var(--z-nav)",
        popover: "var(--z-popover)",
        dialog: "var(--z-dialog)",
        toast: "var(--z-toast)",
      },
      transitionDuration: {
        press: "var(--dur-press)",
        quick: "var(--dur-quick)",
        panel: "var(--dur-panel)",
        exit: "var(--dur-exit)",
      },
      transitionTimingFunction: {
        out: "var(--ease-out)",
        snap: "var(--ease-snap)",
      },
    },
  },
  plugins: [],
} satisfies Config;
