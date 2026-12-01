import { CardDragHandle } from "./deck-card-drag";
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Link } from "react-router-dom";
import { useQueries, useQuery } from "@tanstack/react-query";
import { defaultRangeExtractor, useVirtualizer } from "@tanstack/react-virtual";
import type { Card } from "@/domain/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { CatalogFilterShell } from "@/features/catalog/catalog-filter-shell";
import { useCatalogSearch } from "@/features/catalog/use-catalog-search";
import { cardQuery, setsQuery } from "@/features/catalog/catalog-queries";
import type { CardFilters } from "@/features/catalog/catalog-client";
import { CardImage } from "@/features/catalog/card-tile";
import { matchesInventoryFilters } from "@/features/inventory/inventory-filters";
import type { InventoryStore } from "@/features/inventory/inventory-store";
import type { Deck } from "./deck-store";
import { QuantityStepper } from "./quantity-stepper";
import { useFormatLegality } from "./use-format-legality";
import { cardLegality } from "./validate-legality";
import { expandedBannedCards } from "./expanded-bans";

export interface AddCardsProps {
  deck: Deck;
  inventory: InventoryStore;
  desktop: boolean;
  busy: boolean;
  onClose: () => void;
  onQuantity: (card: Card, qty: number) => void;
  onResultMessage: (message: string) => void;
  liveRegion: ReactNode;
}

export default function AddCardsPanel(props: AddCardsProps) {
  const content = <PanelContents {...props} />;
  return props.desktop ? (
    <aside
      aria-label="Add cards"
      className="panel min-w-0 space-y-4 bg-blue-100 xl:sticky xl:top-[calc(var(--nav-height)+24px)] xl:max-h-[calc(100dvh-var(--nav-height)-48px)] xl:overflow-y-auto"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2>Add cards</h2>
        <Button onClick={props.onClose} aria-label="Close Add cards">
          Close
        </Button>
      </div>
      {content}
    </aside>
  ) : (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) props.onClose();
      }}
    >
      <DialogContent
        drawer
        className="inset-0 w-full max-w-none"
        closeLabel="Close Add cards"
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        <DialogTitle className="mb-3 pr-12 text-h2 font-bold">
          Add cards
        </DialogTitle>
        <DialogDescription className="mb-4">
          Find Cards and change their quantity in this Deck.
        </DialogDescription>
        {props.liveRegion}
        {content}
      </DialogContent>
    </Dialog>
  );
}

