import { QueryClient } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import { createStore, del, get, set } from "idb-keyval";
import type { ReactNode } from "react";

const day = 24 * 60 * 60 * 1000;
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: day,
      gcTime: 7 * day,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});
// Catalog data has its own database. Never open or migrate the Profile/Deck database here.
const cacheStore = createStore("pokemon-tcg-catalog-cache", "queries");
const persister = createAsyncStoragePersister({
  storage: {
    async getItem(key) {
      try {
        return (await get<string>(key, cacheStore)) ?? null;
      } catch {
        return null;
      }
    },
    async setItem(key, value) {
      try {
        await set(key, value, cacheStore);
      } catch {
        /* Browsing still works when storage is unavailable. */
      }
    },
    async removeItem(key) {
      try {
        await del(key, cacheStore);
      } catch {
        /* Cache is optional. */
      }
    },
  },
});
export function CatalogQueryProvider({ children }: { children: ReactNode }) {
  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{
        persister,
        maxAge: 7 * day,
        buster: "catalog-v3-reprint-rules",
        dehydrateOptions: {
          shouldDehydrateQuery: (query) =>
            query.queryKey[0] === "catalog" && query.state.status === "success",
        },
      }}
    >
      {children}
    </PersistQueryClientProvider>
  );
}
