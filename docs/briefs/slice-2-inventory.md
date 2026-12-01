# Slice 2 brief: Inventory (Catalog browsing)

Suggested worker: **Codex** (API integration, virtualization, caching: heavy). Depends on Slice 1 being merged into your starting branch. Report back to Claude (the project lead) with `worker_done`.

Read first: `GLOSSARY.md`, `DESIGN.md` (§5 Catalog, §6, §7), `docs/spec.md` stories 8–15, ADR 0001.

## Goal

Inventory shows the whole Catalog fast, lets people narrow it down, and opens a printing-level Card detail.

## Verified TCGdex facts (lead checked on 2026-12-01)

- The brief list is `GET https://api.tcgdex.net/v2/en/cards` → `[{id, localId, name, image?}]`. The full list is about 23.9k cards / 2.4 MB / ~10 s. **Never load it all on page load.**
- Server-side filters and pagination work and can be combined: `?name=<text>`, `?category=Pokemon|Trainer|Energy`, `?types=<Type>`, `?legal.standard=true`, `?pagination:page=N&pagination:itemsPerPage=M`. Card detail is `GET /v2/en/cards/{id}`. Sets come from `GET /v2/en/sets`.
- **Exclude the TCG Pocket series** (`GET /v2/en/series/tcgp` → its `sets[].id`). Pocket is a different game. A Card's set id is the part of its `id` before the final `-{localId}`.
- `image` is missing on about 1.9k Cards. Image URL = `{image}/low.webp` (grid) or `{image}/high.webp` (detail).
- Detail fields used: `category`, `name`, `localId`, `set{id,name}`, `rarity`, `types[]`, `stage`, `suffix`, `trainerType`, `energyType` (`Normal` = Basic Energy, `Special`), `regulationMark`, `legal{standard,expanded}`, `updated`.
- Card ids can contain characters that must be URL-encoded (e.g. `exu-%3F`). Always use `encodeURIComponent` when building paths.

## In scope

1. **Catalog client** module (the only code that talks to TCGdex): `searchCards({name, category, types, setId, page, pageSize})`, `getCard(id)`, `listSets()`. It maps API data to our `Card` type, drops Pocket sets and is typed end-to-end. Fetching goes through TanStack Query with sensible `staleTime`s, and the Query cache is persisted to IndexedDB so revisits are fast.
2. **Inventory page** (`#/inventory`): a filter bar (debounced name search, Category toggle pills, Type chips, Set select, live result count), a virtualized responsive Card grid with infinite paging, and filter state kept in the URL query so Back and refresh keep it.
3. **Card tile** and **Card detail** exactly as specified in DESIGN.md. Detail is a deep-linkable route (`#/inventory/card/:id`); Format Legality is shown as badges with "Data updated {date}". Missing images use the placeholder.
4. States: skeleton grid, empty ("No cards match"), and error with retry.
5. "Add to deck" stays hidden until Slice 3. Leave a clear extension point (an `onAdd` prop or slot).

## Out of scope

Decks, validation, recording which Cards a person owns, prices (ignore `pricing`/`variants_detailed`), and other languages.

## Acceptance criteria

- Inventory's first paint shows the skeleton, then the first page of Cards without downloading the full list.
- Searching "Boss's Orders" shows several printings as separate tiles, each opening its own detail.
- Filtering Category=Energy + Type=Fire narrows the results; the count updates and is announced.
- No TCG Pocket Cards appear (e.g., no Card with a "One Diamond" rarity).
- Refreshing on a filtered URL or detail URL restores the same view.
- Scrolling through 1,000+ results stays smooth (virtualized).

## Evidence to report

typecheck, lint and unit tests (catalog client mapping, Pocket exclusion and id encoding against **recorded fixtures**, not live calls) · component test for the filter bar · Playwright flow (search → open detail → back keeps scroll and filters) · build. List the files changed.

## Constraints

Don't modify lead-owned docs (`README.md`, `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `GLOSSARY.md`, `DESIGN.md`, `docs/`) or skills, and don't stage them in your commits. Don't start other agents. Ask the lead about anything outside this brief. Commit on branch `slice-2-inventory`; don't push.
