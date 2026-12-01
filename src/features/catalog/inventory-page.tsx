import { cardCategories } from "@/domain/card";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Outlet,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Cards, Sliders } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  catalogClient,
  pokemonTypes,
  type CardFilters,
} from "./catalog-client";
import { setsQuery } from "./catalog-queries";
import { FilterBar } from "./filter-bar";
import { CardGrid } from "./card-grid";
import { CatalogSkeleton } from "./catalog-loading";
import { CatalogError } from "./catalog-error";
import "./catalog.css";

export default function InventoryPage() {
  const [params, setParams] = useSearchParams();
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [drawer, setDrawer] = useState(false);
  const saved = useRef<{ y: number; id: string; add?: boolean } | undefined>(
    undefined,
  );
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
  const result = useInfiniteQuery({
    queryKey: ["catalog", "search", filters],
    queryFn: ({ pageParam }) =>
      catalogClient.searchCards({ ...filters, page: pageParam, pageSize: 48 }),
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
    if (id || !saved.current) return;
    const position = saved.current;
    saved.current = undefined;
    // The shell focuses its route heading after navigation. Restore after that effect.
    const frame = requestAnimationFrame(() => {
      window.scrollTo({ top: position.y, behavior: "instant" });
      document
        .querySelector<HTMLElement>(
          `[${position.add ? "data-add-card-id" : "data-card-id"}="${CSS.escape(position.id)}"]`,
        )
        ?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [id, location.key]);
  const filterContent = (
    <FilterBar
      filters={filters}
      sets={sets.data ?? []}
      onChange={changeFilters}
    />
  );
  return (
    <>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label mb-3 text-ink-muted">Find your next move</p>
          <h1 id="page-title" tabIndex={-1}>
            Inventory
          </h1>
        </div>
        <span className="sticker">The Catalog</span>
      </div>
      <p className="mb-6 max-w-prose">
        Explore every Card. Pick the exact set and number that fits your idea.
      </p>
      <div className="lg:sticky lg:top-[var(--nav-height)] lg:z-10">
        <div className="panel bg-blue-100">
          <div className="hidden lg:block">
            <details open>
              <summary className="label cursor-pointer py-2">
                Search &amp; filters
              </summary>
              <div className="catalog-filter-panel pt-4">{filterContent}</div>
            </details>
          </div>
          <div className="lg:hidden">
            <Dialog open={drawer} onOpenChange={setDrawer}>
              <DialogTrigger asChild>
                <Button>
                  <Sliders size={24} aria-hidden="true" />
                  Filters
                </Button>
              </DialogTrigger>
              <DialogContent drawer className="w-[min(480px,calc(100%-24px))]">
                <DialogTitle className="mb-2 pr-12 text-h2 font-bold">
                  Filters
                </DialogTitle>
                <DialogDescription className="mb-6">
                  Narrow the Catalog by name, Category, Type and set.
                </DialogDescription>
                {filterContent}
                <Button
                  variant="strong"
                  className="mt-6"
                  onClick={() => setDrawer(false)}
                >
                  Show Cards
                </Button>
              </DialogContent>
            </Dialog>
          </div>
          <p
            className="mt-3 font-bold tabular-nums"
            role="status"
            aria-live="polite"
            aria-atomic="true"
          >
            {result.isPending
              ? "Finding Cards…"
              : `${cards.length.toLocaleString()}${result.hasNextPage ? "+" : ""} ${cards.length === 1 && !result.hasNextPage ? "card" : "cards"}${result.hasNextPage ? " loaded" : ""}`}
          </p>
        </div>
      </div>
      {sets.isError && (
        <div className="mt-4">
          <CatalogError
            message="Sets could not be loaded. You can still search Cards."
            retry={() => void sets.refetch()}
          />
        </div>
      )}
      <div className="mt-6">
        {result.isPending ? (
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
            <CardGrid
              cards={cards}
              search={location.search}
              onAdd={(cardId) => {
                saved.current = { y: window.scrollY, id: cardId, add: true };
                navigate(
                  `/inventory/card/${encodeURIComponent(cardId)}${location.search}`,
                  {
                    state: { catalogOrigin: true, addToDeck: true },
                  },
                );
              }}
              hasNextPage={result.hasNextPage}
              fetchNextPage={loadMore}
              onOpen={(cardId) => {
                saved.current = { y: window.scrollY, id: cardId };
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
      <Outlet />
    </>
  );
}
