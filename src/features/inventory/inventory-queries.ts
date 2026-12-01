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
