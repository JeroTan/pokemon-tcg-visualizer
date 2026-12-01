import { expect, test } from "vitest";
import { missingCopies } from "./missing-copies";

test.each([
  { label: "more", owned: 6, missing: 0 },
  { label: "equal", owned: 4, missing: 0 },
  { label: "fewer", owned: 2, missing: 2 },
  { label: "none", owned: undefined, missing: 4 },
  {
    label: "Basic Energy",
    cardId: "energy-1",
    qty: 59,
    owned: 10,
    missing: 49,
  },
])(
  "Missing Copies: $label",
  ({ owned, missing, cardId = "sv01-25", qty = 4 }) => {
    expect(
      missingCopies(
        [{ cardId, qty }],
        owned === undefined ? {} : { [cardId]: owned },
      ),
    ).toEqual({
      entries: [{ cardId, needed: qty, owned: owned ?? 0, missing }],
      totalMissing: missing,
    });
  },
);

test("totals separate printings and counts Basic Energy like every other Card", () => {
  const entries = [
    {
      cardId: "energy-1",
      qty: 59,
      snapshot: { category: "Energy", energyKind: "Basic" },
    },
    { cardId: "sv01-25", qty: 4 },
    { cardId: "sv02-25", qty: 2 },
  ];
  expect(missingCopies(entries, { "energy-1": 10, "sv01-25": 6 })).toEqual({
    entries: [
      { cardId: "energy-1", needed: 59, owned: 10, missing: 49 },
      { cardId: "sv01-25", needed: 4, owned: 6, missing: 0 },
      { cardId: "sv02-25", needed: 2, owned: 0, missing: 2 },
    ],
    totalMissing: 51,
  });
  expect(missingCopies([], {})).toEqual({ entries: [], totalMissing: 0 });
});
