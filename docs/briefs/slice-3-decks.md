# Slice 3 brief: Decks (CRUD + card quantities)

Suggested worker: **Codex** (data model, store and editor UI: heavy). Depends on Slices 1–2. Report back to Claude (the project lead) with `worker_done`.

Read first: `GLOSSARY.md`, `DESIGN.md` (§5 Decks, Quantity stepper, Confirm dialog, Toast), `docs/spec.md` stories 16–23, ADR 0001.

## Goal

Each Profile manages its own Decks and edits Card quantities from either the Deck editor or Inventory.

## In scope

1. **Storage:** Dexie schema **version 2** adds a `decks` table `{id, profileId, name, format: 'standard'|'expanded', entries: DeckEntry[], createdAt, updatedAt}`, indexed by `profileId`. `DeckEntry = {cardId, qty, snapshot}`, where `snapshot` holds just enough Card data for display and validation: `name, category, stage, suffix, trainerType, energyType, types, rarity, regulationMark, legal, setId, localId, image`. Include a migration test from v1 to v2.
2. **Deck store** module (the only way to reach decks): `listDecks(profileId)`, `createDeck(profileId, {name, format})`, `renameDeck`, `deleteDeck`, `setFormat`, `addCard(deckId, card, qty=1)`, `setQuantity(deckId, cardId, qty)` (qty 0 removes it), `removeCard`. Name rules: trimmed, 1–60 characters. Duplicate deck names within a Profile are allowed.
3. **Decks page** (`#/decks`): Deck tiles per DESIGN.md (status badge shows a "—" placeholder until Slice 4), an empty state and a "Create deck" dialog (name + Format select). Rename uses a dialog; Delete uses a Confirm dialog plus an Undo toast.
4. **Deck editor** (`#/decks/:id`): the list grouped by Card Category with steppers, a sticky summary (`n/60` count and category tiles), and a Format select. Leave a placeholder region for the Violation list (Slice 4).
5. **Add from Inventory:** turn on the Slice 2 extension point. Card tile/detail "Add to deck" lets you choose one of the Active Profile's Decks, set a quantity and confirm with a toast. When the Profile has no decks, offer "Create deck".
6. Switching Profile shows only that Profile's Decks. Opening another Profile's deck URL shows "Deck not found" with a link back.

## Out of scope

Validation rules and Violation text (Slice 4), import/export, and deck images or covers.

## Acceptance criteria

- Create "Lugia Box" (Standard) → add 4× Boss's Orders from one printing and 1× from another → the editor shows two rows with a total of 5.
- Change a quantity to 0 → the row disappears. Delete the deck → confirm → Undo restores it.
- Profile "Ash" sees only Ash's Decks; after switching to "Misty", the list is Misty's. Reloading keeps everything.
- Everything is keyboard-operable; quantity changes are announced.

## Evidence to report

typecheck · lint · unit tests for the deck store (fake-indexeddb, including the v1→v2 migration) · component tests for the stepper and the create dialog · Playwright flow covering the acceptance criteria · build. List the files changed.

## Constraints

Same as earlier slices: lead-owned docs stay untouched and unstaged, no other agents, ask the lead about scope changes. Commit on branch `slice-3-decks`; don't push.
