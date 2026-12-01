import type { Icon } from "@phosphor-icons/react";
import {
  Bag,
  BookOpenText,
  Cube,
  Lightning,
  Stack,
} from "@phosphor-icons/react";

/**
 * Learning Card content for the How to section (issue #9).
 *
 * Content source of truth: docs/rules.md — the "For How to (#9)" section
 * (Advanced Player's Rulebook Ver. 3.4 citations; section letters/numbers
 * below) and Construction Rules C1–C8; terms follow GLOSSARY.md. Every fact
 * here is checked against those sources; no rules are added. This app's Draft
 * and Wishlist meanings follow GLOSSARY.md.
 *
 * Static, typed data — rendered as Learning Cards, not hard-coded in JSX.
 */

export const OFFICIAL_RULES_URL =
  "https://www.pokemon.com/us/pokemon-tcg/rules";

/** One block of Learning Card body content. */
export type LearningBlock =
  | { kind: "paragraph"; text: string }
  | { kind: "list"; ordered?: boolean; items: readonly string[] };

/** Which blue tint a Learning Card panel uses (DESIGN.md §5; hero is white). */
export type LearningTint = "surface" | "blue-100" | "blue-200" | "blue-300";

/** A single Learning Card topic. */
export interface LearningTopic {
  /** Stable id, used for `#/how-to/:topicId` deep links. */
  id: string;
  title: string;
  /** 1–3 sentence summary. */
  summary: string;
  /** Full explanation revealed by the "Read more" disclosure. */
  body: readonly LearningBlock[];
  /** Link to the official rules (opens in a new tab). */
  officialLink: string;
  /** Phosphor icon shown in the circle. */
  icon: Icon;
  /** Small decorative sticker label. */
  sticker: string;
  /** Optional example Card ids (catalog); thumbnails are not rendered. */
  examples?: readonly string[];
  /** Panel tint. */
  tint: LearningTint;
  /** Wide hero tile. */
  wide?: boolean;
}

const paragraph = (text: string): LearningBlock => ({ kind: "paragraph", text });

/** Basic Energy types (docs/rules.md C4; §C). */
export const basicEnergyTypes = [
  "Grass",
  "Fire",
  "Water",
  "Lightning",
  "Psychic",
  "Fighting",
  "Darkness",
  "Metal",
  "Fairy",
] as const;

/** Pokémon Types (GLOSSARY.md; app catalog). */
export const pokemonTypes = [
  "Grass",
  "Fire",
  "Water",
  "Lightning",
  "Psychic",
  "Fighting",
  "Darkness",
  "Metal",
  "Dragon",
  "Fairy",
  "Colorless",
] as const;

