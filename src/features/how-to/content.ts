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
 * (Advanced Player's Rulebook Ver. 3.4) and Construction Rules C1–C8; terms
 * follow GLOSSARY.md. Every fact here is checked against those sources; no
 * rules are added. This app's Draft and Wishlist meanings follow GLOSSARY.md.
 * Source citations live in each topic's `sources`, not in learner-facing text.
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
  /** Source citations, rendered once as a muted "Source: …" line. */
  sources: string[];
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

/** Basic Energy types (docs/rules.md C4; Advanced Player's Rulebook §C). */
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

const APR = "Advanced Player's Rulebook Ver. 3.4";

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
    sources: [APR],
    body: [
      paragraph("A Deck has exactly 60 cards."),
      {
        kind: "list",
        items: [
          "Each player shuffles their Deck and draws 7 cards.",
          "Put a Basic Pokémon face down as your Active Pokémon. If your hand has no Basic Pokémon, it's revealed and reshuffled, and your opponent may draw extra cards.",
          "You may bench up to 5 more Basic Pokémon.",
          "Set 6 Prize cards face down.",
          "Both players turn their Pokémon face up and the game starts.",
        ],
      },
      {
        kind: "list",
        ordered: true,
        items: [
          "Draw a card at the start of your turn. A player loses if they can't draw at the beginning of their turn.",
          "Take actions in any order: put Basic Pokémon onto your Bench, up to 5; evolve a Pokémon; play Items freely; play one Supporter; play one Stadium; attach Pokémon Tools; use Abilities; retreat once.",
          "Once during your turn, you may attach one Energy card from your hand to one of your Pokémon. Some card effects can attach extra Energy.",
          "Attack once, which ends your turn; you may also end your turn without attacking.",
          "Pokémon Checkup happens between turns.",
        ],
      },
      {
        kind: "list",
        items: [
          "Retreating: discard Energy equal to the Retreat Cost, then swap with a Benched Pokémon. Once per turn. You can't retreat while Asleep or Paralyzed, or with no Benched Pokémon.",
          "Knock Out: a Pokémon whose remaining HP reaches 0 is Knocked Out and discarded with its attached cards. The opponent takes Prize cards for it (normally 1), and the Knocked Out player promotes a new Active Pokémon.",
        ],
      },
      {
        kind: "list",
        ordered: true,
        items: [
          "Take all of your Prize cards.",
          "Your opponent has no Pokémon in play.",
          "Your opponent can't draw at the start of their turn.",
        ],
      },
      paragraph(
        "Damage, Weakness and Resistance order: start from the attack's damage, apply effects on the attacker, then Weakness (if the defender's Weakness type matches the attacker's type, apply its modifier, e.g. ×2), then Resistance (if it matches, apply its modifier, e.g. −30), then effects on the defender.",
      ),
    ],
  },
  {
    id: "energy",
    title: "Energy (Basic vs Special)",
    summary:
      "Energy cards power attacks. Once during your turn, you may attach one Energy card from your hand to one of your Pokémon; some card effects can attach extra Energy. Basic Energy provides a single Pokémon Type with no other effect, while Special Energy adds its own effects and counts toward copy limits.",
    icon: Lightning,
    sticker: "Power up",
    tint: "blue-100",
    officialLink: OFFICIAL_RULES_URL,
    sources: [APR],
    body: [
      {
        kind: "list",
        items: [
          "Once during your turn, you may attach one Energy card from your hand to one of your Pokémon. Some card effects can attach extra Energy.",
          `Basic Energy: only provides one Pokémon Type of Energy and has no other effect. It is exempt from the same-name copy limit; any number can be in your Deck. The 9 Basic types are ${basicEnergyTypes.join(", ")}.`,
          'Special Energy: an Energy Card with its own rules text or effects; it says "Special Energy". It follows the same-name copy limit (at most 4 copies of any Card Name across all printings).',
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
    sources: [APR],
    body: [
      {
        kind: "list",
        items: [
          `Pokémon Type: the elemental type of a Pokémon Card, such as Grass, Fire or Water. The ${pokemonTypes.length} types are ${pokemonTypes.join(", ")}.`,
          "Weakness: if the defender's Weakness type matches the attacker's type, apply its modifier (e.g. ×2). Resistance: if it matches, apply its modifier (e.g. −30).",
        ],
      },
      {
        kind: "list",
        items: [
          "Evolution Stage: where a Pokémon Card sits in its evolution line: Basic, Stage 1 or Stage 2.",
          "A Basic Pokémon can be put into play directly.",
          "Basic → Stage 1 → Stage 2.",
          "Neither player can evolve on their first turn, and a Pokémon can't evolve the turn it was played or the turn it already evolved.",
          "Evolution keeps Energy, Tools and damage counters.",
        ],
      },
      {
        kind: "list",
        items: [
          'Rule Box Pokémon: Pokémon with a "… Rule" box on the card (Pokémon ex, Pokémon V, etc.) have a Rule Box.',
          'Many Rule Boxes give the opponent extra Prize cards. For example, Mega Evolution ex: "When your Mega Evolution ex Pokémon is Knocked Out, your opponent takes 3 Prize cards."',
          "Others restrict deck building instead, like the Radiant Pokémon Rule: you can't have more than 1 Radiant Pokémon in your Deck.",
          "For any other Rule Box type, the Rule Box on the card says how many Prize cards your opponent takes.",
        ],
      },
    ],
  },
  {
    id: "trainer-categories",
    title: "Trainer Categories",
    summary:
      "Trainer Cards help your Pokémon. There are four Trainer Categories: Item, Supporter, Stadium and Pokémon Tool.",
    icon: Bag,
    sticker: "Trainers",
    tint: "blue-300",
    officialLink: OFFICIAL_RULES_URL,
    sources: [APR],
    body: [
      {
        kind: "list",
        items: [
          "Item: play any number per turn.",
          "Supporter: one per turn.",
          "Stadium: a Stadium stays in play and affects both players; only one Stadium can be played per turn; a Stadium with a different name replaces the one in play, which is discarded; you can't play a Stadium with the same name as the one in play.",
          "Pokémon Tool: attach any number per turn, but only one Tool per Pokémon; it stays attached until that Pokémon is Knocked Out; older \"Pokémon Tool\" cards that say Item are still Tools.",
        ],
      },
    ],
  },
  {
    id: "deck-building",
    title: "Deck building",
    summary:
      "Every Deck must satisfy the Construction Rules in any Format. This app checks these rules, marks a saved Deck with any Violation as Draft, and shows what you still need as Wishlist.",
    icon: Stack,
    sticker: "Build right",
    tint: "blue-100",
    officialLink: OFFICIAL_RULES_URL,
    sources: [APR, "Pokémon TCG Construction Rules"],
    body: [
      paragraph(
        "Card Category: Pokémon, Trainer or Energy. Construction Rules are tracked separately from Format Legality; a Violation is one specific reason a Deck fails a Construction Rule or Format Legality.",
      ),
      {
        kind: "list",
        items: [
          "A Deck has exactly 60 cards.",
          "A Deck has at least 1 Basic Pokémon.",
          "At most 4 copies of any Card Name, counted across all printings.",
          "Basic Energy is exempt from the 4-copy limit (any number). Basic Energy provides one Pokémon Type of Energy and has no other effect; the 9 Basic types are Grass, Fire, Water, Lightning, Psychic, Fighting, Darkness, Metal and Fairy.",
          "Special Energy follows the 4-copy limit.",
          "At most 1 Radiant Pokémon in the whole Deck.",
          "At most 1 ACE SPEC card in the whole Deck.",
          "Prism Star: at most 1 copy of each Prism Star (◇) card. Only matters in Expanded; no ◇ card is Standard-legal.",
        ],
      },
      paragraph(
        'Card Names are compared ignoring capital letters and apostrophe style. "Mew" and "Mew ex" are different names.',
      ),
      {
        kind: "list",
        items: [
          "Draft: a saved Deck that has at least one Violation. Saving never runs validation as a gate; a Deck is VALID when it has no Violations.",
          "Wishlist: a Deck with Missing Copies of at least one Card — copies the Deck needs that your Profile doesn't own. Missing Copies = how many more copies the Deck uses than your Owned Quantity. Wishlist is independent of Draft, and missing cards are never a Violation.",
        ],
      },
    ],
  },
];
