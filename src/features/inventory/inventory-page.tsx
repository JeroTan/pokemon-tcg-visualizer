import { useCallback, useMemo } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Archive, Cards } from "@phosphor-icons/react";
import { cardCategories, type Card } from "@/domain/card";
import { Button } from "@/components/ui/button";
import {
  pokemonTypes,
  type CardFilters,
  type CatalogSet,
} from "@/features/catalog/catalog-client";
import { CardGrid } from "@/features/catalog/card-grid";
import { FilterBar } from "@/features/catalog/filter-bar";
import { CatalogError } from "@/features/catalog/catalog-error";
import { CatalogSkeleton } from "@/features/catalog/catalog-loading";
import "@/features/catalog/catalog.css";
import {
  inventoryStore,
  type InventoryStore,
} from "./inventory-store";

const ownedListKey = (profileId: string) =>
  ["inventory", profileId, "page", "owned-list"] as const;

/** Filtering runs locally over stored snapshots; Inventory never calls TCGdex. */
function matchesFilters(card: Card, filters: CardFilters): boolean {
  const name = filters.name?.trim().toLowerCase();
  if (name && !card.name.toLowerCase().includes(name)) return false;
  if (filters.category && card.category !== filters.category) return false;
  if (
    filters.types?.length &&
    !filters.types.some((type) => (card.types ?? []).includes(type))
  )
    return false;
  if (filters.setId && card.setId !== filters.setId) return false;
  return true;
}

export function InventoryPage({
  profileId,
  store = inventoryStore,
}: {
  profileId: string;
  store?: InventoryStore;
}) {
  const [params, setParams] = useSearchParams();
  const location = useLocation();

  const owned = useQuery({
    queryKey: ownedListKey(profileId),
    queryFn: () => store.listOwned(profileId),
    staleTime: 0,
  });

  const filters = useMemo<CardFilters>(
    () => ({
      name: params.get("name") || undefined,
      category: cardCategories.find(
        (value) =>
          value ===
          (params.get("category") === "Pokemon"
            ? "Pokémon"
            : params.get("category")),
      ),
      types: pokemonTypes.filter((type) =>
        params.getAll("type").includes(type),
      ),
      setId: params.get("set") || undefined,
    }),
    [params],
  );

  const changeFilters = useCallback(
    (next: CardFilters) => {
      const query = new URLSearchParams();
      if (next.name) query.set("name", next.name);
      if (next.category) query.set("category", next.category);
      next.types?.forEach((type) => query.append("type", type));
      if (next.setId) query.set("set", next.setId);
      setParams(query);
      window.scrollTo({ top: 0, behavior: "instant" });
    },
    [setParams],
  );

  const entries = useMemo(() => owned.data ?? [], [owned.data]);

  const sets = useMemo<CatalogSet[]>(() => {
    const byId = new Map<string, string>();
    for (const entry of entries)
      if (!byId.has(entry.snapshot.setId))
        byId.set(entry.snapshot.setId, entry.snapshot.setName);
    return [...byId.entries()]
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [entries]);

  const filtered = useMemo(
    () => entries.filter((entry) => matchesFilters(entry.snapshot, filters)),
    [entries, filters],
  );

  const totals = useMemo(
    () => ({
      cards: entries.reduce((sum, entry) => sum + entry.qty, 0),
      printings: entries.length,
    }),
    [entries],
  );

  // Opening a tile keeps Inventory filters and marks the Card page origin.
  const cardSearch = useMemo(() => {
    const query = new URLSearchParams(location.search);
    query.delete("from");
    query.set("from", "inventory");
    return `?${query.toString()}`;
  }, [location.search]);

  const isEmpty = !owned.isPending && !owned.isError && entries.length === 0;

  return (
    <>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label mb-3 text-ink-muted">Your Cards, under your Profile</p>
          <h1 id="page-title" tabIndex={-1}>
            Inventory
          </h1>
        </div>
        <span className="sticker">Your Inventory</span>
      </div>
      <p
        className="mb-6 font-bold tabular-nums"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {totals.cards.toLocaleString()}{" "}
        {totals.cards === 1 ? "Card" : "Cards"} ·{" "}
        {totals.printings.toLocaleString()}{" "}
        {totals.printings === 1 ? "printing" : "printings"}
      </p>

      {owned.isPending ? (
        <CatalogSkeleton />
      ) : owned.isError ? (
        <CatalogError
          message="Your Inventory could not be opened."
          retry={() => void owned.refetch()}
        />
      ) : isEmpty ? (
        <section
          className="panel space-y-4 bg-blue-100"
          aria-labelledby="inventory-empty"
        >
          <span className="sticker label">Fresh start</span>
          <Archive size={32} aria-hidden="true" />
          <h2 id="inventory-empty">Your Inventory is empty</h2>
          <p>Cards you own will appear here.</p>
          <Button asChild variant="primary">
            <Link to="/cards">Browse All Cards</Link>
          </Button>
        </section>
      ) : (
        <>
          <div className="lg:sticky lg:top-[var(--nav-height)] lg:z-10">
            <div className="panel bg-blue-100">
              <div className="catalog-filter-panel pt-4">
                <FilterBar
                  filters={filters}
                  sets={sets}
                  onChange={changeFilters}
                />
              </div>
            </div>
          </div>
          <div className="mt-6">
            {filtered.length === 0 ? (
              <div className="panel space-y-4 bg-blue-100">
                <Cards size={32} aria-hidden="true" />
                <h2>No cards match</h2>
                <p>Try a different Card Name or clear your filters.</p>
                <Button onClick={() => changeFilters({})}>Clear filters</Button>
              </div>
            ) : (
              <CardGrid
                key={profileId}
                cards={filtered.map((entry) => entry.snapshot)}
                ownedQuantities={Object.fromEntries(
                  filtered.map((entry): [string, number] => [
                    entry.snapshot.id,
                    entry.qty,
                  ]),
                )}
                search={cardSearch}
                hasNextPage={false}
                fetchNextPage={() => {}}
                onOpen={() => {}}
              />
            )}
          </div>
        </>
      )}
    </>
  );
}
