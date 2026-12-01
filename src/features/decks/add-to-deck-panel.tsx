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
    setNotice((previous) => ({ ...previous, message: "" }));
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
    <section className="panel space-y-4 bg-blue-100">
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
      <AddedToast message={notice.message} serial={notice.serial} />
    </section>
  );
}

function AddedToast({ message, serial }: { message: string; serial: number }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [expiredSerial, setExpiredSerial] = useState(-1);
  const [hovered, setHovered] = useState(false);
  const visible = Boolean(message) && expiredSerial !== serial;
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (visible) {
      if (node.showPopover) node.showPopover();
      else node.removeAttribute("popover");
    } else if (node.hidePopover && node.matches(":popover-open"))
      node.hidePopover();
  }, [visible]);
  useEffect(() => {
    if (!visible || hovered) return;
    const timer = setTimeout(() => setExpiredSerial(serial), 4000);
    return () => clearTimeout(timer);
  }, [serial, visible, hovered]);
  return (
    <>
      <p
        role="status"
        aria-label="Deck notification"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {message}
      </p>
      <p
        ref={ref}
        popover="manual"
        hidden={!visible}
        aria-hidden="true"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className="panel fixed inset-auto bottom-4 left-4 right-4 z-toast m-0 w-[calc(100%-32px)] bg-surface font-bold text-ink sm:left-auto sm:w-[min(440px,calc(100vw-32px))]"
      >
        {message}
      </p>
    </>
  );
}
