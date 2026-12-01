# Slice 5 brief: How to (Learning Cards)

Suggested worker: **OpenCode** (a bounded UI component plus static content). The lead checks the rules content for accuracy before acceptance. Depends on Slice 1, plus Slice 2 for the example thumbnails. Report back to Claude (the project lead) with `worker_done`.

Read first: `GLOSSARY.md`, `DESIGN.md` (§5 How to, Panel, Sticker), `docs/spec.md` stories 36–41, `docs/rules.md`.

## Goal

The How to section teaches a new player the basics through Learning Cards styled like the reference.

## In scope

1. **Content as typed data** (one module, not hard-coded in JSX): `{id, title, summary, body: Block[], examples?: cardId[], officialLink}`. Topics:
   - **Core mechanics:** deck of 60, setup (Active + Bench of up to 5, 6 Prize cards), turn structure (draw → actions → attack ends the turn), attaching one Energy per turn, retreating, Knock Outs and Prize cards, the three ways to win.
   - **Energy:** Energy Types, **Basic vs Special Energy** (Basic: unlimited copies, only provides its type; Special: extra effects, 4-copy limit).
   - **Pokémon:** Pokémon Types, weakness and resistance basics, **Evolution Stages** (Basic → Stage 1 → Stage 2; evolving rules), and rule-box Pokémon (ex, Mega ex) giving up extra Prize cards.
   - **Trainer Categories:** **Item** (any number per turn), **Supporter** (one per turn), **Stadium** (one in play, replaces the old one), **Pokémon Tool** (attached to a Pokémon, one per Pokémon).
   - **Deck building:** the Construction Rules from `docs/rules.md`, and what a Draft means in this app.
2. **Learning Card** and **Topic grid** components exactly as in DESIGN.md, with an expandable "Read more" (`aria-expanded`) and example Card thumbnails through the catalog client (fail quietly to text if offline).
3. Route `#/how-to` with a deep link per topic (`#/how-to/:topicId`) that scrolls to and expands that card.

## Out of scope

Interactive tutorials, quizzes, videos, and writing rules beyond the topics above.

## Acceptance criteria

- All five topics render in the bento grid, with Core mechanics as the wide tile.
- Every Learning Card links to the official rules page and opens it in a new tab with an accessible label.
- The deep link `#/how-to/trainer-categories` opens and focuses that card.
- No content contradicts `docs/rules.md`. The lead verifies this.

## Evidence to report

typecheck · lint · component tests (expand/collapse, deep link) · build · a list of the content sources used.

## Constraints

Same as earlier slices. Commit on branch `slice-5-how-to`; don't push.
