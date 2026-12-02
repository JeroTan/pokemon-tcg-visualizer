import {
  useCallback,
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
import type { Card, CardSummary } from "@/domain/card";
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
import { CardImage, TypeChips } from "@/features/catalog/card-tile";
import { matchesInventoryFilters } from "@/features/inventory/inventory-filters";
import type { InventoryStore } from "@/features/inventory/inventory-store";
import type { Deck } from "./deck-store";
import { QuantityStepper } from "./quantity-stepper";
import { useFormatLegality } from "./use-format-legality";
import { cardLegality } from "./validate-legality";
import { expandedBannedCards } from "./expanded-bans";
import { CardDragHandle } from "./deck-card-drag";

export interface AddCardsProps {
  deck: Deck;
  inventory: InventoryStore;
  desktop: boolean;
  busy: boolean;
  error: string;
  onClose: () => void;
  onQuantity: (card: Card, qty: number) => Promise<boolean>;
  onResultMessage: (message: string) => void;
  liveRegion: ReactNode;
}

export default function AddCardsPanel(props: AddCardsProps) {
  const content = (
    <>
      <PanelContents {...props} />
      {props.error && (
        <p
          role="alert"
          className="rounded-field border border-danger bg-danger-soft p-3"
        >
          {props.error}
        </p>
      )}
    </>
  );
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
        className="inset-0 w-full max-w-none text-ink"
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
    networkMode: "always",
  });
  const sets = useQuery({ ...setsQuery, enabled: !ownedOnly });
  const {
    result,
    cards: summaries,
    newest,
    unfiltered,
  } = useCatalogSearch(filters, !ownedOnly);
  const cards = useMemo<CardSummary[]>(
    () =>
      ownedOnly
        ? (owned.data ?? [])
            .filter((entry) => matchesInventoryFilters(entry.snapshot, filters))
            .map((entry) => entry.snapshot)
        : summaries,
    [ownedOnly, owned.data, filters, summaries],
  );
  // Observers do not fetch: only mounted ResultCard instances hydrate summaries.
  const details = useQueries({
    queries: cards.map((card) => ({ ...cardQuery(card.id), enabled: false })),
  });
  const fullCards = cards.flatMap((card, i) => {
    const full = "category" in card ? (card as Card) : details[i].data;
    return full ? [full] : [];
  });
  const byId = new Map(fullCards.map((card) => [card.id, card]));
  const legality = useFormatLegality(
    legalOnly
      ? fullCards.map((snapshot) => ({ cardId: snapshot.id, qty: 1, snapshot }))
      : [],
    deck.format,
  );
  const pending = new Set(legality.pendingIds);
  const incomplete = new Set(legality.incompleteIds);
  const unchecked = new Set(
    cards
      .filter(
        (card, i) =>
          incomplete.has(card.id) ||
          (!byId.has(card.id) && (details[i].isError || details[i].isPaused)),
      )
      .map((card) => card.id),
  );
  const visible = cards.filter(
    (card) =>
      !legalOnly ||
      !byId.has(card.id) ||
      pending.has(card.id) ||
      unchecked.has(card.id) ||
      cardLegality(
        byId.get(card.id)!,
        deck.format,
        [...fullCards, ...legality.printings],
        expandedBannedCards,
      ).legal,
  );
  const checking =
    legalOnly &&
    (legality.pending ||
      visible.some((card) => !byId.has(card.id) && !unchecked.has(card.id)));
  const legalityFailed = legalOnly && (legality.error || unchecked.size > 0);
  const error = ownedOnly
    ? owned.isError
    : (unfiltered && newest.isError) || result.isError;
  const loading =
    !error &&
    (ownedOnly
      ? owned.isPending
      : unfiltered
        ? newest.isPending || (newest.isSuccess && result.isPending)
        : result.isPending);
  const count = `${visible.length}${!ownedOnly && result.hasNextPage ? "+" : ""} Cards${checking ? " · Checking legality…" : ""}`;
  const localSets = [
    ...new Map(
      (owned.data ?? []).map((entry) => [
        entry.snapshot.setId,
        { id: entry.snapshot.setId, name: entry.snapshot.setName },
      ]),
    ).values(),
  ].sort((a, b) => a.name.localeCompare(b.name));
  const { isFetching, isFetchNextPageError, fetchNextPage } = result;
  const loadMore = useCallback(() => {
    if (!loading && !checking && !isFetching && !isFetchNextPageError)
      void fetchNextPage();
  }, [loading, checking, isFetching, isFetchNextPageError, fetchNextPage]);
  useLayoutEffect(() => {
    root.current
      ?.querySelector<HTMLInputElement>("input[type=search]")
      ?.focus();
  }, []);
  useEffect(() => {
    onResultMessage(
      error
        ? "Cards could not be loaded. Try again."
        : legalityFailed
          ? "Some Cards could not be checked for legality. Unchecked Cards remain visible."
          : loading
            ? "Finding Cards…"
            : count,
    );
  }, [onResultMessage, error, legalityFailed, loading, count]);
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
              else if (unfiltered && newest.isError) void newest.refetch();
              else void result.refetch();
            }}
          >
            Try again
          </Button>
        </div>
      )}
      {legalityFailed && (
        <div>
          <p>
            Some Cards could not be checked for legality. Unchecked Cards remain
            visible.
          </p>
          <Button onClick={() => void legality.retry()}>Retry legality</Button>
        </div>
      )}
      {!loading && !checking && !error && !visible.length && (
        <p>No cards match. Try other filters.</p>
      )}
      <ResultRows
        key={JSON.stringify([filters, ownedOnly, legalOnly])}
        cards={visible}
        deck={deck}
        fullCards={byId}
        unchecked={legalOnly ? unchecked : new Set()}
        pending={legalOnly ? pending : new Set()}
        draggable={desktop}
        quantities={
          owned.data
            ? Object.fromEntries(
                owned.data.map((entry) => [entry.cardId, entry.qty]),
              )
            : undefined
        }
        busy={busy}
        onQuantity={onQuantity}
        hasNextPage={!ownedOnly && !!result.hasNextPage}
      />
      {!ownedOnly && result.hasNextPage && (
        <div>
          {isFetchNextPageError && (
            <p>The next page could not be loaded. Your Cards are still here.</p>
          )}
          <Button
            disabled={loading || checking || isFetching}
            onClick={
              isFetchNextPageError ? () => void fetchNextPage() : loadMore
            }
          >
            {isFetching ? "Loading Cards…" : "Load more Cards"}
          </Button>
        </div>
      )}
    </div>
  );
}

