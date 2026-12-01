import { expect, test } from "vitest";
import Dexie from "dexie";
import { createInventoryStore } from "./inventory-store";
import { createProfileStore } from "@/features/profiles/profile-store";
import { createDeckStore } from "@/features/decks/deck-store";
import { card } from "./fixture";

test("Owned Quantity and the shared Card snapshot persist per Profile, and zero removes the printing", async () => {
  const name = `inventory-${crypto.randomUUID()}`;
  const store = createInventoryStore(name);
  await store.setOwned("ash", card, 2);
  expect(await createInventoryStore(name).getOwned("ash", card.id)).toEqual({
    profileId: "ash",
    cardId: card.id,
    qty: 2,
    snapshot: card,
  });
  expect(await store.getOwned("misty", card.id)).toBeUndefined();
  expect(await store.listOwned("ash")).toHaveLength(1);
  await store.setOwned("ash", card, 3);
  expect(await store.ownedMap("ash", [card.id, "missing"])).toEqual({
    [card.id]: 3,
    missing: 0,
  });
  expect(await store.ownedMap("misty", [card.id])).toEqual({ [card.id]: 0 });
  await store.setOwned("ash", card, 0);
  expect(await store.getOwned("ash", card.id)).toBeUndefined();
  expect(await store.listOwned("ash")).toEqual([]);
});

test("v2 to v3 keeps Profiles, the active Profile setting and saved Decks", async () => {
  const name = `inventory-migration-${crypto.randomUUID()}`;
  const v2 = new Dexie(name);
  v2.version(2).stores({
    profiles: "id, name, createdAt",
    settings: "key",
    decks: "id, profileId",
  });
  const ash = { id: "ash", name: "Ash", createdAt: 123 };
  const misty = { id: "misty", name: "Misty", createdAt: 456 };
  const deck = {
    id: "deck",
    profileId: "ash",
    name: "Fire",
    format: "standard",
    entries: [{ cardId: card.id, qty: 4, snapshot: card }],
    createdAt: 10,
    updatedAt: 20,
  };
  await v2.table("profiles").bulkAdd([ash, misty]);
  await v2.table("settings").put({ key: "activeProfileId", value: "misty" });
  await v2.table("decks").put(deck);
  v2.close();
  const store = createInventoryStore(name);
  await store.setOwned("ash", card, 2);
  const profiles = createProfileStore(name);
  expect(await profiles.list()).toEqual([ash, misty]);
  expect(await profiles.getActive()).toEqual(misty);
  expect(await createDeckStore(name).getDeck("ash", "deck")).toEqual(deck);
  expect(await store.listOwned("ash")).toEqual([
    { profileId: "ash", cardId: card.id, qty: 2, snapshot: card },
  ]);
});

test("rejects quantities outside 0–99 without changing saved ownership", async () => {
  const store = createInventoryStore(`invalid-${crypto.randomUUID()}`);
  await store.setOwned("ash", card, 2);
  for (const qty of [-1, 100, 1.5, NaN, Infinity])
    await expect(store.setOwned("ash", card, qty)).rejects.toThrow("0 to 99");
  expect((await store.getOwned("ash", card.id))?.qty).toBe(2);
});
