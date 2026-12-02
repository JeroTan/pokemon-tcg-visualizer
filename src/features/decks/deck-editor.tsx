import { DeckCardDrag, DeckDropZone } from "./deck-card-drag";
import type { Card } from "@/domain/card";
import {
  inventoryStore,
  type InventoryStore,
} from "@/features/inventory/inventory-store";
import { useDeckOwnership } from "./use-deck-ownership";
import { missingCopies } from "./missing-copies";
import { WishlistBadge, CardsToCollect } from "./wishlist";
import { useQueryClient } from "@tanstack/react-query";
import { cardQuery } from "@/features/catalog/catalog-queries";
import { useFormatLegality } from "./use-format-legality";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Cards,
  CaretDown,
  Stack,
  WarningOctagon,
} from "@phosphor-icons/react";
import { cardCategories } from "@/domain/card";
import { CardImage } from "@/features/catalog/card-tile";
import { QuantityStepper } from "./quantity-stepper";
import { Button } from "@/components/ui/button";
import type { Profile } from "@/features/profiles/profile-store";
import {
  deckStore,
  type Deck,
  type DeckStore,
  type Format,
} from "./deck-store";
import { deckCounts } from "./deck-counts";
import { DeckBreakdown } from "./deck-summary";
import { validateConstruction } from "./validate-construction";
import { DeckChecks, DeckStatus } from "./deck-checks";
import { cardRowId } from "./deck-row-id";
import { FormatSelect } from "./format-select";

import AddCardsPanel from "./add-cards-panel";

const desktopQuery = "(min-width: 1280px)";
function subscribeDesktop(callback: () => void) {
  const media = window.matchMedia?.(desktopQuery);
  if (!media) return () => {};
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}
function isDesktop() {
  return window.matchMedia?.(desktopQuery).matches ?? false;
}

