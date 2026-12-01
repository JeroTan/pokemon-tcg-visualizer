import { cardCategories } from "@/domain/card";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";
import {
  useLocation,
  useNavigate,
  useNavigationType,
  useSearchParams,
} from "react-router-dom";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Cards } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import {
  catalogClient,
  pokemonTypes,
  type CardFilters,
} from "./catalog-client";
import { setsQuery } from "./catalog-queries";
import { CatalogFilterShell } from "./catalog-filter-shell";
import { deckStore } from "@/features/decks/deck-store";
import { type CardGridLayout } from "./card-grid";
import { OwnedCardGrid } from "./owned-card-grid";
import { CatalogSkeleton } from "./catalog-loading";
import { CatalogError } from "./catalog-error";
import "./catalog.css";

// Keep return positions by history entry while the separately loaded Card page is mounted.
const positions = new Map<
  string,
  { y: number; id: string; add?: boolean; layout: CardGridLayout }
>();

export default function AllCardsPage({ profileId }: { profileId: string }) {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const decks = useQuery({
    queryKey: ["catalog-tile-decks", profileId],
    queryFn: () => deckStore.listDecks(profileId),
    staleTime: 0,
  });
  const navigationType = useNavigationType();
  const restored = useRef<string | undefined>(undefined);
  const entryKey = useRef(location.key);
  const position =
    navigationType === "POP" ? positions.get(location.key) : undefined;
  const remember = (id: string, layout: CardGridLayout, add = false) => {
    positions.set(location.key, { y: window.scrollY, id, add, layout });
    if (positions.size > 20) positions.delete(positions.keys().next().value!);
  };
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
  const sets = useQuery(setsQuery);
  const unfiltered =
    !filters.name &&
    !filters.category &&
    !filters.types?.length &&
    !filters.setId;
  const newest = useQuery({
    // Session-only: do not persist an image-readiness decision across reloads.
    queryKey: ["catalog-session", "image-ready-set"],
    queryFn: () => catalogClient.newestReleasedSet(),
    enabled: unfiltered,
  });
  const result = useInfiniteQuery({
    queryKey: [
      "catalog",
      "search",
      filters,
      unfiltered ? newest.data?.id : null,
    ],
    enabled: !unfiltered || newest.isSuccess,
    queryFn: async ({ pageParam }) => {
      const latest = unfiltered ? newest.data : undefined;
      const firstPages = latest ? Math.ceil(latest.total / 48) : 0;
      if (latest && pageParam <= firstPages) {
        const page = await catalogClient.searchCards({
          setId: latest.id,
          page: pageParam,
          pageSize: 48,
        });
        return { ...page, nextPage: pageParam + 1 };
      }
      const page = await catalogClient.searchCards({
        ...filters,
        page: pageParam - firstPages,
        pageSize: 48,
        excludeSetId: latest?.id,
      });
      return {
        ...page,
        nextPage: page.nextPage ? page.nextPage + firstPages : undefined,
      };
    },
    initialPageParam: 1,
    getNextPageParam: (page) => page.nextPage,
  });
  const cards = useMemo(() => {
    const unique = new Map(
      result.data?.pages
        .flatMap((page) => page.cards)
        .map((card) => [card.id, card]),
    );
    return [...unique.values()];
  }, [result.data]);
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
  const { isFetching, isFetchNextPageError, fetchNextPage } = result;
  const loadMore = useCallback(() => {
    if (!isFetching && !isFetchNextPageError) void fetchNextPage();
  }, [isFetching, isFetchNextPageError, fetchNextPage]);
  useEffect(() => {
    // A page can contain only excluded Pocket Cards; it is not the end of the Catalog.
    if (!cards.length && result.hasNextPage) loadMore();
  }, [cards.length, result.hasNextPage, loadMore]);
  useLayoutEffect(() => {
    // Updating filters must leave focus in the search/filter control being used.
    if (
      location.key !== entryKey.current ||
      result.isPending ||
      restored.current === location.key
    )
      return;
    restored.current = location.key;
    const frame = requestAnimationFrame(() => {
      document.getElementById("page-title")?.focus({ preventScroll: true });
      window.scrollTo({ top: position?.y ?? 0, behavior: "instant" });
      if (position) {
        document
          .querySelector<HTMLElement>(
            `[${position.add ? "data-add-card-id" : "data-card-id"}="${CSS.escape(position.id)}"]`,
          )
          ?.focus({ preventScroll: true });
      }
    });
    return () => {
      restored.current = undefined;
      cancelAnimationFrame(frame);
    };
  }, [location.key, result.isPending, position]);
  return (
    <>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label mb-3 text-ink-muted">Find your next move</p>
          <h1 id="page-title" tabIndex={-1}>
            All Cards
          </h1>
        </div>
        <span aria-hidden="true" className="sticker">
          The Catalog
        </span>
      </div>
      <p className="mb-6 max-w-prose">
        Explore every Card. Pick the exact set and number that fits your idea.
      </p>
      <CatalogFilterShell
        filters={filters}
        sets={sets.data ?? []}
        onChange={changeFilters}
        count={
          result.isError || (unfiltered && newest.isError)
            ? "Cards unavailable"
            : result.isPending
              ? "Finding Cards…"
              : `${cards.length.toLocaleString()}${result.hasNextPage ? "+" : ""} ${cards.length === 1 && !result.hasNextPage ? "card" : "cards"}${result.hasNextPage ? " loaded" : ""}`
        }
      />
      {sets.isError && (
        <div className="mt-4">
          <CatalogError
            heading="Sets could not be loaded"
            message="Sets could not be loaded. You can still search Cards."
            retry={() => void sets.refetch()}
          />
        </div>
      )}
      <div className="mt-6">
        {unfiltered && newest.isError ? (
          <CatalogError
            message={newest.error.message}
            retry={() => void newest.refetch()}
          />
        ) : result.isPending ? (
          <CatalogSkeleton />
        ) : result.isError && !result.data ? (
          <CatalogError
            message={result.error.message}
            retry={() => void result.refetch()}
          />
        ) : (
          <>
            {!cards.length && !result.hasNextPage && (
              <div className="panel space-y-4 bg-blue-100">
                <Cards size={32} aria-hidden="true" />
                <h2>No cards match</h2>
                <p>Try a different Card Name or clear your filters.</p>
                <Button onClick={() => changeFilters({})}>Clear filters</Button>
              </div>
            )}
            <OwnedCardGrid
              profileId={profileId}
              pages={result.data?.pages ?? []}
              cards={cards}
              search={location.search}
              returnPosition={position}
              onAdd={
                decks.data?.length
                  ? (cardId, layout) => {
                      remember(cardId, layout, true);
                      navigate(
                        `/cards/card/${encodeURIComponent(cardId)}${location.search}`,
                        {
                          state: { catalogOrigin: true, addToDeck: true },
                        },
                      );
                    }
                  : undefined
              }
              hasNextPage={result.hasNextPage}
              fetchNextPage={loadMore}
              onOpen={(cardId, layout) => {
                remember(cardId, layout);
              }}
            />
            {result.isFetchNextPageError && (
              <CatalogError
                message="The next page could not be loaded. Your Cards are still here."
                retry={() => void result.fetchNextPage()}
              />
            )}
            {result.hasNextPage && (
              <Button
                className="my-6"
                disabled={result.isFetchingNextPage}
                onClick={() => void result.fetchNextPage()}
              >
                {result.isFetchingNextPage
                  ? "Loading Cards…"
                  : "Load more Cards"}
              </Button>
            )}
          </>
        )}
      </div>
    </>
  );
}
