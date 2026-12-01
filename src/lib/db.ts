import Dexie from "dexie";

/** Every store opens the same schema, preserving existing Profile and Deck data. */
export function createDatabase(name = "pokemon-tcg-visualizer") {
  const db = new Dexie(name);
  db.version(1).stores({ profiles: "id, name, createdAt", settings: "key" });
  db.version(2).stores({
    profiles: "id, name, createdAt",
    settings: "key",
    decks: "id, profileId",
  });
  db.version(3).stores({
    profiles: "id, name, createdAt",
    settings: "key",
    decks: "id, profileId",
    inventory: "[profileId+cardId], profileId",
  });
  return db;
}
