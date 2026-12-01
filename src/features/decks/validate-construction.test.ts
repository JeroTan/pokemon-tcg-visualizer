import { expect, test } from "vitest";
import type { Card } from "@/domain/card";
import type { DeckEntry } from "./deck-store";
import { validateConstruction } from "./validate-construction";

export function entry(
  name: string,
  qty: number,
  overrides: Partial<Card> = {},
): DeckEntry {
  const card: Card = {
    id: name,
    name,
    number: "1",
    setId: "sv01",
    setName: "Scarlet & Violet",
    category: "Trainer",
    types: [],
    legal: {},
    attacks: [],
    abilities: [],
    ...overrides,
  };
  return { cardId: card.id, qty, snapshot: card };
}
export function deckWith(entries: DeckEntry[]): DeckEntry[] {
  const total = entries.reduce((sum, item) => sum + item.qty, 0);
  return [
    entry("Pikachu", 1, { category: "Pokémon", stage: "Basic" }),
    ...entries,
    entry("Fire Energy", 59 - total, {
      category: "Energy",
      energyKind: "Basic",
    }),
  ];
}

test.each([59, 60, 61])("requires exactly 60 cards: %i", (total) => {
  const entries = [
    entry("Pikachu", 1, { category: "Pokémon", stage: "Basic" }),
    entry("Fire Energy", total - 1, {
      category: "Energy",
      energyKind: "Basic",
    }),
  ];
  expect(validateConstruction(entries)).toEqual(
    total === 60
      ? []
      : [
          {
            kind: "construction",
            code: "C1",
            message: `You have ${total} cards. ${total < 60 ? "Add" : "Remove"} 1 card to reach 60.`,
            cardIds: entries.map((item) => item.cardId),
          },
        ],
  );
});

test.each([
  ["empty Deck", []],
  [
    "Basic Trainer is not a Basic Pokémon",
    [entry("Trainer", 1, { stage: "Basic" })],
  ],
  [
    "evolved Pokémon",
    [entry("Raichu", 1, { category: "Pokémon", stage: "Stage1" })],
  ],
] as const)("requires a Basic Pokémon: %s", (_label, entries) => {
  expect(validateConstruction(entries)).toContainEqual({
    kind: "construction",
    code: "C2",
    message: "You have 0 Basic Pokémon. Add at least 1 Basic Pokémon.",
    cardIds: entries.map((item) => item.cardId),
  });
});

test.each([
  [
    "copies across printings",
    [
      entry("Boss's Orders", 4, { id: "swsh2-154" }),
      entry("Boss's Orders", 1, { id: "me01-114" }),
    ],
    "Boss's Orders",
  ],
  [
    "Special Energy",
    [
      entry("Double Turbo Energy", 5, {
        category: "Energy",
        energyKind: "Special",
      }),
    ],
    "Double Turbo Energy",
  ],
  [
    "typographic apostrophes",
    [entry("Boss's Orders", 4), entry("Boss’s Orders", 1)],
    "Boss's Orders",
  ],
  [
    "left apostrophe",
    [entry("Boss's Orders", 4), entry("Boss‘s Orders", 1)],
    "Boss's Orders",
  ],
  [
    "modifier apostrophe",
    [entry("Boss's Orders", 4), entry("Bossʼs Orders", 1)],
    "Boss's Orders",
  ],
  [
    "NFC and whitespace and case",
    [entry("Flabébé", 4), entry("  FLABE\u0301BE\u0301  ", 1)],
    "Flabébé",
  ],
  [
    "quotes and internal whitespace",
    [entry('Team "Rocket"', 4), entry(" Team  “Rocket” ", 1)],
    'Team "Rocket"',
  ],
] as const)("limits %s", (_label, entries, name) => {
  expect(validateConstruction(deckWith([...entries]))).toEqual([
    {
      kind: "construction",
      code: "C3",
      message: `You have 5 copies of ${name}. The limit is 4.`,
      cardIds: entries.map((item) => item.cardId),
    },
  ]);
});