function PanelContents({
  desktop,
  deck,
  inventory,
  busy,
  onQuantity,
  onResultMessage,
}: AddCardsProps) {
  const root = useRef<HTMLDivElement>(null);
  const [filters, setFilters] = useState<CardFilters>({});
  const [ownedOnly, setOwnedOnly] = useState(false);
  const [legalOnly, setLegalOnly] = useState(false);
  const owned = useQuery({
    queryKey: ["inventory", deck.profileId, "page", "owned-list"],
    queryFn: () => inventory.listOwned(deck.profileId),
    staleTime: 0,
  });
  const sets = useQuery({ ...setsQuery, enabled: !ownedOnly });
  const {
    result,
    cards: summaries,
    newest,
    unfiltered,
  } = useCatalogSearch(filters, !ownedOnly);
  const details = useQueries({
    queries: ownedOnly ? [] : summaries.map((card) => cardQuery(card.id)),
  });
  const cards = useMemo(
    () =>
      ownedOnly
        ? (owned.data ?? [])
            .filter((entry) => matchesInventoryFilters(entry.snapshot, filters))
            .map((entry) => entry.snapshot)
        : details.flatMap((query) => (query.data ? [query.data] : [])),
    [ownedOnly, owned.data, filters, details],
  );
  const legality = useFormatLegality(
    legalOnly
      ? cards.map((snapshot) => ({ cardId: snapshot.id, snapshot, qty: 1 }))
      : [],
    deck.format,
  );
  const visible = cards.filter(
    (card) =>
      !legalOnly ||
      cardLegality(
        card,
        deck.format,
        [...cards, ...legality.printings],
        expandedBannedCards,
      ).legal,
  );
  const localSets = [
    ...new Map(
      (owned.data ?? []).map((entry) => [
        entry.snapshot.setId,
        { id: entry.snapshot.setId, name: entry.snapshot.setName },
      ]),
    ).values(),
  ].sort((a, b) => a.name.localeCompare(b.name));
  const loading = ownedOnly
    ? owned.isPending
    : result.isPending || details.some((query) => query.isPending);
  const error = ownedOnly
    ? owned.isError
    : result.isError ||
      (unfiltered && newest.isError) ||
      details.some((query) => query.isError);
  const count = `${visible.length}${!ownedOnly && result.hasNextPage ? "+" : ""} Cards${legalOnly && legality.pending ? " · Checking legality…" : ""}`;
  useLayoutEffect(() => {
    root.current
      ?.querySelector<HTMLInputElement>("input[type=search]")
      ?.focus();
  }, []);
  useEffect(() => {
    onResultMessage(
      error
        ? "Cards could not be loaded. Try again."
        : loading
          ? "Finding Cards…"
          : count,
    );
  }, [onResultMessage, error, loading, count]);
  // A fully filtered page (including a Pocket-only page) must not end browsing.
  useEffect(() => {
    if (
      !ownedOnly &&
      !loading &&
      !visible.length &&
      result.hasNextPage &&
      !result.isFetching &&
      !result.isFetchNextPageError
    )
      void result.fetchNextPage();
  }, [ownedOnly, loading, visible.length, result]);
  return (
    <div ref={root} className="min-w-0 space-y-4">
      <CatalogFilterShell
        compact
        filters={filters}
        onChange={setFilters}
        sets={ownedOnly ? localSets : (sets.data ?? [])}
        count={count}
        ariaLabel="Find Cards for this Deck"
      />
      <div className="flex flex-wrap gap-2">
        <Button
          aria-pressed={ownedOnly}
          className={ownedOnly ? "bg-accent" : ""}
          onClick={() => setOwnedOnly(!ownedOnly)}
        >
          My Inventory only
        </Button>
        <Button
          aria-pressed={legalOnly}
          className={legalOnly ? "bg-accent" : ""}
          onClick={() => setLegalOnly(!legalOnly)}
        >
          Legal in {deck.format === "standard" ? "Standard" : "Expanded"}
        </Button>
      </div>
      {owned.isError && <p>Ownership unavailable.</p>}
      {loading && <p>Finding Cards…</p>}
      {error && (
        <div>
          <p>Cards could not be loaded.</p>
          <Button
            onClick={() => {
              if (ownedOnly) void owned.refetch();
              else {
                void result.refetch();
                void newest.refetch();
                details
                  .filter((q) => q.isError)
                  .forEach((q) => void q.refetch());
              }
            }}
          >
            Try again
          </Button>
        </div>
      )}
      {legalOnly && legality.error && (
        <div>
          <p>Some Cards could not be checked for legality.</p>
          <Button onClick={() => void legality.retry()}>Retry legality</Button>
        </div>
      )}
      {!loading && !error && !visible.length && (
        <p>No cards match. Try other filters.</p>
      )}
      <ResultRows
        draggable={desktop}
        key={JSON.stringify([filters, ownedOnly, legalOnly])}
        cards={visible}
        deck={deck}
        quantities={
          owned.isError
            ? undefined
            : Object.fromEntries(
                (owned.data ?? []).map((entry) => [entry.cardId, entry.qty]),
              )
        }
        busy={busy}
        onQuantity={onQuantity}
        hasNextPage={!ownedOnly && !!result.hasNextPage}
        loadMore={() => {
          if (!result.isFetching && !result.isFetchNextPageError)
            void result.fetchNextPage();
        }}
      />
      {!ownedOnly && result.hasNextPage && (
        <Button
          disabled={result.isFetching}
          onClick={() => void result.fetchNextPage()}
        >
          {result.isFetching ? "Loading Cards…" : "Load more Cards"}
        </Button>
      )}
    </div>
  );
}