export function DeckEditor({
  active,
  store = deckStore,
  inventory = inventoryStore,
}: {
  active: Profile;
  store?: DeckStore;
  inventory?: InventoryStore;
}) {
  const { deckId = "" } = useParams();
  return (
    <Editor
      key={`${active.id}:${deckId}`}
      profileId={active.id}
      deckId={deckId}
      store={store}
      inventory={inventory}
    />
  );
}
function Editor({
  profileId,
  deckId,
  store,
  inventory,
}: {
  profileId: string;
  deckId: string;
  store: DeckStore;
  inventory: InventoryStore;
}) {
  const location = useLocation();
  const desktop = useSyncExternalStore(
    subscribeDesktop,
    isDesktop,
    () => false,
  );
  const mutationQueue = useRef(Promise.resolve());
  const pendingMutations = useRef(0);
  const [panelOpen, setPanelOpen] = useState(false);
  const panelTrigger = useRef<HTMLButtonElement>(null);
  const [resultMessage, setResultMessage] = useState({ text: "", serial: 0 });
  const reportMessage = useCallback(
    (text: string) =>
      setResultMessage((current) => ({ text, serial: current.serial + 1 })),
    [],
  );
  const [deck, setDeck] = useState<Deck>();
  const [announcement, setAnnouncement] = useState({
    saved: "",
    checks: "",
    message: "",
  });
  const lastSavedAnnounced = useRef(0);
  const announceTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const queryClient = useQueryClient();
  const ownership = useDeckOwnership(
    profileId,
    deck?.entries.map((entry) => entry.cardId) ?? [],
    inventory,
  );
  const copies =
    ownership.data && !ownership.isError
      ? missingCopies(deck?.entries ?? [], ownership.data)
      : undefined;
  const legality = useFormatLegality(
    deck?.entries ?? [],
    deck?.format ?? "standard",
  );
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState({ text: "", serial: 0 });
  const mounted = useRef(true);
  const summaryId = useId();
  const cardsHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    let current = true;
    store
      .getDeck(profileId, deckId)
      .then((result) => {
        if (current) {
          setDeck(result);
          setLoaded(true);
        }
      })
      .catch(() => {
        if (current) {
          setError(
            "Your Deck could not be opened. Check browser storage and try again.",
          );
          setLoaded(true);
        }
      });
    return () => {
      current = false;
    };
  }, [profileId, deckId, store, attempt]);
  useEffect(() => {
    if (!loaded) return;
    document.title = `${deck?.name ?? (error ? "Deck" : "Deck not found")} · Decks | Poké·TCG Visualizer`;
  }, [deck?.name, loaded, error, location.key]);
  function mutate(
    change: (current: Deck) => Promise<Deck>,
    message: (updated: Deck) => string,
    failure: string,
    after?: () => void,
  ): Promise<boolean> {
    if (!deck) return Promise.resolve(false);
    pendingMutations.current++;
    setBusy(true);
    setError("");
    setSaved((current) => ({ ...current, text: "" }));
    const result = mutationQueue.current.then(async () => {
      try {
        const current = await store.getDeck(profileId, deckId);
        if (!current) throw new Error("Deck unavailable");
        const updated = await change(current);
        if (mounted.current) {
          setDeck(updated);
          setSaved((current) => ({
            text: message(updated),
            serial: current.serial + 1,
          }));
          after?.();
        }
        return true;
      } catch {
        if (mounted.current) setError(failure);
        return false;
      } finally {
        pendingMutations.current--;
        if (mounted.current) setBusy(pendingMutations.current > 0);
      }
    });
    // Every editor write shares this queue, including format, refresh and drops.
    mutationQueue.current = result.then(() => undefined);
    return result;
  }
  function changeFormat(format: Format) {
    return mutate(
      (current) => store.setFormat(current.id, format),
      () => `Format saved: ${format === "standard" ? "Standard" : "Expanded"}.`,
      "The Format could not be saved. Try again.",
    );
  }
  function changeQuantity(cardId: string, qty: number) {
    const entry = deck?.entries.find((entry) => entry.cardId === cardId);
    if (!entry) return Promise.resolve(false);
    const restoreFocus =
      document.activeElement?.closest("li")?.dataset.cardId === cardId;
    const label = `${entry.snapshot.name}, ${entry.snapshot.setId} ${entry.snapshot.number}`;
    return mutate(
      (current) => store.setQuantity(current.id, cardId, qty),
      () =>
        qty === 0
          ? `Removed ${label} from this Deck.`
          : `${label}: ${qty} ${qty === 1 ? "copy" : "copies"} saved.`,
      "The quantity could not be saved. Try again.",
      () => {
        if (qty === 0 && restoreFocus) cardsHeading.current?.focus();
      },
    );
  }
  function panelQuantity(card: Card, qty: number) {
    const previous =
      deck?.entries.find((entry) => entry.cardId === card.id)?.qty ?? 0;
    const delta = qty - previous;
    return mutate(
      (current) =>
        delta > 0
          ? store.addCard(current.id, card, delta)
          : store.setQuantity(
              current.id,
              card.id,
              Math.max(
                0,
                (current.entries.find((entry) => entry.cardId === card.id)
                  ?.qty ?? 0) + delta,
              ),
            ),
      (updated) =>
        `${delta > 0 ? "Added" : "Removed"} ${card.name}, now ${updated.entries.find((entry) => entry.cardId === card.id)?.qty ?? 0} in deck.`,
      "The quantity could not be saved. Try again.",
    );
  }
  function dropCard(card: Card) {
    void mutate(
      (current) => store.addCard(current.id, card),
      (updated) =>
        `Added ${card.name}, now ${updated.entries.find((entry) => entry.cardId === card.id)!.qty} in deck.`,
      "The quantity could not be saved. Try again.",
    );
  }
  function closePanel() {
    setPanelOpen(false);
    reportMessage("");
    requestAnimationFrame(() => panelTrigger.current?.focus());
  }
  function refreshCards() {
    return mutate(
      async (current) => {
        await queryClient.invalidateQueries({
          queryKey: ["catalog", "card"],
          refetchType: "none",
        });
        const cards = await Promise.all(
          current.entries.map((entry) =>
            queryClient.fetchQuery({
              ...cardQuery(entry.cardId),
              staleTime: 0,
            }),
          ),
        );
        await queryClient.invalidateQueries({
          queryKey: ["catalog", "printing-ids"],
          refetchType: "none",
        });
        await queryClient.invalidateQueries({
          queryKey: ["catalog", "printings"],
        });
        return store.refreshSnapshots(current.id, cards);
      },
      () => "Card data refreshed.",
      "Card data could not be refreshed. Your saved snapshots are unchanged. Try again.",
    );
  }
  const violations = deck
    ? [...validateConstruction(deck.entries), ...legality.violations]
    : [];
  const dataDate = deck?.entries
    .map((e) => e.snapshot.updated?.slice(0, 10))
    .filter((date): date is string => !!date)
    .sort()[0];
  const legalityAnnouncement = [
    legality.violations.map((v) => v.message).join(" "),
    legality.pending ? `Checking… ${legality.pendingNames.join(", ")}.` : "",
    legality.error
      ? `Couldn’t check ${legality.incompleteNames.join(", ")}.`
      : "",
    !legality.pending && !legality.error && !legality.violations.length
      ? "No Format legality violations."
      : "",
  ]
    .filter(Boolean)
    .join(" ");
  const checksMessage = [
    copies
      ? `Missing Copies: ${copies.totalMissing}.`
      : ownership.isError
        ? "Ownership could not be opened."
        : "Checking ownership…",
    "Deck checks: Construction:",
    validateConstruction(deck?.entries ?? [])
      .map((v) => v.message)
      .join(" ") || "No Construction violations.",
    "Format legality:",
    legalityAnnouncement,
  ].join(" ");
  useEffect(() => {
    clearTimeout(announceTimer.current);
    const timer = setTimeout(() => {
      const freshSaved =
        saved.text && saved.serial !== lastSavedAnnounced.current
          ? saved.text
          : "";
      lastSavedAnnounced.current = saved.serial;
      setAnnouncement({
        saved: freshSaved,
        checks: checksMessage,
        message: "",
      });
    }, 300);
    announceTimer.current = timer;
    return () => clearTimeout(timer);
  }, [saved, checksMessage]);
  useEffect(() => {
    if (!panelOpen || !resultMessage.text) return;
    clearTimeout(announceTimer.current);
    const timer = setTimeout(
      () =>
        setAnnouncement({ saved: "", checks: "", message: resultMessage.text }),
      300,
    );
    announceTimer.current = timer;
    return () => clearTimeout(timer);
  }, [resultMessage, panelOpen]);
  const liveRegion = (
    <div
      role="status"
      aria-label="Deck check updates"
      aria-live="polite"
      aria-atomic="true"
      className={
        announcement.saved
          ? !desktop && panelOpen
            ? "text-ink"
            : "text-ink-muted"
          : "sr-only"
      }
    >
      <span>{announcement.saved}</span>
      <span className="sr-only">
        {announcement.message || announcement.checks}
      </span>
    </div>
  );
  const summaryPanel = deck ? (
    <aside
      className={`panel space-y-6 bg-blue-100 ${panelOpen ? "" : "xl:sticky xl:top-[calc(var(--nav-height)+24px)] xl:max-h-[calc(100dvh-var(--nav-height)-48px)] xl:overflow-y-auto"}`}
      aria-label="Deck summary"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2>Summary</h2>
        <Button
          className="xl:hidden"
          aria-expanded={expanded}
          aria-controls={summaryId}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? "Hide summary" : "Show summary"}
          <CaretDown size={20} aria-hidden="true" />
        </Button>
      </div>
      <div className="flex flex-wrap gap-2">
        <DeckStatus
          violations={violations}
          pending={legality.pending}
          incomplete={legality.error}
        />
        {copies && <WishlistBadge totalMissing={copies.totalMissing} />}
      </div>
      <p className="font-bold tabular-nums">
        {copies
          ? `Missing Copies: ${copies.totalMissing}`
          : ownership.isError
            ? "Ownership could not be opened."
            : "Checking ownership…"}
      </p>
      {ownership.isError && (
        <Button onClick={() => void ownership.refetch()}>
          Retry ownership
        </Button>
      )}
      <p className="text-display font-bold tabular-nums">
        {deckCounts(deck).total}/60
        <span className="label ml-2">Cards</span>
      </p>
      <div
        id={summaryId}
        className={`${expanded ? "block" : "hidden"} space-y-6 xl:block`}
      >
        {copies && copies.totalMissing > 0 && (
          <CardsToCollect entries={deck.entries} copies={copies} />
        )}
        <DeckBreakdown deck={deck} />
        <FormatSelect
          value={deck.format}
          onChange={(format) => {
            void changeFormat(format);
          }}
          disabled={busy}
        />
        <Button
          disabled={busy || !deck.entries.length}
          onClick={() => void refreshCards()}
        >
          Refresh card data
        </Button>
        <DeckChecks
          announce={false}
          violations={violations}
          updated={dataDate}
          pendingNames={legality.pendingNames}
          incompleteNames={legality.incompleteNames}
          pending={legality.pending}
          incomplete={legality.error}
          cardNames={Object.fromEntries(
            deck.entries.map((entry) => [
              entry.cardId,
              `${entry.snapshot.name}, ${entry.snapshot.setName} ${entry.snapshot.number}`,
            ]),
          )}
        />
      </div>
      {error && !panelOpen && (
        <p
          role="alert"
          className="rounded-field border border-danger bg-danger-soft p-3"
        >
          {error}
        </p>
      )}
    </aside>
  ) : null;
  const cardsPanel = deck ? (
    <DeckDropZone enabled={desktop && panelOpen}>
      <h2 id="deck-cards" ref={cardsHeading} tabIndex={-1}>
        Cards in this Deck
      </h2>
      {deck.entries.length ? (
        cardCategories.map((category) => {
          const entries = deck.entries.filter(
            (entry) => entry.snapshot.category === category,
          );
          return entries.length ? (
            <section key={category} className="space-y-4">
              <h3>{category}</h3>
              <ul role="list" className="space-y-4">
                {entries.map(({ cardId, snapshot, qty }) => (
                  <li
                    key={cardId}
                    id={cardRowId(cardId)}
                    tabIndex={-1}
                    data-card-id={cardId}
                    className="flex flex-wrap items-center gap-4 rounded-panel border-2 bg-bg-subtle p-4"
                  >
                    <div className="w-16 shrink-0">
                      <CardImage card={snapshot} compact />
                    </div>
                    <div className="min-w-0 flex-1 basis-[128px]">
                      <p className="break-words font-bold">
                        {snapshot.name}
                        {snapshot.subtitle ? ` · ${snapshot.subtitle}` : ""}
                      </p>
                      <p className="break-words text-ink-muted">
                        {snapshot.setName} · #{snapshot.number}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold tabular-nums">
                        {copies
                          ? `Own ${ownership.data?.[cardId] ?? 0} / ${qty}`
                          : "Ownership unavailable"}
                      </span>
                      {copies &&
                        (copies.entries.find((entry) => entry.cardId === cardId)
                          ?.missing ?? 0) > 0 && (
                          <span className="label rounded-pill border-2 bg-danger-soft px-3 py-2 tabular-nums">
                            {
                              copies.entries.find(
                                (entry) => entry.cardId === cardId,
                              )!.missing
                            }{" "}
                            missing
                          </span>
                        )}
                    </div>
                    <QuantityStepper
                      label={`${snapshot.name}, ${snapshot.setId} ${snapshot.number}`}
                      value={qty}
                      disabled={busy}
                      announce={false}
                      onChange={(next) => {
                        return changeQuantity(cardId, next);
                      }}
                    />
                  </li>
                ))}
              </ul>
            </section>
          ) : null;
        })
      ) : (
        <div className="rounded-panel border border-dashed bg-bg-subtle p-6">
          <Cards size={32} className="mb-4" aria-hidden="true" />
          <h3>No Cards yet</h3>
          <p className="mt-3 text-ink-muted">
            Explore All Cards to plan your next Deck.
          </p>
          <Button asChild className="mt-6">
            <Link to="/cards">Browse All Cards</Link>
          </Button>
        </div>
      )}
    </DeckDropZone>
  ) : null;
  return (
    <DeckCardDrag onAdd={dropCard} onMessage={reportMessage}>
      <div className="space-y-8">
        <Button asChild>
          <Link to="/decks">
            <ArrowLeft size={20} aria-hidden="true" />
            Back to Decks
          </Link>
        </Button>
        <h1 id="page-title" tabIndex={-1}>
          {deck?.name ?? (!loaded || error ? "Deck" : "Deck not found")}
        </h1>
        {deck && (
          <Button
            ref={panelTrigger}
            aria-expanded={panelOpen}
            onClick={() => (panelOpen ? closePanel() : setPanelOpen(true))}
          >
            Add cards
          </Button>
        )}
        {(!panelOpen || desktop) && liveRegion}
        {!loaded ? (
          <p role="status" className="panel bg-bg-subtle">
            Opening your Deck…
          </p>
        ) : !deck ? (
          <section
            className={`panel space-y-4 ${error ? "bg-danger-soft" : "bg-blue-100"}`}
          >
            {error ? (
              <>
                <WarningOctagon size={32} aria-hidden="true" />
                <p role="alert">{error}</p>
                <Button
                  onClick={() => {
                    setError("");
                    setLoaded(false);
                    setAttempt((n) => n + 1);
                  }}
                >
                  Try again
                </Button>
              </>
            ) : (
              <>
                <Stack size={32} aria-hidden="true" />
                <p>
                  This Deck is unavailable for the Active Profile. Choose a Deck
                  from your list.
                </p>
              </>
            )}
          </section>
        ) : (
          <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_320px]">
            {desktop ? (
              <>
                {panelOpen ? (
                  <>
                    <div className="min-w-0 space-y-8">
                      {cardsPanel}
                      {summaryPanel}
                    </div>
                    <>
                      <AddCardsPanel
                        deck={deck}
                        inventory={inventory}
                        desktop
                        busy={busy}
                        error={error}
                        onClose={closePanel}
                        onQuantity={panelQuantity}
                        onResultMessage={reportMessage}
                        liveRegion={liveRegion}
                      />
                    </>
                  </>
                ) : (
                  <>
                    {cardsPanel}
                    {summaryPanel}
                  </>
                )}
              </>
            ) : (
              <>
                {summaryPanel}
                {cardsPanel}
                {panelOpen && (
                  <>
                    <AddCardsPanel
                      deck={deck}
                      inventory={inventory}
                      desktop={false}
                      busy={busy}
                      error={error}
                      onClose={closePanel}
                      onQuantity={panelQuantity}
                      onResultMessage={reportMessage}
                      liveRegion={liveRegion}
                    />
                  </>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </DeckCardDrag>
  );
}
