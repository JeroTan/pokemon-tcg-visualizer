# Slice 1 brief: App shell + Profiles

Orca task: `task_e628dc968a2b` (Run `run_7081434575ee`). Worker: Codex, local, current worktree. Report back to Claude (the project lead) with `worker_done`.

Read first: `README.md`, `GLOSSARY.md` (use its terms), **`DESIGN.md` (the visual source of truth: follow it exactly)**, `docs/spec.md` (stories 1–7, 42–44), `docs/adr/0001-client-only-spa-on-github-pages.md`. For interface work, use the UI/UX Pro Max and ui-styling skills; for the stores, use the tdd skill.

## Goal

A deployable, empty-but-real app shell with working local Profiles, so every later slice builds on an Active Profile.

## In scope

1. **Scaffold** at the repo root: Vite + React + TypeScript (strict), Tailwind CSS, shadcn/ui, Dexie, React Router (hash router), Vitest + Testing Library + fake-indexeddb, Playwright, ESLint. Use npm. Scripts: `dev`, `build`, `preview`, `test`, `test:e2e`, `lint`, `typecheck`.
2. **GitHub Pages readiness:** Vite `base` = `/pokemon-tcg-visualizer/`; hash routes `#/inventory`, `#/decks`, `#/how-to` (default redirects to `#/inventory`). Add `.github/workflows/deploy.yml` (on push to `main`: install, typecheck, lint, test, build, deploy to Pages). Write the workflow but **do not push**.
3. **Design foundation (DESIGN.md §2, §3, §9):** `src/styles/tokens.css` holding every token in §2, mapped into the Tailwind theme; Archivo Black + Space Grotesk loaded with `display=swap`; the shared `.brutal-press` interaction states; Phosphor Bold icons. Restyle the shadcn primitives this slice needs (Button, Icon button, Input/Text field, Popover/Command for the combobox, Dialog) to the neo-brutalism spec. Add a small `#/styleguide` route (not linked in the sidebar) that renders these primitives in every state, for review.
4. **Layout (DESIGN.md §4):** a sticky nav bar with the wordmark on the left and the Profile control **top-right**; a left sidebar with **Inventory**, **Decks** and **How to** (icons, active pill, `aria-current`); the skip link and focus-on-route-change. Each route shows a styled placeholder panel. Below `lg` the sidebar becomes a drawer. No horizontal scroll at 375px.
5. **Profiles:**
   - No Profiles yet: show the full-screen **Create profile** page ("WHO'S PLAYING?", DESIGN.md §5 Overlays) asking for a name. The app can't be used until one exists.
   - Name rules: trimmed; non-empty; at most 40 characters; unique ignoring case. Show an inline message on rejection.
   - The new Profile becomes the Active Profile.
   - With Profiles: the top-right control shows the Active Profile's name and opens a **searchable dropdown** (filter by name as you type) listing Profiles to switch to, plus **Create profile**.
   - Keyboard accessible and labelled, following the combobox spec in DESIGN.md §5 Inputs.
6. **Persistence:** Dexie database `pokemon-tcg-visualizer`, version 1, tables `profiles` (`id`, `name`, `createdAt`) and `settings` (`key`, `value`) holding `activeProfileId`. Access goes only through a **Profile store** module (create, list, search, setActive, getActive). Reloading restores the Active Profile; if it's missing, fall back to the first Profile or the create prompt.

## Out of scope

Catalog/TCGdex calls, Decks, validation, How to content, renaming or deleting Profiles, theming beyond a clean default, and publishing (no `git push`, PRs or issues).

## Acceptance criteria

- First load with empty storage shows Create profile; creating "Ash" makes it active and shows the shell.
- Reload: "Ash" is still active.
- Creating "ash" or "   " is rejected with a visible reason.
- Create "Misty", switch to "Ash" and back via the dropdown; typing "mi" filters the list to Misty.
- Hash routes work after `npm run build && npm run preview` under the base path, including a direct load of `#/decks`.
- The shell and `#/styleguide` match DESIGN.md (palette updated 2026-12-01 to 60:30:10 white/blue, applied in the re-theme follow-up): 3px ink borders, hard offset shadows, pill buttons with press-in, a visible yellow-halo focus ring, and no horizontal scroll at 375px.

## Evidence to report

- Files and modules added, in brief.
- Results of `npm run typecheck`, `npm run lint`, `npm test` (Profile store unit tests and a profile-switcher component test), `npm run test:e2e` (one Playwright flow covering the acceptance criteria) and `npm run build`.
- Any decisions or deviations, and open questions.

## Constraints

- Edit only the new app files, config, tests and `.github/workflows/`. Don't modify `README.md`, `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `GLOSSARY.md`, `DESIGN.md`, `docs/` or any skills directory. These lead-owned files may be uncommitted in the worktree; **don't stage or commit them** (use explicit paths with `git add`, never `git add -A`/`.`).
- Visual fidelity: match DESIGN.md tokens exactly (no raw hex in components, no soft shadows, ink text on colour fills).
- Don't start other agents or workers. Ask the lead (`ask`) about anything outside this brief.
- Commit locally on a branch `slice-1-app-shell-profiles` when done; don't push.
