import { expect, test } from "vitest";
import { createProfileStore } from "./profile-store";

test("creating a trimmed Profile makes it active and survives a new store instance", async () => {
  const databaseName = `profiles-${crypto.randomUUID()}`;
  const store = createProfileStore(databaseName);
  const ash = await store.create("  Ash  ");
  expect(ash.name).toBe("Ash");
  expect(await store.getActive()).toEqual(ash);
  expect(await createProfileStore(databaseName).getActive()).toEqual(ash);
});

test("rejects blank, overlong, and case-insensitive duplicate Profile names", async () => {
  const store = createProfileStore(`profiles-${crypto.randomUUID()}`);
  await expect(store.create("   ")).rejects.toThrow("Enter a profile name.");
  await expect(store.create("A".repeat(41))).rejects.toThrow("40 characters");
  const ash = await store.create("Ash");
  await expect(store.create("  ash  ")).rejects.toThrow("already exists");
  expect(await store.getActive()).toEqual(ash);
});

test("lists and searches Profiles, and restores a switched Active Profile", async () => {
  const databaseName = `profiles-${crypto.randomUUID()}`;
  const store = createProfileStore(databaseName);
  const ash = await store.create("Ash");
  const misty = await store.create("Misty");
  expect(await store.list()).toEqual([ash, misty]);
  expect(await store.search("  MI ")).toEqual([misty]);
  expect(await store.search("Brock")).toEqual([]);
  await store.setActive(ash.id);
  expect(await createProfileStore(databaseName).getActive()).toEqual(ash);
  await expect(store.setActive("missing")).rejects.toThrow("no longer exists");
  expect(await store.getActive()).toEqual(ash);
});

test("returns no Active Profile for empty storage", async () => {
  expect(
    await createProfileStore(`profiles-${crypto.randomUUID()}`).getActive(),
  ).toBeUndefined();
});

test("recovers the first Profile when the saved Active Profile is missing", async () => {
  const { default: Dexie } = await import("dexie");
  const databaseName = `profiles-${crypto.randomUUID()}`;
  const store = createProfileStore(databaseName);
  const ash = await store.create("Ash");
  // Seed a stale persisted setting as an external storage fixture.
  const fixture = new Dexie(databaseName);
  await fixture.open();
  await fixture
    .table("settings")
    .put({ key: "activeProfileId", value: "removed-profile" });
  fixture.close();
  expect(await store.getActive()).toEqual(ash);
  expect(await createProfileStore(databaseName).getActive()).toEqual(ash);
});
