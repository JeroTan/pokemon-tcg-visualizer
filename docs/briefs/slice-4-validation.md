# Slice 4 brief: Deck validator + Violation UI (Standard + Expanded)

Suggested worker: **Codex**, test-first (use the tdd skill). This slice is correctness-critical, so the lead recommends a **Gemini review** afterwards. Depends on Slice 3. Report back to Claude (the project lead) with `worker_done`.

Read first: `GLOSSARY.md`, `DESIGN.md` (Status badge, Violation list), `docs/spec.md` stories 24–35, and `docs/rules.md` (**written by the lead before dispatch**: the verified rules, with source URL and effective date).

## Goal

Every Deck shows exactly why it's a Draft, in plain language, for its Format. Construction Rules are kept separate from Format Legality.

## In scope

1. **Pure validator** module with no I/O and no React: `validateDeck({format, entries}) → Violation[]`, where `Violation = {kind: 'construction'|'legality', code, message, cardIds[]}`. Messages use Card Names and numbers ("You have 5 copies of Boss's Orders. The limit is 4.").
2. **Construction Rules** (final wording and any extra cases come from `docs/rules.md`):
   - The Deck has exactly 60 cards. The message says how many to add or remove.
   - At least one **Basic Pokémon** (`category=Pokemon` and `stage=Basic`).
   - At most 4 copies per **Card Name** across all printings. Names are compared after normalizing (trimmed, case-insensitive, Unicode NFC). The suffix is part of the name ("Mew" ≠ "Mew ex").
   - **Basic Energy** (`energyType=Normal`) is exempt from the copy limit. **Special Energy** is not.
   - At most 1 **ACE SPEC** card in the whole Deck. At most 1 **Radiant** Pokémon in the whole Deck.
   - Expanded only: at most 1 copy of each **Prism Star** (◇) Card Name.
   - Card-specific exceptions come from a data list in the rules module (as given in `docs/rules.md`), not from code branches.
3. **Format Legality:** each entry's `snapshot.legal[format]`. One Violation per illegal Card Name lists its printings. Switching Format re-validates.
4. **Rules module:** constants, detection helpers (ACE SPEC, Radiant, Prism Star, as specified in `docs/rules.md`), the source URL and effective date.
5. **UI:** the status badge (VALID / DRAFT · n) on Deck tiles and the editor; the Violation list grouped into Construction and Format legality, with each item linking to its row and announced through a status region; the "Rules source … · effective …" line.
6. **Snapshot refresh:** a "Refresh card data" action in the editor re-fetches the snapshots (legality changes when sets rotate).

## Out of scope

Tournament registration features, banned-list text beyond what `legal` provides, and other Formats.

## Acceptance criteria

- Table-driven tests cover every rule above, including edge cases: 59, 60 and 61 cards; 0 Basics; 4+1 copies spread across two printings; 30 Basic Energy; 5 copies of a Special Energy; two different ACE SPECs; two Radiants; "Mew" ×4 + "Mew ex" ×4 (valid); Prism Star in Expanded; a Standard-illegal Card that is legal in Expanded.
- A valid 60-card Standard list shows VALID and no Violations.
- Saving a deck is never blocked; a Deck with Violations shows DRAFT · n.

## Evidence to report

typecheck · lint · the validator's unit test count and coverage (aim for 100% of validator branches) · component tests for the Violation list · Playwright flow (build an invalid deck → see Violations → fix → VALID) · build. List the files changed.

## Constraints

Same as earlier slices. Commit on branch `slice-4-validation`; don't push. If `docs/rules.md` seems wrong or incomplete, **ask the lead** instead of guessing.
