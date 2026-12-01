import { useEffect, useId, useRef, useState, type SubmitEvent } from "react";
import type { Card } from "@/domain/card";
import { Button } from "@/components/ui/button";
import { DeckDialog } from "./deck-dialog";
import { deckStore, type Deck, type DeckStore } from "./deck-store";
import { QuantityStepper } from "./quantity-stepper";

/** Independent of routes and dialogs so the Card page can mount it unchanged. */
export function AddToDeckPanel(props: {
  profileId: string;
  card: Card;
  store?: DeckStore;
}) {
  return <Panel key={`${props.profileId}:${props.card.id}`} {...props} />;
}

function Panel({
  profileId,
  card,
  store = deckStore,
}: {
  profileId: string;
  card: Card;
  store?: DeckStore;
}) {
  const id = useId();
  const [decks, setDecks] = useState<Deck[]>();
  const [selected, setSelected] = useState("");
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [notice, setNotice] = useState({ message: "", serial: 0 });
  const mounted = useRef(true);
  const [returnFocus, setReturnFocus] = useState<HTMLElement | null>(null);
  const select = useRef<HTMLSelectElement>(null);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    let current = true;
    store
      .listDecks(profileId)
      .then((items) => {
        if (current) {
          setDecks(items);
          setSelected(items[0]?.id ?? "");
        }
      })
      .catch(() => {
        if (current)
          setError(
            "Your Decks could not be loaded. Check browser storage and try again.",
          );
      });
    return () => {
      current = false;
    };
  }, [profileId, store, attempt]);
  async function add(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const deck = await store.getDeck(profileId, selected);
      if (!deck) throw new Error("Deck unavailable");
      await store.addCard(deck.id, card, qty);
      if (mounted.current)
        setNotice((previous) => ({
          message: `Added ${qty} × ${card.name} to ${deck.name}.`,
          serial: previous.serial + 1,
        }));
    } catch {
      if (mounted.current)
        setError("The Card could not be added. Choose a Deck and try again.");
    } finally {
      if (mounted.current) setBusy(false);
    }
  }
  return (
    <section className="space-y-4 rounded-panel border bg-blue-100 p-4">
      <h3 id={`${id}-title`}>Add to deck</h3>
      {decks === undefined ? (
        error ? (
          <Button
            onClick={() => {
              setError("");
              setAttempt((value) => value + 1);
            }}
          >
            Try again
          </Button>
        ) : (
          <p>Loading your Decks…</p>
        )
      ) : decks.length ? (
        <form
          aria-labelledby={`${id}-title`}
          onSubmit={add}
          className="space-y-4"
        >
          <div className="space-y-2">
            <label htmlFor={`${id}-deck`} className="label block">
              Deck
            </label>
            <select
              ref={select}
              id={`${id}-deck`}
              name="deck"
              required
              className="min-h-11 w-full min-w-0 rounded-pill border bg-surface px-4 py-2"
              value={selected}
              disabled={busy}
              onChange={(event) => setSelected(event.target.value)}
            >
              {decks.map((deck) => (
                <option key={deck.id} value={deck.id}>
                  {deck.name} ·{" "}
                  {deck.format === "standard" ? "Standard" : "Expanded"}
                </option>
              ))}
            </select>
          </div>
          <QuantityStepper
            label={`${card.name}, ${card.setId} ${card.number}`}
            value={qty}
            min={1}
            disabled={busy}
            onChange={setQty}
          />
          <Button
            type="submit"
            variant="primary"
            disabled={busy}
            aria-busy={busy}
          >
            {busy ? "Adding…" : "Add to deck"}
          </Button>
        </form>
      ) : (
        <>
          <p>No Decks yet for this Profile. Create one to add this Card.</p>
          <Button
            onClick={(event) => {
              setReturnFocus(event.currentTarget);
              setCreating(true);
            }}
          >
            Create deck
          </Button>
        </>
      )}
      {error && (
        <p
          role="alert"
          className="rounded-field border border-danger bg-danger-soft p-3"
        >
          {error}
        </p>
      )}
      <DeckDialog
        open={creating}
        onOpenChange={setCreating}
        profileId={profileId}
        store={store}
        returnFocus={returnFocus}
        onSaved={(deck) => {
          setDecks((previous) => [...(previous ?? []), deck]);
          setSelected(deck.id);
          setCreating(false);
          requestAnimationFrame(() => {
            if (mounted.current) select.current?.focus();
          });
        }}
      />
      <AddedToast key={notice.serial} message={notice.message} />
    </section>
  );
}

function AddedToast({ message }: { message: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [visible, setVisible] = useState(Boolean(message));
  const [hovered, setHovered] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node || !message) return;
    if (node.showPopover) node.showPopover();
    else node.removeAttribute("popover");
  }, [message]);
  useEffect(() => {
    if (!message || hovered) return;
    const timer = setTimeout(() => setVisible(false), 4000);
    return () => clearTimeout(timer);
  }, [message, hovered]);
  return visible ? (
    <p
      ref={ref}
      popover="manual"
      role="status"
      aria-live="polite"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="panel fixed inset-auto bottom-4 left-4 right-4 z-toast m-0 w-[calc(100%-32px)] bg-surface font-bold text-ink sm:left-auto sm:w-[min(440px,calc(100vw-32px))]"
    >
      {message}
    </p>
  ) : null;
}
