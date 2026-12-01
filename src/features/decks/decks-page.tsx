import {
  inventoryStore,
  type InventoryStore,
} from "@/features/inventory/inventory-store";
import { useDeckOwnership } from "./use-deck-ownership";
import { missingCopies } from "./missing-copies";
import { WishlistBadge } from "./wishlist";
import { useQueryClient } from "@tanstack/react-query";
import { cardQuery, printingsQuery } from "@/features/catalog/catalog-queries";
import { cardLegality, validateLegality } from "./validate-legality";
import { expandedBannedCards } from "./expanded-bans";
import { DeckStatus } from "./deck-checks";
import { validateConstruction } from "./validate-construction";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  DotsThreeVertical,
  PencilSimple,
  Plus,
  Stack,
  Trash,
  WarningOctagon,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import type { Profile } from "@/features/profiles/profile-store";
import { deckStore, type Deck, type DeckStore } from "./deck-store";
import { DeckDialog } from "./deck-dialog";
import { deckCounts } from "./deck-counts";
import { DeckBreakdown } from "./deck-summary";
import { DeleteDeckDialog } from "./delete-deck-dialog";
import { DeckToast } from "./deck-toast";

export function DecksPage({
  active,
  store = deckStore,
  inventory = inventoryStore,
}: {
  active: Profile;
  store?: DeckStore;
  inventory?: InventoryStore;
}) {
  return (
    <DeckList
      key={active.id}
      active={active}
      store={store}
      inventory={inventory}
    />
  );
}
function DeckList({
  active,
  store,
  inventory,
}: {
  active: Profile;
  store: DeckStore;
  inventory: InventoryStore;
}) {
  const [decks, setDecks] = useState<Deck[]>();
  const ownership = useDeckOwnership(
    active.id,
    decks?.flatMap((deck) => deck.entries.map((entry) => entry.cardId)) ?? [],
    inventory,
  );
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [creating, setCreating] = useState(false);
  const [action, setAction] = useState<{
    kind: "rename" | "delete";
    deck: Deck;
    origin: HTMLElement | null;
  }>();
  const [deleted, setDeleted] = useState<Deck>();
  const [announcement, setAnnouncement] = useState("");
  useEffect(() => {
    let current = true;
    store
      .listDecks(active.id)
      .then((result) => {
        if (current) {
          setDecks(result);
          setError(false);
        }
      })
      .catch(() => {
        if (current) setError(true);
      });
    return () => {
      current = false;
    };
  }, [active.id, store, attempt]);
  const dismiss = useCallback(() => setDeleted(undefined), []);
  function saved(deck: Deck) {
    setDecks((current) => [
      deck,
      ...(current ?? []).filter((item) => item.id !== deck.id),
    ]);
    setCreating(false);
    setAction(undefined);
  }
  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-6">
        <div className="min-w-0 [overflow-wrap:anywhere]">
          <p className="label mb-3 text-ink-muted">{active.name}'s next move</p>
          <h1 id="page-title" tabIndex={-1}>
            Decks
          </h1>
        </div>
        {Boolean(decks?.length) && (
          <Button variant="primary" onClick={() => setCreating(true)}>
            <Plus size={24} aria-hidden="true" />
            Create deck
          </Button>
        )}
      </header>
      {ownership.isError && (
        <div role="alert" className="panel space-y-3 bg-danger-soft">
          <WarningOctagon size={32} aria-hidden="true" />
          <p>
            Your owned Cards could not be loaded. Check browser storage and try
            again to see which Cards you still need.
          </p>
          <Button onClick={() => void ownership.refetch()}>
            Retry ownership
          </Button>
        </div>
      )}
      {error ? (
        <section className="panel space-y-4 bg-danger-soft">
          <WarningOctagon size={32} aria-hidden="true" />
          <h2>Decks could not be opened</h2>
          <p>Check that browser storage is available, then try again.</p>
          <Button onClick={() => setAttempt((n) => n + 1)}>Try again</Button>
        </section>
      ) : !decks ? (
        <p role="status" className="panel bg-bg-subtle">
          Opening your Decks…
        </p>
      ) : decks.length === 0 ? (
        <section className="panel flex flex-col items-start gap-6 bg-blue-100 md:p-8">
          <span className="sticker" aria-hidden="true">
            Your next idea
          </span>
          <Stack size={64} aria-hidden="true" />
          <div className="space-y-3">
            <h2>No decks yet</h2>
            <p>Give your next Deck a name and a place to grow.</p>
          </div>
          <Button variant="primary" onClick={() => setCreating(true)}>
            <Plus size={24} aria-hidden="true" />
            Create deck
          </Button>
        </section>
      ) : (
        <ul className="grid gap-6 md:grid-cols-2 xl:grid-cols-3" role="list">
          {decks.map((deck) => (
            <li key={deck.id}>
              <DeckTile
                deck={deck}
                totalMissing={
                  ownership.data && !ownership.isError
                    ? missingCopies(deck.entries, ownership.data).totalMissing
                    : undefined
                }
                onAction={(kind, origin) => {
                  setAction({ kind, deck, origin });
                }}
              />
            </li>
          ))}
        </ul>
      )}
      <DeckDialog
        open={creating || action?.kind === "rename"}
        onOpenChange={(open) => {
          if (!open) {
            setCreating(false);
            setAction(undefined);
          }
        }}
        profileId={active.id}
        store={store}
        deck={action?.kind === "rename" ? action.deck : undefined}
        onSaved={saved}
        returnFocus={action?.origin}
      />
      {action?.kind === "delete" && (
        <DeleteDeckDialog
          deck={action.deck}
          store={store}
          returnFocus={action.origin}
          onClose={() => setAction(undefined)}
          onDeleted={(deck) => {
            setDecks((current) =>
              current?.filter((item) => item.id !== deck.id),
            );
            setAction(undefined);
            setDeleted(deck);
            setAnnouncement(`Deleted ${deck.name}. Undo available.`);
          }}
        />
      )}
      <div aria-live="polite" role="status" className="sr-only">
        {announcement}
      </div>
      {deleted && (
        <DeckToast
          key={deleted.id}
          deck={deleted}
          onDismiss={dismiss}
          onUndo={async () => {
            await store.restoreDeck(deleted);
            saved(deleted);
            setDeleted(undefined);
            setAnnouncement(`Restored ${deleted.name}.`);
          }}
        />
      )}
    </div>
  );
}
function DeckTile({
  deck,
  totalMissing,
  onAction,
}: {
  deck: Deck;
  totalMissing?: number;
  onAction: (kind: "rename" | "delete", origin: HTMLElement | null) => void;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const pendingAction = useRef<"rename" | "delete" | null>(null);
  const [open, setOpen] = useState(false);
  return (
    <article className="relative min-w-0">
      <Link
        to={`/decks/${deck.id}`}
        className="panel brutal-press block space-y-6 bg-surface"
      >
        <h2 className="break-words pr-12 text-h3">{deck.name}</h2>
        <div className="flex flex-wrap gap-2">
          <span className="label rounded-pill border-2 bg-blue-300 px-3 py-2">
            {deck.format}
          </span>
          <DeckTileStatus deck={deck} />
          {totalMissing !== undefined && (
            <WishlistBadge totalMissing={totalMissing} />
          )}
        </div>
        <p className="text-h2 font-bold tabular-nums">
          {deckCounts(deck).total}/60 <span className="label">Cards</span>
        </p>
        <DeckBreakdown deck={deck} compact />
      </Link>
      <div className="absolute right-3 top-3">
        <Popover
          open={open}
          onOpenChange={(value) => {
            setOpen(value);
          }}
        >
          <PopoverTrigger asChild>
            <Button
              ref={trigger}
              className="h-11 w-11 p-0"
              aria-label={`Actions for ${deck.name}`}
            >
              <DotsThreeVertical size={24} aria-hidden="true" />
            </Button>
          </PopoverTrigger>
          <PopoverContent
            className="w-[200px] space-y-3"
            aria-label={`Actions for ${deck.name}`}
            onCloseAutoFocus={(event) => {
              const kind = pendingAction.current;
              if (kind) {
                event.preventDefault();
                pendingAction.current = null;
                onAction(kind, trigger.current);
              }
            }}
          >
            <Button
              className="w-full justify-start"
              onClick={() => {
                pendingAction.current = "rename";
                setOpen(false);
              }}
            >
              <PencilSimple size={20} aria-hidden="true" />
              Rename
            </Button>
            <Button
              variant="destructive"
              className="w-full justify-start"
              onClick={() => {
                pendingAction.current = "delete";
                setOpen(false);
              }}
            >
              <Trash size={20} aria-hidden="true" />
              Delete
            </Button>
          </PopoverContent>
        </Popover>
      </div>
    </article>
  );
}

function DeckTileStatus({ deck }: { deck: Deck }) {
  const client = useQueryClient();
  const cachedCards = deck.entries.flatMap((e) => {
    const card = client.getQueryData(cardQuery(e.cardId).queryKey);
    return card ? [card] : [];
  });
  const checks = deck.entries.map((e) => {
    const card = cachedCards.find((card) => card.id === e.cardId) ?? e.snapshot;
    const key = printingsQuery(client, card, deck.format).queryKey;
    const state = client.getQueryState(key);
    const data = client.getQueryData(key);
    const complete =
      state?.status === "success" &&
      state.fetchStatus === "idle" &&
      !state.isInvalidated &&
      !data?.incomplete;
    return { card, complete, cards: complete ? (data?.cards ?? []) : [] };
  });
  const printings = [...cachedCards, ...checks.flatMap((check) => check.cards)];
  const evidence = [...deck.entries.map((e) => e.snapshot), ...printings];
  const needsCheck = checks.some((check) => {
    const result = cardLegality(
      check.card,
      deck.format,
      evidence,
      expandedBannedCards,
    );
    return !result.legal && result.code !== "L4" && !check.complete;
  });
  return (
    <DeckStatus
      violations={[
        ...validateConstruction(deck.entries),
        ...validateLegality(
          deck.entries,
          deck.format,
          printings,
          expandedBannedCards,
        ),
      ]}
      unchecked={needsCheck}
    />
  );
}
