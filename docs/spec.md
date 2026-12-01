# Pokémon TCG Visualizer: product spec (draft, local)

Status: published 2026-12-01 as [issue #1](https://github.com/JeroTan/pokemon-tcg-visualizer/issues/1), with tickets #2–#10 as sub-issues (canonical for scope; the briefs below are the lead's dispatch notes). Owner decisions recorded 2026-12-01. Terms follow [GLOSSARY.md](../GLOSSARY.md); hosting and storage follow [ADR 0001](adr/0001-client-only-spa-on-github-pages.md).

## Problem Statement

People learning or playing the Pokémon TCG have no single, simple place to browse every Card, put Decks together, see why a Deck isn't legal yet, and learn the core rules. Existing tools need accounts, mix up different printings with the same Card Name, or reject a Deck outright instead of explaining what's wrong with it.

## Solution

A browser app with no sign-up. A person creates a local Profile, browses the full Catalog in Inventory, builds Decks for Standard or Expanded, and sees each Deck's Violations as it changes. Invalid Decks still save as Drafts. A How to section explains the core mechanics, Energy, Pokémon and Trainer Cards. Everything is stored in the browser.

## User Stories

### Profiles
1. As a first-time visitor, I want to be prompted to create a Profile with a name, so that my Decks are kept under my own name.
2. As a visitor, I want a Profile name that is empty or only spaces to be rejected, so that every Profile is identifiable.
3. As a visitor, I want a duplicate Profile name to be rejected regardless of letter case, so that I can't confuse two Profiles.
4. As a returning visitor, I want my Active Profile restored when I reopen the app, so that I can continue where I left off.
5. As someone sharing a computer, I want a searchable Profile dropdown at the top right, so that I can quickly switch to my Profile.
6. As someone sharing a computer, I want to create another Profile from the same dropdown, so that each person keeps separate Decks.
7. As a player, I want switching Profiles to show only that Profile's Decks, so that Decks never mix between people.

### Inventory
8. As a player, I want to open Inventory from the left sidebar, so that I can browse the Catalog.
9. As a player, I want to see every Card in the Catalog with its image, so that I can find Cards visually.
10. As a player, I want to search Cards by name, so that I can find a specific Card quickly.
11. As a player, I want to filter by Card Category, set and Pokémon Type, so that I can narrow down a very large Catalog.
12. As a player, I want different printings with the same Card Name shown as separate Cards, so that I can pick the exact printing I want.
13. As a player, I want a Card detail view showing set, number, rarity, Regulation Mark and Format Legality, so that I know whether the Card fits my Deck.
14. As a player, I want clear loading, empty and error states while the Catalog loads, so that I know whether to wait or retry.
15. As a player, I want Cards I've already browsed to load quickly on my next visit, so that the Catalog feels fast.

### Decks
16. As a player, I want to see the Active Profile's Decks in a list, so that I can pick one to work on.
17. As a player, I want to create a Deck with a name and a Format (Standard or Expanded), so that it's validated against the right rules.
18. As a player, I want to rename a Deck, so that its name reflects its strategy.
19. As a player, I want to delete a Deck after confirming, so that I don't lose one by accident.
20. As a player, I want to add a Card to a Deck from Inventory, so that building a Deck flows from browsing.
21. As a player, I want to change a Card's quantity in a Deck and remove it entirely, so that I can tune my list.
22. As a player, I want to see the Deck's total card count and its breakdown by Card Category, so that I can balance it.
23. As a player, I want a Deck with Violations to save as a Draft, so that I can build it over several sessions.

### Validation
24. As a player, I want each Violation listed in plain language, so that I know exactly what to fix.
25. As a player, I want to be told when my Deck isn't exactly 60 cards, so that I meet the deck size rule.
26. As a player, I want to be told when my Deck has no Basic Pokémon, so that I can start a game.
27. As a player, I want to be told when I have more than 4 copies of a Card Name across all printings, so that I respect the copy limit.
28. As a player, I want Basic Energy to be exempt from the copy limit, so that I can run as many as I need.
29. As a player, I want Special Energy counted against the copy limit, so that the rule is applied correctly.
30. As a player, I want to be told when my Deck has more than one ACE SPEC or more than one Radiant Pokémon, so that I respect those limits.
31. As an Expanded player, I want Prism Star Cards limited to one per Card Name, so that Expanded rules are applied.
32. As a player, I want Cards that aren't legal in my Deck's Format flagged, so that I don't bring an illegal Deck to an event.
33. As a player, I want Construction Rule Violations shown separately from Format Legality Violations, so that I understand which kind of problem I have.
34. As a competitive player, I want to see the rules source and effective date behind Format Legality, so that I can trust a "tournament-legal" label.
35. As a player, I want switching a Deck's Format to re-check it immediately, so that I can see whether it works in the other Format.

### How to
36. As a new player, I want a How to section in the sidebar, so that I can learn the game inside the app.
37. As a new player, I want a Learning Card on core mechanics (setup, turn structure, attacking, Prize cards, winning), so that I understand how a game works.
38. As a new player, I want a Learning Card on Energy types and the difference between Basic Energy and Special Energy, so that I build Decks correctly.
39. As a new player, I want Learning Cards on Pokémon Types and Evolution Stages, so that I understand how Pokémon enter play and evolve.
40. As a new player, I want a Learning Card on Trainer Categories (Item, Supporter, Stadium, Pokémon Tool), so that I know how and when each one is played.
41. As a new player, I want each Learning Card to link to the official rules, so that I can read further.

### General
42. As a user, I want the app to work at phone and desktop widths, so that I can use it anywhere.
43. As a keyboard or screen-reader user, I want every control reachable and labelled, so that I can use the app without a mouse.
44. As a user, I want shareable links to each section to work on GitHub Pages, so that a refresh or bookmark doesn't break.

## Implementation Decisions

- **Stack:** Vite + React + TypeScript (strict), Tailwind CSS and shadcn/ui components. Deployed as static files to GitHub Pages under the repo base path with hash routing (ADR 0001). A GitHub Actions workflow builds and deploys from `main`.
- **Modules (deep, narrow interfaces):**
  - *Profile store*: create, list, search, switch, get active. It enforces name rules and persists the Active Profile.
  - *Deck store*: CRUD for Decks scoped to a Profile, plus set-quantity and remove-card operations. Each Deck entry is a Card id and a quantity, with a small cached Card snapshot (name, Card Category, stage, energy kind, rule-box flags, Regulation Mark, legality) so validation works without refetching.
  - *Catalog client*: wraps the TCGdex REST API. It handles list, search, filter and card detail, and maps TCGdex fields to our Card shape. Fetching and caching use TanStack Query; the brief Card list is cached for offline-tolerant browsing.
  - *Deck validator*: a pure function from a Deck, its Card snapshots and a Format to a list of Violations, each tagged as a Construction Rule or Format Legality problem. No I/O.
  - *Learning content*: static, typed content rendered as Learning Cards.
- **Storage:** IndexedDB via Dexie, accessed only through the stores. Tables: `profiles`, `decks`, `settings` (holds `activeProfileId`). The schema is versioned from day one.
- **Rules data:** Construction Rule constants and the current Standard Regulation Marks live in one rules module, with the source URL and effective date. The lead verifies these against the official rulebook before Slice 4 is ticketed.
- **Drafts:** saving never runs validation as a gate. A Deck's Draft status is derived from whether it has any Violations.
- **Card identity:** the TCGdex card id. Copy limits group by normalized Card Name.

## Testing Decisions

- Test external behaviour through each module's public interface, not internals.
- **Seams:** the Profile store and Deck store tested against fake-indexeddb; the Deck validator tested as a pure function with table-driven cases (the heaviest suite); the Catalog client tested against recorded TCGdex fixtures; UI flows tested with Testing Library; a few Playwright end-to-end flows (create Profile → reload → switch; build a Deck → see Violations).
- CI runs `typecheck`, `lint`, `test` and `build` on every push. There is no prior art yet; Slice 1 sets the patterns.

## Out of Scope

- Accounts, cloud sync, or sharing Decks between devices.
- ~~Recording which Cards a person physically owns~~: moved into scope by the 2026-12-01 addendum below.
- Card prices, trading, or marketplace links.
- Formats other than Standard and Expanded (e.g. GLC, Legacy).
- Importing and exporting Deck lists (candidate for later).
- Gameplay simulation.

## Addendum (2026-12-01): Inventory ownership, All Cards and Wishlist Decks

Owner decisions: each Profile records an **Owned Quantity** per Card (printing). **Inventory** becomes the Profile's owned Cards. The existing Catalog browser becomes **All Cards**, where Cards not in the Inventory are greyed out. Clicking a Card opens a full **Card page** with breadcrumbs, where a view-mode toggle shows a not-owned Card in true colour. Decks may include Cards the Profile doesn't own; such a Deck is a **Wishlist** and shows its **Missing Copies**. This replaces the earlier out-of-scope line "Recording which Cards a person physically owns".

### Problem Statement

A player wants to see at a glance which Cards they already have and which they still need, both in the whole Catalog and inside each Deck they plan. Without ownership, every Card looks the same and a Deck can't tell them what to collect.

### Solution

Each Profile keeps an Inventory: for every printing it owns, how many copies. All Cards shows the whole Catalog page by page; owned printings are in full colour with their count and the rest are greyed out. Opening a Card goes to a Card page with breadcrumbs (All Cards › Set › Card), where the player sets "I own N", adds the Card to a Deck, and can switch a not-owned Card to full colour to see it properly. The Inventory screen lists only owned Cards. Decks can still include anything, but any Deck needing more copies than the Profile owns is marked Wishlist with its Missing Copies, so it doubles as a shopping list.

### User Stories

45. As a player, I want an All Cards section in the sidebar, so that I can browse the whole Catalog separately from my own Cards.
46. As a player, I want All Cards to page through the Catalog the way the Catalog supports, so that browsing a very large Catalog stays fast.
47. As a player, I want Cards I don't own greyed out in All Cards, so that I can see at a glance what's missing from my Inventory.
48. As a player, I want owned Cards in full colour with how many I own, so that I can see my collection inside the Catalog.
49. As a player, I want the owned or not-owned state shown as text as well as colour, so that it's clear without relying on colour.
50. As a player, I want clicking a Card to open its own Card page, so that I can see it in detail and share or bookmark it.
51. As a player, I want breadcrumbs on the Card page (All Cards › Set › Card), so that I know where I am and can jump back to the set or All Cards.
52. As a player, I want a view mode on a not-owned Card's page that shows it in true colour, so that I can appreciate the art before I own it.
53. As a player, I want switching view mode to leave my Inventory unchanged, so that looking at a Card never marks it as owned.
54. As a player, I want to set how many copies of a printing I own on its Card page, so that my Inventory matches my real collection.
55. As a player, I want setting the Owned Quantity to 0 to remove the Card from my Inventory, so that I can correct mistakes.
56. As a player, I want my Inventory saved per Profile, so that people sharing the app keep separate collections.
57. As a player, I want the Inventory section to list only the Cards I own with their counts, so that I can review my collection.
58. As a player, I want to search and filter my Inventory like All Cards, so that I can find Cards in a large collection.
59. As a player, I want Inventory totals (Cards and printings), so that I know how big my collection is.
60. As a player, I want a helpful empty Inventory that points me to All Cards, so that I know how to start.
61. As a player, I want to add Cards I don't own to a Deck, so that I can plan Decks before collecting them.
62. As a player, I want each Deck row to show how many I own of how many the Deck uses, so that I know what to collect.
63. As a player, I want a Deck that needs Cards I don't own marked Wishlist with its Missing Copies count, so that I can tell playable Decks from planned ones.
64. As a player, I want Wishlist shown separately from Draft, so that missing Cards are never confused with rule Violations.
65. As a player, I want a list of Cards to collect for a Wishlist Deck, so that I can use it as a shopping list.
66. As a player, I want ownership changes to update Decks' Wishlist status immediately, so that the app always reflects my collection.

### Implementation Decisions

- **Inventory store** (a new deep module, the only access to ownership): `getOwned(profileId, cardId)`, `setOwned(profileId, card, qty)` (0 deletes), `listOwned(profileId, filters)` and `ownedMap(profileId, cardIds)` (bulk lookup for a grid page). It stores a Card snapshot (same shape as the Deck entry snapshot) so Inventory can list and filter offline.
- **Storage:** the shared database moves to **version 3**, adding an `inventory` table keyed by Profile and Card id (compound key), indexed by `profileId`. The migration test keeps v2 Profiles, settings and Decks intact.
- **One Card type:** the Catalog client's Card shape and the Deck and Inventory snapshots share a single domain type with one mapping from TCGdex. Card Category uses one spelling everywhere.
- **Routes:** `#/inventory` (owned Cards), `#/cards` (All Cards, filters in the URL), and `#/cards/card/:id` (Card page). The Card page replaces the detail dialog. Old Inventory catalog URLs redirect to All Cards.
- **All Cards ownership overlay:** each loaded page asks the Inventory store for the owned quantities of just those Card ids (one bulk lookup per page), so it never scans the whole Inventory per tile.
- **Pagination:** keep the server-side paging already in place (TCGdex exposes page and page size but no total), shown as continuous loading with the "N+ Cards" count.
- **Wishlist:** derived, not stored: Missing Copies per entry = max(0, deck qty − owned qty). Deck tiles and the editor recompute from the Inventory store, and it's never a Violation.
- **View mode:** local page state on the Card page, not persisted.

### Testing Decisions

- Inventory store tests against fake-indexeddb (set, update, zero-removes, Profile isolation, bulk lookup) and a v2→v3 migration test.
- Pure tests for the Missing Copies / Wishlist derivation (table-driven: owned more, equal, fewer, none, Basic Energy).
- Component tests for the owned stepper, view-mode toggle and breadcrumbs (including keyboard use and `aria-current`).
- Playwright: All Cards shows a greyed Card → open its Card page → toggle view mode → set "I own 2" → back in All Cards it's in colour with "OWNED · 2" → it appears in Inventory; a Deck using 4 copies shows "WISHLIST · 2 missing".

### Out of Scope (addendum)

Importing a collection from other apps or files, card condition and grading, trades, prices and tracking separate physical binders.

## Addendum 2 (2026-12-02): Add cards inside the Deck editor

Owner decision: building a Deck shouldn't require leaving the editor. The Deck editor gets an **Add cards panel** that searches All Cards by default, with a "My Inventory only" toggle, and changes quantities with − / +. On desktop, results can also be dragged onto the deck list as an enhancement; + / − is always the accessible alternative.

### Problem Statement

To add a Card today, a player leaves the Deck editor, finds the Card in All Cards, opens it or uses its "+" button, adds it to the Deck, and comes back. Building a 60-card Deck that way means dozens of round trips, and the Deck checks and Wishlist can't be watched while adding.

### Solution

An "Add cards" button in the Deck editor opens a panel (a side panel on large screens, a full-screen sheet on smaller ones). The panel searches the Catalog with the same filters as All Cards, can be limited to the Profile's Inventory or to Cards legal in the Deck's Format, and lists results with ownership and "In deck: N". The player adds or removes copies with − / + and sees the deck list, n/60, Deck checks, Draft and Wishlist update immediately. On desktop they can also drag a result onto the deck list to add a copy.

### User Stories

67. As a player, I want to add Cards from inside the Deck editor, so that I don't lose my place while building.
68. As a player, I want the panel to search the whole Catalog with the same filters as All Cards, so that finding Cards feels familiar.
69. As a player, I want a "My Inventory only" toggle, so that I can build from Cards I already own.
70. As a player, I want a "Legal in {Format}" toggle, so that I only see Cards I can play in this Deck.
71. As a player, I want each result to show how many are already in the Deck and how many I own, so that I know what to add.
72. As a player, I want − / + on each result, so that I can change quantities in one click or key press.
73. As a player, I want the deck list, n/60, Deck checks, Draft and Wishlist to update as I add Cards, so that I see the effect right away.
74. As a desktop player, I want to drag a result onto the deck list to add a copy, so that building feels direct.
75. As a keyboard or screen-reader user, I want every add to work without dragging and to be announced, so that the feature is fully accessible.
76. As a phone user, I want the panel as a full-screen sheet, so that it's usable on a small screen.

### Implementation Decisions

- **Panel:** a new component in the Deck editor that reuses the shared Catalog filter shell, the Catalog client and paged queries, the Inventory store (for the "My Inventory only" offline search and ownership), the Deck store mutations (addCard / setQuantity) and the reprint-aware legality check (for the "Legal in {Format}" toggle). No new storage.
- **Responsive:** a side panel at xl; below xl a Dialog sheet. Focus goes to search on open and returns to the trigger on close.
- **Drag and drop:** an accessible drag library (dnd-kit) with pointer sensors only for dragging. A drop on the deck list adds one copy. The + button is the single-pointer and keyboard alternative (WCAG 2.5.7). Touch doesn't start drags.
- **Announcements:** quantity changes go through the editor's single consolidated polite region.

### Testing Decisions

- Component tests for the panel: search, both toggles, − / + changing Deck quantity, "In deck" and "OWNED" values, focus on open and close.
- Drag and drop: a Playwright pointer drag adds one copy; a keyboard test proves + gives the same result without drag.
- End-to-end: build a small Deck entirely from the panel and see n/60, Deck checks and Wishlist update; mobile sheet at 375px; axe reports 0 violations with the panel open.

### Out of Scope (addendum 2)

Dragging to reorder Deck rows, dragging between Decks, bulk-importing Deck lists, and touch drag.

## Build order (slices)

Visual design for every slice: [DESIGN.md](../DESIGN.md).

| Ticket | Title | Blocked by | Brief | Suggested worker |
| --- | --- | --- | --- | --- |
| #2 | App shell, design foundation and Profiles | none | [slice-1](briefs/slice-1-app-shell-profiles.md) | Codex: done, merged |
| #3 | Catalog browsing (becomes All Cards in #12), search, filter, Card detail | #2 | [slice-2](briefs/slice-2-inventory.md) | Codex: done, merged |
| #4 | Manage Decks for the Active Profile | #2 | [slice-3](briefs/slice-3-decks.md) §1–4, 6 | Codex: done, merged |
| #5 | Add Cards to a Deck and edit quantities | #3, #4 | [slice-3](briefs/slice-3-decks.md) §5 | Codex |
| #6 | Verify and document the deck rules | none | lead research | Lead |
| #7 | Construction Rules + Draft status | #5, #6 | [slice-4](briefs/slice-4-validation.md) | Codex, then Gemini review recommended |
| #8 | Format Legality (Standard + Expanded) | #7 | [slice-4](briefs/slice-4-validation.md) §3, 6 | Codex |
| #9 | How to: Learning Cards | #2, #6 | [slice-5](briefs/slice-5-how-to.md) | OpenCode |
| #11 | *Spec addendum:* Inventory ownership, All Cards, Wishlist | — | addendum above | — |
| #12 | All Cards section + Card page with breadcrumbs | #3, #5 | issue #12 | Codex |
| #13 | Owned Quantity + greyed not-owned Cards + view mode | #12, #4 | issue #13 | Codex |
| #14 | Inventory screen (owned Cards) | #13 | issue #14 | Codex or OpenCode |
| #15 | Wishlist Decks and Missing Copies | #13, #5 | issue #15 | Codex |
| #10 | Polish, a11y, performance, Pages ship check | #3–#9, #12–#15 | [slice-6](briefs/slice-6-polish.md) | OpenCode / Codex per finding |

## Further Notes

- Before any "tournament-legal" label ships, verify the Construction Rules and current Standard Regulation Marks against the official rulebook at pokemon.com, and record the source and effective date.
- TCGdex was checked on 2026-12-01:
  - It provides `legal.standard`/`legal.expanded`, `regulationMark`, `stage`, `suffix`, `trainerType` and `energyType` (`Normal`/`Special`), plus an `updated` timestamp. Format Legality uses `legal` and shows that date.
  - ACE SPEC and Radiant show up only through `rarity`/name. Slice 4 detection rules go in `docs/rules.md`.
  - The Catalog includes the **TCG Pocket** series (`tcgp`), which is a different game and is excluded.
  - The full brief list is about 23.9k Cards / 2.4 MB, so Inventory filters and paginates on the server.
  - About 1.9k Cards have no image.
