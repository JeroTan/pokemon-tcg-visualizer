import { useId, useRef, useState, type SubmitEvent } from "react";
import { CircleNotch } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { FieldError, Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DeckNameError,
  type Deck,
  type DeckStore,
  type Format,
} from "./deck-store";
import { FormatSelect } from "./format-select";

export function DeckDialog({
  open,
  onOpenChange,
  deck,
  profileId,
  store,
  onSaved,
  returnFocus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  deck?: Deck;
  profileId: string;
  store: DeckStore;
  onSaved: (deck: Deck) => void;
  returnFocus?: HTMLElement | null;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        <DeckForm
          key={deck?.id ?? "create"}
          deck={deck}
          profileId={profileId}
          store={store}
          onSaved={onSaved}
          returnFocus={returnFocus}
          onCancel={() => onOpenChange(false)}
        />
      )}
    </Dialog>
  );
}

function DeckForm({
  deck,
  profileId,
  store,
  onSaved,
  onCancel,
  returnFocus,
}: {
  deck?: Deck;
  profileId: string;
  store: DeckStore;
  onSaved: (deck: Deck) => void;
  onCancel: () => void;
  returnFocus?: HTMLElement | null;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const invoker = useRef<HTMLElement | null>(null);
  const [name, setName] = useState(deck?.name ?? "");
  const [format, setFormat] = useState<Format>(deck?.format ?? "standard");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      onSaved(
        deck
          ? await store.renameDeck(deck.id, name)
          : await store.createDeck(profileId, { name, format }),
      );
    } catch (cause) {
      setError(
        cause instanceof DeckNameError
          ? cause.message
          : "Your Deck could not be saved. Check browser storage and try again.",
      );
      requestAnimationFrame(() => input.current?.focus());
    } finally {
      setBusy(false);
    }
  }
  return (
    <DialogContent
      onOpenAutoFocus={() => {
        invoker.current = document.activeElement as HTMLElement;
      }}
      onCloseAutoFocus={(event) => {
        event.preventDefault();
        const target = returnFocus?.isConnected ? returnFocus : invoker.current;
        if (target?.isConnected) target.focus();
      }}
    >
      <DialogTitle className="pr-12 text-h2 font-bold">
        {deck ? "Rename deck" : "Create deck"}
      </DialogTitle>
      <DialogDescription className="mb-6 mt-3 text-ink-muted">
        {deck
          ? "Give your Deck a new name."
          : "Start with a name and choose your Format."}
      </DialogDescription>
      <form noValidate onSubmit={submit} className="space-y-6">
        <div className="space-y-2">
          <label className="label block" htmlFor={`${id}-name`}>
            Deck name (required)
          </label>
          <p id={`${id}-hint`} className="text-ink-muted">
            1–60 characters. Duplicate deck names are allowed.
          </p>
          <Input
            ref={input}
            id={`${id}-name`}
            name="deckName"
            value={name}
            required
            autoComplete="off"
            enterKeyHint="done"
            aria-invalid={Boolean(error)}
            aria-describedby={`${id}-hint${error ? ` ${id}-error` : ""}`}
            onChange={(event) => {
              setName(event.target.value);
              setError("");
            }}
          />
          {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
        </div>
        {!deck && (
          <FormatSelect value={format} onChange={setFormat} disabled={busy} />
        )}
        <div className="flex flex-wrap justify-end gap-3">
          <Button type="button" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={busy}
            aria-busy={busy}
          >
            {deck ? "Save name" : "Create deck"}
            {busy && (
              <CircleNotch size={24} className="spinner" aria-hidden="true" />
            )}
          </Button>
        </div>
      </form>
    </DialogContent>
  );
}
