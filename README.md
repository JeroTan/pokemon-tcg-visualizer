# Pokémon TCG Visualizer

A browser-based card catalog, deck builder and learning guide for the Pokémon Trading Card Game. Each person keeps their own local Profile with an Inventory of owned Cards and their Decks. Everything stays in the browser; there's no account and no server.

## What it does

| Area | Behaviour |
| --- | --- |
| **Profiles** | Create a Profile on first use; switch or create more from the searchable control at the top right. Each Profile's Inventory and Decks are kept separately. |
| **Inventory** | The Cards the Active Profile owns, with how many of each printing, totals, and offline search and filters. |
| **All Cards** | The whole Catalog from [TCGdex](https://tcgdex.dev), paged from the server and opening on the newest set that has card images. Cards you don't own are greyed out with a "NOT OWNED" label; owned Cards show "OWNED · N". TCG Pocket Cards are excluded (a different game). |
| **Card page** | Breadcrumbs, printing details, Standard/Expanded legality (reprint-aware), "I own N", a "Show in colour" toggle for Cards you don't own, and Add to deck. |
| **Decks** | Create, rename and delete Decks (with Undo); set Standard or Expanded; edit quantities. Each Deck shows **VALID** or **DRAFT · n** with plain-language reasons, and **WISHLIST · n missing** when it needs copies you don't own, plus a "Cards to collect" list. Invalid Decks still save as Drafts. |
| **How to** | Learning Cards on core mechanics, Energy (Basic vs Special), Pokémon (Types, Evolution Stages, Rule Box), Trainer Categories and deck building, each linking to the official rules. |

Deck rules, legality sources and their dates are documented in [docs/rules.md](docs/rules.md). That covers the Construction Rules, the Standard 2026 rotation (H/I/J marks, effective 2026-04-10), the reprint rule, and the Expanded banned list (read 2026-12-01).

## Tech

Vite, React and TypeScript, with Tailwind and shadcn/ui (Radix) styled to [DESIGN.md](DESIGN.md) (white/blue neo-brutalism). TanStack Query handles TCGdex data and Dexie handles IndexedDB storage. Vitest and Testing Library run the unit and component tests, and Playwright runs the end-to-end tests. Fonts (Archivo Black, Space Grotesk; OFL) are self-hosted. It deploys as a static site to GitHub Pages under `/pokemon-tcg-visualizer/` with hash routes ([ADR 0001](docs/adr/0001-client-only-spa-on-github-pages.md)).

## Develop

Requires Node 22.

```sh
npm install
npm run dev          # local dev server
npm run typecheck
npm run lint
npm test             # unit and component tests
npm run test:e2e     # Playwright (production build + preview); E2E_PORT overrides the default 4173
npm run build        # production build in dist/
npm run preview      # serve the build under /pokemon-tcg-visualizer/
```

## Deploy

`.github/workflows/deploy.yml` runs the typecheck, lint, tests and build on every push to `main`, then publishes `dist/` to GitHub Pages (enable **Settings → Pages → Source: GitHub Actions** once).

## Project docs

- [docs/spec.md](docs/spec.md): product spec and the ticket map (published as GitHub issues #1 and #11, with tickets #2–#10 and #12–#15)
- [GLOSSARY.md](GLOSSARY.md): domain terms (Card, Card Name, Inventory, Owned Quantity, Draft, Wishlist…)
- [DESIGN.md](DESIGN.md): the visual source of truth
- [docs/rules.md](docs/rules.md): verified deck rules and legality sources
- [AGENTS.md](AGENTS.md): how the lead, workers and approvals work in Orca

## Data and trademarks

Card data and images come from the [TCGdex](https://tcgdex.dev) API. Pokémon and the Pokémon TCG are trademarks of Nintendo, Creatures Inc. and GAME FREAK inc. This is an unofficial fan project, not affiliated with or endorsed by them.