export const learningTopics: readonly LearningTopic[] = [
  {
    id: "core-mechanics",
    title: "Core mechanics",
    summary:
      "Build a 60-card Deck, then each turn draw a card, take actions and attack once. Knock out opposing Pokémon to take Prize cards — take all your Prizes, or leave your opponent with no Pokémon or no card to draw.",
    icon: BookOpenText,
    sticker: "Start here",
    tint: "surface",
    wide: true,
    officialLink: OFFICIAL_RULES_URL,
    body: [
      paragraph(
        "A Deck has exactly 60 cards (Construction Rule C1; Advanced Player's Rulebook §D-17).",
      ),
      {
        kind: "list",
        items: [
          "Each player shuffles their Deck and draws 7 cards.",
          "Put a Basic Pokémon face down as your Active Pokémon. If your hand has no Basic Pokémon, it's revealed and reshuffled, and your opponent may draw extra cards. (§G; C2)",
          "You may bench up to 5 more Basic Pokémon.",
          "Set 6 Prize cards face down.",
          "Both players turn their Pokémon face up and the game starts.",
        ],
      },
      {
        kind: "list",
        ordered: true,
        items: [
          "Draw a card at the start of your turn. A player loses if they can't draw at the beginning of their turn. (§E)",
          "Take actions in any order: attach one Energy card from your hand (§C); put Basic Pokémon onto your Bench, up to 5 (§A-04); evolve a Pokémon (§A-05); play Items freely (§B-01); play one Supporter (§B-03); play one Stadium (§B-04); attach Pokémon Tools (§B-02); use Abilities (§A-02); retreat once (§A-03).",
          "Attack once, which ends your turn; you may also end your turn without attacking. (§A-01)",
          "Pokémon Checkup happens between turns. (§F)",
        ],
      },
      paragraph(
        "Only one Energy card can be attached per turn, and it must be attached from your hand. (§C)",
      ),
      {
        kind: "list",
        items: [
          "Retreating: discard Energy equal to the Retreat Cost, then swap with a Benched Pokémon. Once per turn. You can't retreat while Asleep or Paralyzed, or with no Benched Pokémon. (§A-03)",
          "Knock Out: a Pokémon whose remaining HP reaches 0 is Knocked Out and discarded with its attached cards. The opponent takes Prize cards for it (normally 1), and the Knocked Out player promotes a new Active Pokémon. (§D, §D-17)",
        ],
      },
      {
        kind: "list",
        ordered: true,
        items: [
          "Take all of your Prize cards.",
          "Your opponent has no Pokémon in play.",
          "Your opponent can't draw at the start of their turn. (§E)",
        ],
      },
      paragraph(
        "Damage, Weakness and Resistance (§A-01 Damage Calculation Order): start from the attack's damage, apply effects on the attacker, then Weakness (if the defender's Weakness type matches the attacker's type, apply its modifier, e.g. ×2), then Resistance (if it matches, apply its modifier, e.g. −30), then effects on the defender.",
      ),
    ],
  },
  {
    id: "energy",
    title: "Energy (Basic vs Special)",
    summary:
      "Energy cards power attacks; attach one per turn. Basic Energy provides a single Pokémon Type with no other effect, while Special Energy adds its own effects and counts toward copy limits.",
    icon: Lightning,
    sticker: "Power up",
    tint: "blue-100",
    officialLink: OFFICIAL_RULES_URL,
    body: [
      {
        kind: "list",
        items: [
          `Basic Energy: only provides one Pokémon Type of Energy and has no other effect. It is exempt from the same-name copy limit; any number can be in your Deck. (GLOSSARY; C4; §C) The 9 Basic types are ${basicEnergyTypes.join(", ")}. (C4)`,
          'Special Energy: an Energy Card with its own rules text or effects; it says "Special Energy". It follows the same-name copy limit (at most 4 copies of any Card Name across all printings). (GLOSSARY; C5; §C)',
          "Only one Energy card can be attached per turn, and it must be attached from your hand. (§C)",
        ],
      },
    ],
  },
  {
    id: "pokemon",
    title: "Pokémon",
    summary:
      "Pokémon Cards have a Pokémon Type, an Evolution Stage and, for many, a Rule Box. Types interact through Weakness and Resistance, and Pokémon evolve from Basic to Stage 1 to Stage 2.",
    icon: Cube,
    sticker: "Types & evolving",
    tint: "blue-200",
    officialLink: OFFICIAL_RULES_URL,
    body: [
      {
        kind: "list",
        items: [
          `Pokémon Type: the elemental type of a Pokémon Card, such as Grass, Fire or Water. (GLOSSARY) The ${pokemonTypes.length} types are ${pokemonTypes.join(", ")}.`,
          "Weakness: if the defender's Weakness type matches the attacker's type, apply its modifier (e.g. ×2). Resistance: if it matches, apply its modifier (e.g. −30). (§A-01)",
        ],
      },
      {
        kind: "list",
        items: [
          "Evolution Stage: where a Pokémon Card sits in its evolution line: Basic, Stage 1 or Stage 2. (GLOSSARY)",
          "A Basic Pokémon can be put into play directly; you need at least 1 Basic Pokémon in your Deck. (C2)",
          "Basic → Stage 1 → Stage 2. (GLOSSARY)",
          "Neither player can evolve on their first turn, and a Pokémon can't evolve the turn it was played or the turn it already evolved. (§A-05)",
          "Evolution keeps Energy, Tools and damage counters. (§A-05)",
        ],
      },
      {
        kind: "list",
        items: [
          'Rule Box Pokémon (§D-18): Pokémon with a "… Rule" box on the card (Pokémon ex, Pokémon V, etc.) have a Rule Box.',
          'Many Rule Boxes give the opponent extra Prize cards. For example, Mega Evolution ex: "When your Mega Evolution ex Pokémon is Knocked Out, your opponent takes 3 Prize cards."',
          "Others restrict deck building instead, like the Radiant Pokémon Rule: you can't have more than 1 Radiant Pokémon in your Deck. (C6)",
          "For any other Rule Box type, the Rule Box on the card says how many Prize cards your opponent takes.",
        ],
      },
    ],
  },
  {
    id: "trainer-categories",
    title: "Trainer Categories",
    summary:
      "Trainer Cards help your Pokémon. There are four Trainer Categories: Item, Supporter, Stadium and Pokémon Tool. (GLOSSARY)",
    icon: Bag,
    sticker: "Trainers",
    tint: "blue-300",
    officialLink: OFFICIAL_RULES_URL,
    body: [
      {
        kind: "list",
        items: [
          "Item: play any number per turn. (§B-01)",
          "Supporter: one per turn. (§B-03)",
          "Stadium: a Stadium stays in play and affects both players; only one Stadium can be played per turn; a Stadium with a different name replaces the one in play, which is discarded; you can't play a Stadium with the same name as the one in play. (§B-04)",
          "Pokémon Tool: attach any number per turn, but only one Tool per Pokémon; it stays attached until that Pokémon is Knocked Out; older \"Pokémon Tool\" cards that say Item are still Tools. (§B-02)",
        ],
      },
    ],
  },
  {
    id: "deck-building",
    title: "Deck building",
    summary:
      "Every Deck must satisfy the Construction Rules in any Format. This app checks C1–C8, marks a saved Deck with any Violation as Draft, and shows what you still need as Wishlist.",
    icon: Stack,
    sticker: "Build right",
    tint: "blue-100",
    officialLink: OFFICIAL_RULES_URL,
    body: [
      paragraph(
        "Card Category: Pokémon, Trainer or Energy. (GLOSSARY) Construction Rules are tracked separately from Format Legality; a Violation is one specific reason a Deck fails a Construction Rule or Format Legality. (GLOSSARY)",
      ),
      {
        kind: "list",
        items: [
          "C1: A Deck has exactly 60 cards.",
          "C2: A Deck has at least 1 Basic Pokémon (category = Pokémon and stage = Basic).",
          "C3: At most 4 copies of any Card Name, counted across all printings.",
          "C4: Basic Energy is exempt from C3 (any number). Basic Energy = energyType Normal. The 9 Basic types are Grass, Fire, Water, Lightning, Psychic, Fighting, Darkness, Metal and Fairy.",
          "C5: Special Energy follows C3. Special Energy = energyType Special.",
          'C6: At most 1 Radiant Pokémon in the whole Deck. Detected by Card Name starting with "Radiant ".',
          "C7: At most 1 ACE SPEC card in the whole Deck. (rarity = ACE SPEC Rare, or a Black & White–or-later printing of one of the 13 Black & White ACE SPECs.)",
          "C8: Prism Star: at most 1 copy of each Prism Star Card Name. Detected by Card Name containing ◇. Only matters in Expanded; no ◇ card is Standard-legal.",
        ],
      },
      paragraph(
        "Card Names are compared normalized: Unicode NFC → trim → collapse internal whitespace → fold typographic apostrophes and quotes → case-insensitive. Suffixes are part of the name. (Card Name normalization; C3)",
      ),
      {
        kind: "list",
        items: [
          'Draft: a saved Deck that has at least one Violation. Saving never runs validation as a gate; a Deck is VALID when it has no Violations. (GLOSSARY; Draft)',
          "Wishlist: a Deck with Missing Copies of at least one Card — copies the Deck needs that your Profile doesn't own. Missing Copies = how many more copies the Deck uses than your Owned Quantity. Wishlist is independent of Draft, and missing cards are never a Violation. (GLOSSARY; Wishlist)",
        ],
      },
    ],
  },
];
