# Slice 6 brief: Polish, accessibility, performance, ship check

Suggested worker: decided after the audit. The lead (and Gemini, if the owner approves) audits Slices 1–5 against DESIGN.md §3, §6 and §9 and the spec's General stories (42–44). The findings are then split into tickets: **OpenCode** for small, isolated fixes (labels, contrast tokens, focus order, empty states) and **Codex** for cross-cutting ones (performance, routing, deployment). Each ticket gets its own task and gate.

## Audit checklist

- Every screen checked at 375 / 768 / 1024 / 1440, with keyboard only, at 200% zoom and with reduced motion on.
- Lighthouse (mobile) on the built preview: Accessibility ≥ 95, Performance ≥ 80, CLS < 0.1.
- No horizontal scroll; skip link and focus-on-route-change work; every icon-only control has a label.
- Inventory: virtualized scrolling stays smooth, and images are lazy-loaded with reserved size.
- The `npm run build && npm run preview` build works under `/pokemon-tcg-visualizer/` with direct loads of deep hash links.
- The GitHub Actions deploy workflow passes in a dry run (`act` or a branch run) **only if the owner asks**. Publishing to Pages needs the owner's explicit go.

## Evidence to report (per ticket)

What changed, the before/after evidence (screenshots or Lighthouse numbers) and the passing checks.
