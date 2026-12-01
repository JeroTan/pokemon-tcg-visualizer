import { expect, test } from "vitest";
import { createDeckStore } from "./deck-store";
import { createProfileStore } from "@/features/profiles/profile-store";

async function setup() {
  const name = `decks-${crypto.randomUUID()}`;
  const profiles = createProfileStore(name);
  const ash = await profiles.create("Ash");
  const misty = await profiles.create("Misty");
  return { name, ash, misty, store: createDeckStore(name) };
}

test("creates trimmed Decks, permits duplicate names and persists only each Profile's Decks", async () => {
  const { name, ash, misty, store } = await setup();
  const deck = await store.createDeck(ash.id, {
    name: "  Lugia Box  ",
    format: "standard",
  });
  expect(deck).toMatchObject({
    profileId: ash.id,
    name: "Lugia Box",
    format: "standard",
    entries: [],
  });
  expect(await createDeckStore(name).listDecks(ash.id)).toEqual([deck]);
  expect(await store.listDecks(misty.id)).toEqual([]);
  expect(await store.getDeck(misty.id, deck.id)).toBeUndefined();
  await store.createDeck(ash.id, { name: "Lugia Box", format: "expanded" });
  expect(await store.listDecks(ash.id)).toHaveLength(2);
});

test("v1-to-v2 migration preserves Profiles and activeProfileId while enabling Decks", async () => {
  const { default: Dexie } = await import("dexie");
  const name = `migration-${crypto.randomUUID()}`;
  const v1 = new Dexie(name);
  v1.version(1).stores({ profiles: "id, name, createdAt", settings: "key" });
  const ash = { id: "ash", name: "Ash", createdAt: 123 };
  const misty = { id: "misty", name: "Misty", createdAt: 456 };
  await v1.table("profiles").bulkAdd([ash, misty]);
  await v1.table("settings").put({ key: "activeProfileId", value: "misty" });
  v1.close();
  const store = createDeckStore(name);
  const deck = await store.createDeck(ash.id, {
    name: "Lugia Box",
    format: "standard",
  });
  const profiles = createProfileStore(name);
  expect(await profiles.list()).toEqual([ash, misty]);
  expect(await profiles.getActive()).toEqual(misty);
  expect(await createDeckStore(name).listDecks(ash.id)).toEqual([deck]);
});

test("renames and changes Format persist, and deletion can restore the exact Deck", async () => {
  const { name, ash, store } = await setup();
  const deck = await store.createDeck(ash.id, {
    name: "Lugia",
    format: "standard",
  });
  await store.addCard(
    deck.id,
    {
      id: "swsh2-154",
      name: "Boss's Orders",
      category: "Trainer",
      setId: "swsh2",
      localId: "154",
      trainerType: "Supporter",
      legal: { standard: false, expanded: true },
    },
    4,
  );
  await store.renameDeck(deck.id, "  Lugia Box  ");
  const edited = await store.setFormat(deck.id, "expanded");
  expect(await createDeckStore(name).getDeck(ash.id, deck.id)).toMatchObject({
    name: "Lugia Box",
    format: "expanded",
  });
  expect(edited.updatedAt).toBeGreaterThanOrEqual(deck.updatedAt);
  const deleted = await store.deleteDeck(deck.id);
  expect(await store.listDecks(ash.id)).toEqual([]);
  await store.restoreDeck(deleted);
  expect(await store.getDeck(ash.id, deck.id)).toEqual(edited);
  await expect(store.restoreDeck(deleted)).rejects.toThrow();
});

test("rejects invalid names, missing Decks and unsupported Formats without changing saved data", async () => {
  const { ash, store } = await setup();
  await expect(
    store.createDeck(ash.id, { name: "  ", format: "standard" }),
  ).rejects.toThrow("Enter a deck name");
  await expect(
    store.createDeck(ash.id, { name: "a".repeat(61), format: "standard" }),
  ).rejects.toThrow("60 characters");
  const deck = await store.createDeck(ash.id, {
    name: "a".repeat(60),
    format: "standard",
  });
  await expect(store.renameDeck(deck.id, " ")).rejects.toThrow(
    "Enter a deck name",
  );
  await expect(
    store.setFormat(deck.id, "legacy" as "standard"),
  ).rejects.toThrow("Standard or Expanded");
  await expect(store.renameDeck("missing", "Lugia")).rejects.toThrow(
    "Deck not found",
  );
  expect(await store.getDeck(ash.id, deck.id)).toEqual(deck);
});

