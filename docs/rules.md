# Deck rules: verified sources (ticket #6)

Researched by the lead on **2026-12-01**. This is the source of truth for the deck validator (#7, #8) and the How to content (#9). Terms follow [GLOSSARY.md](../GLOSSARY.md). Every rule names its source. "Official" means a pokemon.com / Pokémon Company document; "Catalog" means verified against live TCGdex data; "Secondary" means a reputable non-official source that the owner should spot-check.

## Sources

| Key | Source | Date | Notes |
| --- | --- | --- | --- |
| ROT | [2026 Pokémon TCG Standard Format Rotation Announcement](https://www.pokemon.com/us/pokemon-news/2026-pokemon-tcg-standard-format-rotation-announcement) | page dated 2026-01-09 | Official |
| BAN | [Pokémon TCG Banned Card List](https://www.pokemon.com/us/play-pokemon/about/pokemon-tcg-banned-card-list) | read 2026-12-01 (no date on page) | Official |
| APR | [Advanced Player's Rulebook Ver. 3.4](https://asia.pokemon-card.com/hk-en/wp-content/uploads/sites/6/2025/10/EN_advanced_manual-2025.pdf) (Pokémon Asia) | 2025-08-01 | Official (Asia English) |
| TRH | [Play! Pokémon TCG Tournament Handbook](https://www.pokemon.com/static-assets/content-assets/cms2/pdf/play-pokemon/rules/play-pokemon-tcg-tournament-handbook-en.pdf) | revision 2026-09-01 | Official, but its text could not be machine-extracted; cited only for what ROT points to it for |
| TCGdex | `api.tcgdex.net/v2/en` card data | queried 2026-12-01 | Catalog: `legal`, `regulationMark`, `rarity`, `energyType`, `stage`, names |
| ACE | TheGamer, Card Gamer, Dexerto (via search, 2026-12-01) | — | Secondary: the Black & White ACE SPEC list |

## Construction Rules (both Formats)

| # | Rule | Source |
| --- | --- | --- |
| C1 | A Deck has **exactly 60 cards**. | APR §D-17 ("matches using 60-card decks and 6 Prize cards"); TRH. Standard rule; the owner may spot-check TRH. |
| C2 | A Deck has **at least 1 Basic Pokémon** (`category = Pokemon` and `stage = Basic`). | APR §G-5 (setup requires a Basic Pokémon; a hand without one is a mulligan); TRH. |
| C3 | **At most 4 copies of any Card Name**, counted **across all printings**. | APR §C: "the deck building rule of 'only up to 4 cards of the same name'". |
| C4 | **Basic Energy is exempt** from C3 (any number). Basic Energy = TCGdex `energyType = "Normal"`. The 9 Basic types are Grass, Fire, Water, Lightning, Psychic, Fighting, Darkness, Metal and Fairy. | APR §C: "does not apply to Basic Energy, which players can have any number of in their decks". |
| C5 | **Special Energy follows C3.** Special Energy = `energyType = "Special"`. | APR §C: "the deck building rule … does apply to Special Energy". |
| C6 | **At most 1 Radiant Pokémon** in the whole Deck. Detect by Card Name starting with `Radiant ` (TCGdex also uses `rarity = "Radiant Rare"`). | APR §D-18: "Radiant Pokémon Rule … You can't have more than 1 Radiant Pokémon in your deck." Catalog. |
| C7 | **At most 1 ACE SPEC card** in the whole Deck. Detection: `rarity = "ACE SPEC Rare"` (all Scarlet & Violet–era and later ACE SPECs, 33 printings today) **or** the Card Name is one of the 13 Black & White ACE SPECs below **and** the printing is from a Black & White–or-later set. | Printed ACE SPEC Rule; Catalog; ACE (Secondary) for the BW list. |
| C8 | **Prism Star:** at most 1 copy of each Prism Star Card Name. Detect by Card Name containing `◇` (27 Catalog names). This only matters in Expanded, since no ◇ card is Standard-legal. | Printed Prism Star Rule (Secondary summary); Catalog. |
| C9 | **Card-specific copy exceptions** (cards whose text says the Deck may hold any number of them) come from a data list. It is **empty today**: no such card is legal in Standard or Expanded as far as this research found. Keep the mechanism; add entries only with a cited card. | — |

**Black & White ACE SPECs (13), which TCGdex tags as plain `Rare`:** Computer Search, Crystal Edge, Crystal Wall, Gold Potion (Boundaries Crossed, `bw7`); Dowsing Machine, Scramble Switch, Victory Piece (Plasma Storm, `bw8`); Life Dew, Rock Guard (Plasma Freeze, `bw9`); G Booster, G Scope, Master Ball, Scoop Up Cyclone (Plasma Blast, `bw10`). Confirmed in the Catalog: `bw7-137` Computer Search, `bw8-128` Dowsing Machine, `bw8-129` Scramble Switch and `bw10-94` Master Ball all have `rarity = "Rare"`. Older non-ACE printings with the same names (for example Computer Search `base1-71`, Master Ball `ex16-78`) are pre-Black & White and not ACE SPEC. They are also not legal in either Format.

### Card Name normalization (applies to C3, C6–C8 and legality grouping)

Unicode NFC → trim → collapse internal whitespace → fold typographic apostrophes and quotes (`’ ‘ ʼ` → `'`, `“ ”` → `"`) → case-insensitive compare. Suffixes are part of the name ("Mew" ≠ "Mew ex", "Diancie" ≠ "Diancie ◇"). Reason: TCGdex mixes `'` and `’` (for example "Lt. Surge’s Strategy"), which would otherwise split one Card Name into two.

## Format Legality

| # | Rule | Source |
| --- | --- | --- |
| L1 | **Standard (2026):** Cards with Regulation Marks **H, I and J** (and any future marks) are legal; **G and older are not**. Effective **2026-04-10** for in-person play (2026-03-26 on Pokémon TCG Live). Legality is "not based on which expansion it's from". | ROT |
| L2 | **Reprint rule:** an older printing (rotated mark or no mark) **is legal if the same card is currently legal** in that Format. ROT's example: Boss's Orders from Rebel Clash (mark D) "can still be used because the card Boss's Orders from the Mega Evolution expansion has an 'I' regulation mark". | ROT (points to TRH for which reprints qualify) |
| L3 | **Expanded:** Black & White Series onward, unchanged by the 2026 rotation, minus the Expanded banned list. | ROT, BAN |
| L4 | **Banned:** Standard has none. Expanded has the 26 entries listed under BAN below. | BAN |

### Implementing L1–L4 (for #8)

1. **Base flag:** TCGdex `legal.standard` / `legal.expanded` for the printing. TCGdex tracks rotation and most bans, but it is **per printing** and **misses at least one ban**.
2. **Reprint grouping (L2):** two printings are "the same card" when they share the normalized Card Name, the Card Category, and identical normalized rules text. For Trainer and Energy cards that's the effect text; for Pokémon it's attack names, costs, damage and text plus ability names and text. A printing is legal in a Format if **any** printing in its group is legal there. Basic Energy groups by name alone. When texts differ (for example reworded reprints), stay conservative and treat them as different cards, then say so in the Violation ("No legal reprint with identical text was found"). Example: Boss's Orders `swsh4.5-58` is `legal.standard = false` in TCGdex but is Standard-legal under L2 via `me01-114`.
3. **Ban override (L4):** a printing listed below, or any printing in the same reprint group, is **not legal in Expanded**, whatever TCGdex says. Example: Sableye `bw5-62` is banned but TCGdex reports `expanded: true`.
4. **Show the evidence:** each Format Legality Violation names the rule (L1/L2/L4). The Deck shows "Rules: Standard 2026 rotation (effective 2026-04-10) · Banned list read 2026-12-01 · Card data updated {TCGdex updated}".

### BAN: Expanded banned list (as listed on pokemon.com, read 2026-12-01)

Archeops (Noble Victories 67/101; Dark Explorers 110/108) · Chip-Chip Ice Axe (Unbroken Bonds 165/214) · Delinquent (BREAKpoint 98/122, 98a/122, 98b/122) · Duskull (Cosmic Eclipse 83/236) · Flabébé (Forbidden Light 83/131) · Flapple (Rebel Clash 022/192; Shining Fates SV013/SV122; Astral Radiance TG02/TG30; SWSH Promo SWSH022) · Forest of Giant Plants (Ancient Origins 74/98) · Ghetsis (Plasma Freeze 101/116, 115/116) · Hex Maniac (Ancient Origins 75/98, 75a/98) · Island Challenge Amulet (Cosmic Eclipse 194/236, 265/236) · Jessie & James (Hidden Fates 58/68, 68/68) · Lt. Surge's Strategy (Unbroken Bonds 178/214; Hidden Fates 60/68) · Lysandre's Trump Card (Phantom Forces 99/119, 118/119) · Marshadow (Shining Legends 45/73; Promo SM85) · Maxie's Hidden Ball Trick (Primal Clash 133/160, 158/160) · Medicham V (Evolving Skies 083/203, 185/203, 186/203) · Milotic (Flashfire 23/106) · Mismagius (Unbroken Bonds 78/214) · Oranguru (Ultra Prism 114/156) · Puzzle of Time (BREAKpoint 109/122) · Red Card (XY 124/146; Generations 71/83) · Reset Stamp (Unified Minds 206/236, 206a/236, 253/236) · Sableye (Dark Explorers 62/108) · Scoop Up Net (Rebel Clash 165/192, 207/192) · Shaymin-EX (Roaring Skies 77/108, 77a/108, 106/108) · Unown (Lost Thunder 90/214) · Unown (Lost Thunder 91/214).

Store this as data with set name, number and the matching TCGdex id once resolved (for example Red Card `xy1-124` and `g1-71`, Sableye `bw5-62`, Reset Stamp `sm11-206`). Same-name Pokémon that are *not* listed (other Sableye, Unown, Milotic…) are **not** banned, so match by printing plus reprint group, never by name alone.

## Known gaps and decisions for the owner

1. **TRH wording not extracted:** C1, C2 and the exact reprint definition in L2 rest on APR and ROT. They match long-standing published rules, but the September 2026 handbook text itself was not machine-readable here.
2. **V-UNION (Expanded):** treated by the normal C3 per name. No special rule is enforced in this version.
3. **Basic Energy printings without names** (very old cards) are treated as Basic Energy of their type (APR §E-39); TCGdex names them "{Type} Energy".
4. **Freshness:** bans and rotations change. The rules module stores these dates, and the UI shows them so a stale list is visible. Re-verify on each rotation announcement.

## For How to (#9)

Use APR as the gameplay source: setup (7-card hand, Active + up to 5 Bench, 6 Prize cards: §G), one Energy attachment per turn (§C), one Supporter per turn (§B-03), one Stadium per turn that replaces a different-named one (§B-04), one Pokémon Tool per Pokémon (§B-02), Items without limit (§B-01), retreat once per turn (§A-03), no evolving on either player's first turn or a just-played Pokémon (§A-05), and the win conditions: all Prize cards taken, opponent has no Pokémon in play, or opponent can't draw at the start of their turn (§E). Link learners to [pokemon.com/us/pokemon-tcg/rules](https://www.pokemon.com/us/pokemon-tcg/rules).
