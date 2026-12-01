import { expect, test } from "vitest";
import recorded from "@/features/catalog/fixtures/expanded-bans.json";
import absent from "@/features/catalog/fixtures/reset-stamp-206a-404.json";
import cards from "@/features/catalog/fixtures/legality-cards.json";
import { mapCatalogCard } from "@/features/catalog/catalog-client";
import { expandedBans, expandedBannedCards } from "./expanded-bans";
import { cardLegality, validateLegality } from "./validate-legality";

test.each(expandedBans)(
  "resolves $name — $setName $number or records its absence",
  (ban) => {
    if (ban.id) {
      const fixture = recorded.find((c) => c.id === ban.id);
      expect(fixture).toMatchObject({
        name: ban.name,
        localId: ban.number,
        set: { name: ban.setName },
      });
    } else {
      expect(ban).toMatchObject({
        name: "Reset Stamp",
        setName: "Unified Minds",
        number: "206a",
        catalogAbsent: "TCGdex has no record, checked 2026-12-01",
      });
      expect(absent).toMatchObject({
        url: "https://api.tcgdex.net/v2/en/cards/sm11-206a",
        status: 404,
        checked: "2026-12-01",
      });
    }
  },
);
test.each(["bw5-62", "sm11-206", "sm11-253"])(
  "overrides Expanded legality for %s",
  (id) => {
    const card = expandedBannedCards.find((c) => c.id === id)!;
    expect(cardLegality(card, "expanded", [], expandedBannedCards)).toEqual({
      legal: false,
      code: "L4",
    });
  },
);
test("recorded Boss's Orders character printing is legal via its current reprint", () => {
  const old = mapCatalogCard({ ...cards["swsh4.5-58"], category: "Trainer" });
  const current = mapCatalogCard({ ...cards["me01-114"], category: "Trainer" });
  expect(old).toMatchObject({ name: "Boss's Orders", subtitle: "Lysandre" });
  expect(current.name).toBe(old.name);
  expect(cardLegality(old, "standard", [current], expandedBannedCards)).toEqual(
    { legal: true, via: "me01-114" },
  );
  expect(
    validateLegality(
      [{ cardId: old.id, snapshot: old, qty: 1 }],
      "standard",
      [current],
      expandedBannedCards,
    ),
  ).toEqual([]);
});

test("bans an exact Pokémon reprint but permits a different same-name Pokémon", () => {
  const sableye = expandedBannedCards.find((c) => c.id === "bw5-62")!;
  expect(
    cardLegality(
      { ...sableye, id: "identical-reprint", legal: { expanded: true } },
      "expanded",
      [],
      expandedBannedCards,
    ),
  ).toEqual({ legal: false, code: "L4" });
  expect(
    cardLegality(
      {
        ...sableye,
        id: "different-sableye",
        hp: 120,
        attacks: [{ name: "Other", cost: [], damage: 10 }],
        legal: { expanded: true },
      },
      "expanded",
      [],
      expandedBannedCards,
    ),
  ).toEqual({ legal: true, via: undefined });
});

test("an absent synthetic Reset Stamp 206a is banned through the Trainer reprint group", () => {
  const stamp = expandedBannedCards.find((card) => card.id === "sm11-206")!;
  expect(expandedBannedCards.some((card) => card.id === "sm11-206a")).toBe(
    false,
  );
  expect(
    cardLegality(
      { ...stamp, id: "sm11-206a", number: "206a", legal: { expanded: true } },
      "expanded",
      [],
      expandedBannedCards,
    ),
  ).toEqual({ legal: false, code: "L4" });
});
