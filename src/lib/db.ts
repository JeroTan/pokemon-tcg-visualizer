import Dexie from "dexie";

/** Both stores must open the same versioned schema, including existing v1 data. */
export function createDatabase(name = "pokemon-tcg-visualizer") {
  const db = new Dexie(name);
  db.version(1).stores({ profiles: "id, name, createdAt", settings: "key" });
  db.version(2).stores({
    profiles: "id, name, createdAt",
    settings: "key",
    decks: "id, profileId",
  });
  return db;
}
