import { useRef, useState } from "react";
import { CircleNotch, Trash } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Deck, DeckStore } from "./deck-store";

export function DeleteDeckDialog({
  deck,
  store,
  onClose,
  onDeleted,
  returnFocus,
}: {
  deck: Deck;
  store: DeckStore;
  onClose: () => void;
  onDeleted: (deck: Deck) => void;
  returnFocus: HTMLElement | null;
}) {
  const cancel = useRef<HTMLButtonElement>(null);
  const deleted = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          cancel.current?.focus();
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (!deleted.current && returnFocus?.isConnected) returnFocus.focus();
          else document.getElementById("page-title")?.focus();
        }}
      >
        <DialogTitle className="break-words pr-12 text-h2 font-bold">
          Delete deck '{deck.name}'?
        </DialogTitle>
        <DialogDescription className="mb-6 mt-3 text-ink-muted">
          This removes the Deck and its Cards. You can undo the deletion for 4
          seconds.
        </DialogDescription>
        {error && (
          <p
            role="alert"
            className="mb-4 rounded-field border border-danger bg-danger-soft p-3"
          >
            {error}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-3">
          <Button ref={cancel} onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            disabled={busy}
            aria-busy={busy}
            onClick={async () => {
              setBusy(true);
              try {
                const removed = await store.deleteDeck(deck.id);
                deleted.current = true;
                onDeleted(removed);
              } catch {
                setError(
                  "Your Deck could not be deleted. Check browser storage and try again.",
                );
              } finally {
                setBusy(false);
              }
            }}
          >
            <Trash size={24} aria-hidden="true" />
            Delete deck
            {busy && (
              <CircleNotch size={24} className="spinner" aria-hidden="true" />
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
