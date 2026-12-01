import type { Table } from "dexie";
import type { Card } from "@/domain/card";
import { createDatabase } from "@/lib/db";

export interface InventoryEntry {
  profileId: string;
  cardId: string;
  qty: number;
  snapshot: Card;
}

/** The sole boundary for reading and writing a Profile's ownership. */
export function createInventoryStore(databaseName = "pokemon-tcg-visualizer") {
  const db = createDatabase(databaseName);
  const inventory: Table<InventoryEntry, [string, string]> =
    db.table("inventory");
  return {
    getOwned(profileId: string, cardId: string) {
      return inventory.get([profileId, cardId]);
    },
    async setOwned(profileId: string, card: Card, qty: number): Promise<void> {
      if (!Number.isSafeInteger(qty) || qty < 0 || qty > 99)
        throw new Error("Use a whole number from 0 to 99.");
      if (qty === 0) await inventory.delete([profileId, card.id]);
      else
        await inventory.put({
          profileId,
          cardId: card.id,
          qty,
          snapshot: card,
        });
    },
    listOwned(profileId: string) {
      return inventory.where("profileId").equals(profileId).toArray();
    },
    async ownedMap(
      profileId: string,
      cardIds: string[],
    ): Promise<Record<string, number>> {
      const entries = await inventory.bulkGet(
        cardIds.map((id) => [profileId, id]),
      );
      return Object.fromEntries(
        cardIds.map((id, index) => [id, entries[index]?.qty ?? 0]),
      );
    },
  };
}
export type InventoryStore = ReturnType<typeof createInventoryStore>;
export const inventoryStore = createInventoryStore();
