import { ownershipChannelName } from "@/features/inventory/inventory-queries";
import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  inventoryStore,
  type InventoryStore,
} from "@/features/inventory/inventory-store";

/** One bulk lookup for all requested printings; never fetches Catalog data. */
export function useDeckOwnership(
  profileId: string,
  cardIds: readonly string[],
  store: InventoryStore = inventoryStore,
) {
  const client = useQueryClient();
  const ids = [...new Set(cardIds)].sort();
  const query = useQuery({
    queryKey: ["inventory", profileId, "wishlist", ids],
    queryFn: () => store.ownedMap(profileId, ids),
    staleTime: 0,
    networkMode: "always",
    enabled: ids.length > 0,
  });
  useEffect(() => {
    // Returning from another app tab must reread IndexedDB, even if this
    // QueryClient has a cached result and the browser kept the page mounted.
    const refresh = () => {
      if (document.visibilityState === "visible")
        void client.invalidateQueries({ queryKey: ["inventory", profileId] });
    };
    const channel =
      typeof BroadcastChannel === "undefined"
        ? undefined
        : new BroadcastChannel(ownershipChannelName);
    if (channel)
      channel.onmessage = (event: MessageEvent<{ profileId?: string }>) => {
        if (event.data?.profileId === profileId)
          void client.invalidateQueries({ queryKey: ["inventory", profileId] });
      };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      channel?.close();
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [client, profileId]);
  return { ...query, data: ids.length ? query.data : {} };
}