test("adds separate printings, accumulates quantities atomically, and removes zero quantities", async () => {
  const { ash, store } = await setup();
  const deck = await store.createDeck(ash.id, {
    name: "Lugia",
    format: "standard",
  });
  const first = {
    id: "swsh2-154",
    name: "Boss's Orders",
    category: "Trainer" as const,
    setId: "swsh2",
    localId: "154",
  };
  const second = { ...first, id: "swsh9-132", setId: "swsh9", localId: "132" };
  await Promise.all([
    store.addCard(deck.id, first, 3),
    store.addCard(deck.id, first),
  ]);
  await store.addCard(deck.id, second);
  expect(
    (await store.getDeck(ash.id, deck.id))?.entries.map(({ cardId, qty }) => ({
      cardId,
      qty,
    })),
  ).toEqual([
    { cardId: "swsh2-154", qty: 4 },
    { cardId: "swsh9-132", qty: 1 },
  ]);
  await store.setQuantity(deck.id, first.id, 0);
  expect((await store.getDeck(ash.id, deck.id))?.entries).toHaveLength(1);
  await store.setQuantity(deck.id, second.id, 65);
  expect((await store.getDeck(ash.id, deck.id))?.entries[0].qty).toBe(65);
  await store.removeCard(deck.id, second.id);
  expect((await store.getDeck(ash.id, deck.id))?.entries).toEqual([]);
});

test("rejects fractional or negative quantities and does not invent missing entries", async () => {
  const { ash, store } = await setup();
  const deck = await store.createDeck(ash.id, {
    name: "Lugia",
    format: "standard",
  });
  const card = {
    id: "xy1-1",
    name: "Venusaur",
    category: "Pokémon" as const,
    setId: "xy1",
    localId: "1",
  };
  for (const qty of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
    await expect(store.addCard(deck.id, card, qty)).rejects.toThrow(
      "whole number",
    );
  }
  await store.addCard(deck.id, card);
  await expect(store.setQuantity(deck.id, card.id, -1)).rejects.toThrow(
    "whole number",
  );
  await expect(store.setQuantity(deck.id, "missing", 2)).rejects.toThrow(
    "Card not found",
  );
  expect((await store.getDeck(ash.id, deck.id))?.entries[0].qty).toBe(1);
});

test("reads existing v2 snapshots as shared Cards without a schema upgrade", async () => {
  const { createDatabase } = await import("@/lib/db");
  const { name, ash, store } = await setup();
  const deck = await store.createDeck(ash.id, {
    name: "Old Deck",
    format: "standard",
  });
  const db = createDatabase(name);
  await db.table("decks").put({
    ...deck,
    entries: [
      {
        cardId: "exu-%3F",
        qty: 2,
        snapshot: {
          name: "Unown",
          category: "Pokemon",
          setId: "exu",
          localId: "%3F",
          stage: "Basic",
        },
      },
    ],
  });
  const expected = {
    id: "exu-%3F",
    name: "Unown",
    category: "Pokémon",
    number: "?",
    setId: "exu",
    setName: "exu",
    types: [],
    stage: "Basic",
    legal: {},
    attacks: [],
    abilities: [],
  };
  expect(
    (await store.getDeck(ash.id, deck.id))?.entries[0].snapshot,
  ).toMatchObject(expected);
  expect((await store.listDecks(ash.id))[0].entries[0].snapshot).toMatchObject(
    expected,
  );
  await store.setQuantity(deck.id, "exu-%3F", 3);
  expect(
    (await createDeckStore(name).getDeck(ash.id, deck.id))?.entries[0].snapshot,
  ).toMatchObject(expected);
  expect(db.verno).toBe(2);
  db.close();
});

