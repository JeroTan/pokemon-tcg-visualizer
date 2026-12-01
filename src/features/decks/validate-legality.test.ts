import { expect, test } from "vitest";
import type { Card } from "@/domain/card";
import { validateLegality } from "./validate-legality";
export function card(id = "old", extra: Partial<Card> = {}): Card {
  return {
    id,
    name: "Test",
    number: "1",
    setId: "set",
    setName: "Set",
    category: "Trainer",
    types: [],
    attacks: [],
    abilities: [],
    effect: "Draw 3 cards.",
    legal: { standard: false, expanded: true },
    ...extra,
  };
}
const entry = (snapshot: Card) => ({ cardId: snapshot.id, qty: 1, snapshot });
test.each(["standard", "expanded"] as const)(
  "evaluates the printing's %s base flag",
  (format) => {
    expect(
      validateLegality([entry(card())], format, [], []).map((v) => v.code),
    ).toEqual(format === "standard" ? ["L1"] : []);
  },
);

test("an identical-text current printing makes an older printing legal", () => {
  expect(
    validateLegality(
      [entry(card())],
      "standard",
      [card("new", { legal: { standard: true } })],
      [],
    ),
  ).toEqual([]);
});

test.each([
  ["attacks", [{ name: "Different", cost: [], damage: 10 }]],
  ["attacks", [{ name: "Hit", cost: ["Fire"], damage: 10 }]],
  ["attacks", [{ name: "Hit", cost: [], damage: 20 }]],
  ["attacks", [{ name: "Hit", cost: [], damage: 10, effect: "Draw a card." }]],
  ["abilities", [{ type: "Poke-POWER", name: "Power", effect: "Draw." }]],
  ["abilities", [{ type: "Ability", name: "Other", effect: "Draw." }]],
  ["abilities", [{ type: "Ability", name: "Power", effect: "Discard." }]],
  ["hp", 70],
  ["category", "Trainer"],
] as const)(
  "same-name Pokémon with different %s are not reprints",
  (field, value) => {
    const old = card("old", {
      category: "Pokémon",
      hp: 60,
      attacks: [{ name: "Hit", cost: [], damage: 10 }],
      abilities: [{ type: "Ability", name: "Power", effect: "Draw." }],
    });
    const current = {
      ...old,
      id: "new",
      legal: { standard: true },
      [field]: value,
    } as Card;
    const result = validateLegality([entry(old)], "standard", [current], []);
    expect(result).toHaveLength(1);
    expect(result[0].message).toContain(
      "No legal printing of this exact Pokémon was found",
    );
  },
);

test.each(["standard", "expanded"] as const)(
  "Basic Energy is always legal in %s",
  (format) => {
    expect(
      validateLegality(
        [
          entry(
            card("base", {
              category: "Energy",
              energyKind: "Basic",
              legal: {},
            }),
          ),
        ],
        format,
        [],
        [],
      ),
    ).toEqual([]);
  },
);

test("groups normalized names and text into one violation listing illegal printings only", () => {
  const a = card("a", { name: " Boss’s  Orders " });
  const b = card("b", { name: "boss's orders", effect: " Draw  3 cards. " });
  const legal = card("c", { name: "Other", legal: { standard: true } });
  expect(
    validateLegality([entry(a), entry(b), entry(legal)], "standard", [], []),
  ).toMatchObject([{ kind: "legality", code: "L1", cardIds: ["a", "b"] }]);
});

test("the Expanded ban overrides both a listed printing and its identical-text reprint", () => {
  const banned = card("ban");
  expect(
    validateLegality(
      [entry(banned), entry(card("reprint"))],
      "expanded",
      [],
      [banned],
    ),
  ).toMatchObject([{ code: "L4", cardIds: ["ban", "reprint"] }]);
  expect(
    validateLegality(
      [entry(card("different", { name: "Other" }))],
      "expanded",
      [],
      [banned],
    ),
  ).toEqual([]);
  expect(
    validateLegality(
      [entry({ ...banned, legal: { standard: true } })],
      "standard",
      [],
      [banned],
    ),
  ).toEqual([]);
});

test.each([
  { hp: undefined },
  { attacks: [{ name: "Hit" }] },
  { abilities: [{ name: "Power" }] },
])(
  "incomplete legacy Pokémon rules never establish a reprint: %j",
  (fields) => {
    const old = card("old", { category: "Pokémon", hp: 60, ...fields });
    expect(
      validateLegality(
        [entry(old)],
        "standard",
        [{ ...old, id: "new", legal: { standard: true } }],
        [],
      ),
    ).toHaveLength(1);
  },
);

test("Trainer reprints group despite missing or re-templated text", () => {
  expect(
    validateLegality(
      [entry(card("old", { effect: undefined }))],
      "standard",
      [card("new", { effect: "Re-templated", legal: { standard: true } })],
      [],
    ),
  ).toEqual([]);
});

test("uses the fetched detail for a legacy snapshot of the same printing", () => {
  const old = card("old", {
    category: "Pokémon",
    hp: undefined,
    attacks: [{ name: "Hit" }],
  });
  const detail = {
    ...old,
    hp: 60,
    attacks: [{ name: "Hit", cost: [], damage: 10 }],
  };
  expect(
    validateLegality(
      [entry(old)],
      "standard",
      [detail, { ...detail, id: "new", legal: { standard: true } }],
      [],
    ),
  ).toEqual([]);
});

test("another legal printing already in the Deck is also reprint evidence", () => {
  expect(
    validateLegality(
      [entry(card()), entry(card("new", { legal: { standard: true } }))],
      "standard",
      [],
      [],
    ),
  ).toEqual([]);
});

test("a pre-Black & White card without a legal reprint is illegal in Expanded", () => {
  const old = card("base1-71", {
    name: "Computer Search",
    legal: { standard: false, expanded: false },
  });
  expect(validateLegality([entry(old)], "expanded", [], [])).toMatchObject([
    {
      code: "L2",
      message: expect.stringContaining(
        "not legal in Expanded (Black & White onward)",
      ),
    },
  ]);
});