test.each([
  [
    "30 Basic Energy",
    [entry("Water Energy", 30, { category: "Energy", energyKind: "Basic" })],
  ],
  ["suffixes stay part of the name", [entry("Mew", 4), entry("Mew ex", 4)]],
  ["four copies", [entry("Boss's Orders", 4)]],
] as const)("allows %s", (_label, entries) => {
  expect(validateConstruction(deckWith([...entries]))).toEqual([]);
});

test.each([
  [
    "two Radiant Pokémon",
    [entry("Radiant Charizard", 1), entry("Radiant Greninja", 1)],
    "C6",
    "You have 2 Radiant Pokémon: Radiant Charizard, Radiant Greninja. The limit is 1.",
  ],
  [
    "two copies of one Radiant",
    [entry("  radiant   Charizard ", 2)],
    "C6",
    "You have 2 Radiant Pokémon:   radiant   Charizard . The limit is 1.",
  ],
] as const)("limits %s", (_label, entries, code, message) => {
  expect(validateConstruction(deckWith([...entries]))).toEqual([
    {
      kind: "construction",
      code,
      message,
      cardIds: entries.map((item) => item.cardId),
    },
  ]);
});

test.each([
  ["Computer Search", "bw7", "bw7-137", true],
  ["Computer Search", "base1", "base1-71", false],
  ["Master Ball", "bw10", "bw10-94", true],
  ["Master Ball", "ex16", "ex16-78", false],
  ["Computer Search", "bog", "bog-1", false],
  ["Master Ball", "np", "np-1", false],
  ["Computer Search", "future-set", "future-set-1", true],
  ["  COMPUTER   SEARCH ", "bw7", "bw7-137", true],
] as const)("ACE SPEC era: %s %s", (name, setId, id, isAce) => {
  const entries = deckWith([
    entry("Prime Catcher", 1, { rarity: "ACE SPEC Rare" }),
    entry(name, 1, { setId, id, rarity: "Rare" }),
  ]);
  expect(validateConstruction(entries)).toEqual(
    isAce
      ? [
          {
            kind: "construction",
            code: "C7",
            message: `You have 2 ACE SPEC cards: Prime Catcher, ${name}. The limit is 1.`,
            cardIds: ["Prime Catcher", id],
          },
        ]
      : [],
  );
});

test("ACE SPEC quantity includes copies of one printing", () => {
  expect(
    validateConstruction(
      deckWith([entry("Prime Catcher", 2, { rarity: "ACE SPEC Rare" })]),
    ),
  ).toEqual([
    {
      kind: "construction",
      code: "C7",
      message: "You have 2 ACE SPEC cards: Prime Catcher. The limit is 1.",
      cardIds: ["Prime Catcher"],
    },
  ]);
});

test.each([
  ["two copies", [entry("Diancie ◇", 2)]],
  [
    "two printings with normalized names",
    [
      entry("Diancie ◇", 1, { id: "one" }),
      entry("  DIANCIE   ◇ ", 1, { id: "two" }),
    ],
  ],
] as const)("Prism Star: %s", (_label, entries) => {
  expect(validateConstruction(deckWith([...entries]))).toEqual([
    {
      kind: "construction",
      code: "C8",
      message:
        "You have 2 copies of Diancie ◇. The limit for this Prism Star Card Name is 1.",
      cardIds: entries.map((item) => item.cardId),
    },
  ]);
});

test("different Prism Star names and regular names have separate limits", () => {
  expect(
    validateConstruction(
      deckWith([
        entry("Diancie", 4),
        entry("Diancie ◇", 1),
        entry("Lunala ◇", 1),
      ]),
    ),
  ).toEqual([]);
});

test("describes a single card in plain language", () => {
  expect(
    validateConstruction([
      entry("Pikachu", 1, { category: "Pokémon", stage: "Basic" }),
    ]),
  ).toEqual([
    {
      kind: "construction",
      code: "C1",
      message: "You have 1 card. Add 59 cards to reach 60.",
      cardIds: ["Pikachu"],
    },
  ]);
});
