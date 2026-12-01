import { useEffect, useRef, useState } from "react";
import { ArrowCounterClockwise, X } from "@phosphor-icons/react";
import { Button, IconButton } from "@/components/ui/button";
import type { Deck } from "./deck-store";

export function DeckToast({
  deck,
  onUndo,
  onDismiss,
}: {
  deck: Deck;
  onUndo: () => Promise<void>;
  onDismiss: () => void;
}) {
  const toast = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    // Unsupported browsers retain the same fixed panel without top-layer promotion.
    if (toast.current?.showPopover) toast.current.showPopover();
    else toast.current?.removeAttribute("popover");
  }, []);
  useEffect(() => {
    if (hovered || focused || busy || error) return;
    const timer = setTimeout(onDismiss, 10000);
    return () => clearTimeout(timer);
  }, [hovered, focused, busy, error, onDismiss]);
  function restoreFocus() {
    if (toast.current?.contains(document.activeElement))
      document.getElementById("page-title")?.focus();
  }
  return (
    <div
      ref={toast}
      popover="manual"
      role="region"
      aria-label="Deck notification"
      className="panel fixed inset-auto bottom-4 left-4 right-4 z-toast m-0 w-[calc(100%-32px)] max-h-[calc(100dvh-32px)] overflow-y-auto bg-surface text-ink sm:left-auto sm:w-[min(440px,calc(100vw-32px))]"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          setFocused(false);
      }}
    >
      <p className="break-words pr-12 font-bold">Deleted '{deck.name}'.</p>
      <IconButton
        className="absolute right-3 top-3"
        aria-label="Dismiss notification"
        onClick={() => {
          restoreFocus();
          onDismiss();
        }}
      >
        <X size={20} aria-hidden="true" />
      </IconButton>
      <Button
        className="mt-4"
        disabled={busy}
        onClick={async () => {
          const hadFocus = toast.current?.contains(document.activeElement);
          setBusy(true);
          try {
            await onUndo();
            if (hadFocus) document.getElementById("page-title")?.focus();
          } catch {
            setError("Your Deck could not be restored. Try Undo again.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <ArrowCounterClockwise size={20} aria-hidden="true" />
        Undo
      </Button>
      {error && (
        <p role="alert" className="mt-3">
          {error}
        </p>
      )}
    </div>
  );
}