function ResultRows({
  draggable,
  cards,
  deck,
  quantities,
  busy,
  onQuantity,
  hasNextPage,
  loadMore,
}: {
  draggable: boolean;
  cards: Card[];
  deck: Deck;
  quantities?: Record<string, number>;
  busy: boolean;
  onQuantity: AddCardsProps["onQuantity"];
  hasNextPage: boolean;
  loadMore: () => void;
}) {
  const scroll = useRef<HTMLDivElement>(null);
  const [focused, setFocused] = useState<number>();
  // TanStack Virtual exposes a mutable instance; this component must stay uncompiled.
  // eslint-disable-next-line react-hooks/incompatible-library
  const rows = useVirtualizer({
    count: cards.length,
    getScrollElement: () => scroll.current,
    estimateSize: () => 240,
    initialRect: { width: 320, height: 480 },
    overscan: 2,
    getItemKey: (index) => cards[index].id,
    rangeExtractor: (range) =>
      [
        ...new Set([
          ...defaultRangeExtractor(range),
          ...(focused !== undefined && focused < cards.length ? [focused] : []),
        ]),
      ].sort((a, b) => a - b),
  });
  const items = rows.getVirtualItems();
  const last = items.at(-1)?.index;
  useEffect(() => {
    if (hasNextPage && last !== undefined && last >= cards.length - 2)
      loadMore();
  }, [last, cards.length, hasNextPage, loadMore]);
  return (
    <div
      ref={scroll}
      className="max-h-[60dvh] overflow-y-auto overscroll-contain p-2"
    >
      <ul
        role="list"
        aria-label="Add cards results"
        className="relative"
        style={{ height: rows.getTotalSize() }}
      >
        {items.map((row) => {
          const card = cards[row.index];
          const qty =
            deck.entries.find((entry) => entry.cardId === card.id)?.qty ?? 0;
          const label = `${card.name}, ${card.setId} ${card.number}`;
          const owned = quantities?.[card.id] ?? 0;
          return (
            <li
              key={card.id}
              aria-label={label}
              aria-posinset={row.index + 1}
              aria-setsize={hasNextPage ? -1 : cards.length}
              data-index={row.index}
              ref={rows.measureElement}
              onFocusCapture={() => setFocused(row.index)}
              className="absolute left-0 top-0 w-full pb-4"
              style={{ transform: `translateY(${row.start}px)` }}
            >
              <div className="space-y-3 rounded-panel border-2 bg-surface p-3">
                <div className="flex items-start gap-3">
                  {draggable && <CardDragHandle card={card} />}
                  <div className="w-12 shrink-0">
                    <CardImage card={card} compact />
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link
                      className="block break-words font-bold underline"
                      to={`/cards/card/${encodeURIComponent(card.id)}`}
                    >
                      {card.name}
                      {card.subtitle ? ` · ${card.subtitle}` : ""}
                    </Link>
                    <p className="break-words text-ink-muted">
                      {card.setName} · #{card.number}
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {card.types.map((type) => (
                        <span
                          className="label rounded-pill border-2 px-2"
                          key={type}
                        >
                          {type}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
                <p className="label">
                  {quantities
                    ? owned
                      ? `OWNED · ${owned}`
                      : "NOT OWNED"
                    : "Ownership unavailable"}
                </p>
                <p className="font-bold tabular-nums">In deck: {qty}</p>
                <QuantityStepper
                  label={label}
                  value={qty}
                  disabled={busy}
                  announce={false}
                  onChange={(next) => onQuantity(card, next)}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