function ResultRows({
  cards,
  deck,
  fullCards,
  unchecked,
  pending,
  draggable,
  quantities,
  busy,
  onQuantity,
  hasNextPage,
}: {
  cards: CardSummary[];
  deck: Deck;
  fullCards: Map<string, Card>;
  unchecked: Set<string>;
  pending: Set<string>;
  draggable: boolean;
  quantities?: Record<string, number>;
  busy: boolean;
  onQuantity: AddCardsProps["onQuantity"];
  hasNextPage: boolean;
}) {
  const scroll = useRef<HTMLDivElement>(null);
  const [focused, setFocused] = useState<string>();
  const focusedIndex = cards.findIndex((card) => card.id === focused);
  // TanStack Virtual exposes a mutable instance, outside React Compiler memoization.
  // eslint-disable-next-line react-hooks/incompatible-library
  const rows = useVirtualizer({
    count: cards.length,
    getScrollElement: () => scroll.current,
    estimateSize: () => 300,
    initialRect: { width: 320, height: 480 },
    overscan: 2,
    getItemKey: (index) => cards[index].id,
    rangeExtractor: (range) =>
      [
        ...new Set([
          ...defaultRangeExtractor(range),
          ...(focusedIndex >= 0 ? [focusedIndex] : []),
        ]),
      ].sort((a, b) => a - b),
  });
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
        {rows.getVirtualItems().map((row) => {
          const card = cards[row.index];
          return (
            <li
              key={card.id}
              aria-label={`${card.name}, ${card.setId} ${card.number}`}
              aria-posinset={row.index + 1}
              aria-setsize={hasNextPage ? -1 : cards.length}
              data-index={row.index}
              ref={rows.measureElement}
              onFocusCapture={() => setFocused(card.id)}
              className="absolute left-0 top-0 w-full pb-4"
              style={{ transform: `translateY(${row.start}px)` }}
            >
              <ResultCard
                summary={card}
                snapshot={fullCards.get(card.id)}
                qty={
                  deck.entries.find((entry) => entry.cardId === card.id)?.qty ??
                  0
                }
                owned={quantities?.[card.id]}
                ownershipAvailable={!!quantities}
                unchecked={unchecked.has(card.id)}
                pending={pending.has(card.id)}
                draggable={draggable}
                busy={busy}
                onQuantity={onQuantity}
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function ResultCard({
  summary,
  snapshot,
  qty,
  owned,
  ownershipAvailable,
  unchecked,
  pending,
  draggable,
  busy,
  onQuantity,
}: {
  summary: CardSummary;
  snapshot?: Card;
  qty: number;
  owned?: number;
  ownershipAvailable: boolean;
  unchecked: boolean;
  pending: boolean;
  draggable: boolean;
  busy: boolean;
  onQuantity: AddCardsProps["onQuantity"];
}) {
  const detail = useQuery({ ...cardQuery(summary.id), enabled: !snapshot });
  const card = snapshot ?? detail.data;
  const label = `${summary.name}, ${summary.setId} ${summary.number}`;
  return (
    <div className="space-y-3 rounded-panel border-2 bg-surface p-3">
      <div className="flex items-start gap-3">
        {draggable && card && <CardDragHandle card={card} />}
        <div className="w-12 shrink-0">
          <CardImage card={summary} compact />
        </div>
        <div className="min-w-0 flex-1">
          <Link
            className="inline-flex min-h-11 items-center break-words font-bold underline"
            to={`/cards/card/${encodeURIComponent(summary.id)}`}
          >
            {summary.name}
            {summary.subtitle ? ` · ${summary.subtitle}` : ""}
          </Link>
          <p className="break-words text-ink-muted">
            {card?.setName ?? summary.setId} · #{summary.number}
          </p>
          {card && <TypeChips types={card.types} />}
        </div>
      </div>
      {unchecked && <p className="label">Unchecked</p>}
      {pending && <p>Checking this Card’s legality…</p>}
      {!card && (detail.isError || detail.isPaused) && (
        <div>
          <p>Card details unavailable. Other Cards are still available.</p>
          <Button onClick={() => void detail.refetch()}>
            Retry details for {summary.name}
          </Button>
        </div>
      )}
      <p className="label">
        {ownershipAvailable
          ? owned
            ? `OWNED · ${owned}`
            : "NOT OWNED"
          : "Ownership unavailable"}
      </p>
      <p className="font-bold tabular-nums">In deck: {qty}</p>
      <QuantityStepper
        label={label}
        value={qty}
        disabled={busy || !card}
        announce={false}
        onChange={(next) =>
          card ? onQuantity(card, next) : Promise.resolve(false)
        }
      />
    </div>
  );
}
