import { inventoryStore, type InventoryStore } from "./inventory-store";

export function ownedQuery(
  profileId: string,
  cardId: string,
  store: InventoryStore = inventoryStore,
) {
  return {
    queryKey: ["inventory", profileId, "card", cardId],
    queryFn: async () => (await store.getOwned(profileId, cardId)) ?? null,
    staleTime: 0,
  };
}

export const ownershipChannelName = "pokemon-tcg-visualizer:ownership";

/** Invalidation signal only; quantities always come from the Inventory store. */
export function notifyOwnershipChanged(profileId: string) {
  if (typeof BroadcastChannel === "undefined") return;
  try {
    const channel = new BroadcastChannel(ownershipChannelName);
    channel.postMessage({ profileId });
    channel.close();
  } catch {
    // Focus/visibility refresh remains available when messaging is restricted.
  }
}