test("stores shared Cards with rules text intact and refreshes their snapshot when adding again", async () => {
  const { ash, name, store } = await setup();
  const deck = await store.createDeck(ash.id, {
    name: "Reprints",
    format: "standard",
  });
  const card = {
    id: "base1-4",
    name: "Charizard",
    category: "Pokémon" as const,
    setId: "base1",
    setName: "Base Set",
    number: "4",
    types: ["Fire"],
    legal: { standard: false, expanded: false },
    attacks: [
      {
        name: "Fire Spin",
        effect:
          "Discard 2 Energy cards attached to Charizard in order to use this attack.",
      },
    ],
    abilities: [
      {
        name: "Energy Burn",
        effect: "Turn all Energy attached to Charizard into Fire Energy.",
      },
    ],
  };
  await store.addCard(deck.id, card, 4);
  const trainer = {
    ...card,
    id: "swsh2-154",
    name: "Boss's Orders",
    category: "Trainer" as const,
    number: "154",
    setId: "swsh2",
    setName: "Rebel Clash",
    effect:
      "Switch 1 of your opponent's Benched Pokémon with their Active Pokémon.",
    attacks: [],
    abilities: [],
  };
  await store.addCard(deck.id, trainer);
  const saved = await createDeckStore(name).getDeck(ash.id, deck.id);
  expect(saved?.entries.map((entry) => entry.snapshot)).toEqual([
    card,
    trainer,
  ]);
  await store.addCard(deck.id, { ...card, updated: "2026-12-01" });
  const entry = (await store.getDeck(ash.id, deck.id))?.entries[0];
  expect(entry).toMatchObject({
    qty: 5,
    snapshot: {
      updated: "2026-12-01",
      attacks: card.attacks,
      abilities: card.abilities,
    },
  });
});

test("refreshes snapshots without changing quantities or adding removed Cards", async () => {
  const { ash, store } = await setup();
  const deck = await store.createDeck(ash.id, {
    name: "Refresh",
    format: "standard",
  });
  const old = {
    id: "old",
    name: "Pikachu",
    category: "Pokemon" as const,
    setId: "sv01",
    localId: "1",
  };
  await store.addCard(deck.id, old, 3);
  const saved = (await store.getDeck(ash.id, deck.id))!;
  const updated = await store.refreshSnapshots(deck.id, [
    {
      ...saved.entries[0].snapshot,
      hp: 60,
      legal: { standard: true },
      updated: "2026-12-01",
    },
  ]);
  expect(updated.entries[0]).toMatchObject({
    qty: 3,
    snapshot: { hp: 60, updated: "2026-12-01", legal: { standard: true } },
  });
  await store.removeCard(deck.id, "old");
  expect(
    (await store.refreshSnapshots(deck.id, [updated.entries[0].snapshot]))
      .entries,
  ).toEqual([]);
});

test.each([
  ["Boss's Orders (Lysandre)", "Boss's Orders"],
  [
    "Professor's Research (Professor Magnolia)",
    "Professor's Research (Professor Juniper)",
  ],
])(
  "normalizes legacy %s snapshots on read so C3 counts all character artwork",
  async (first, second) => {
    const { createDatabase } = await import("@/lib/db");
    const { validateConstruction } = await import("./validate-construction");
    const { ash, store, name } = await setup();
    const deck = await store.createDeck(ash.id, {
      name: "Aliases",
      format: "standard",
    });
    const db = createDatabase(name);
    await db
      .table("decks")
      .put({
        ...deck,
        entries: [first, second].map((cardName, i) => ({
          cardId: String(i),
          qty: i === 0 ? 4 : 1,
          snapshot: {
            name: cardName,
            category: "Trainer",
            setId: "swsh2",
            localId: String(i),
          },
        })),
      });
    const read = (await store.getDeck(ash.id, deck.id))!;
    expect(
      validateConstruction(read.entries).filter((v) => v.code === "C3"),
    ).toMatchObject([{ cardIds: ["0", "1"] }]);
    expect(read.entries[0].snapshot.subtitle).toBe(
      first.includes("Lysandre") ? "Lysandre" : "Professor Magnolia",
    );
    db.close();
  },
);
