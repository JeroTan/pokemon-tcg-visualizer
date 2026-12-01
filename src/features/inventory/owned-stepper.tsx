import { useId, useState } from "react";
import { Minus, Plus, Trash } from "@phosphor-icons/react";
import { IconButton } from "@/components/ui/button";
import { FieldError } from "@/components/ui/input";

export function OwnedStepper({
  value,
  disabled,
  onChange,
}: {
  value: number;
  disabled: boolean;
  onChange: (qty: number) => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState(String(value));
  const [previous, setPrevious] = useState(value);
  const [error, setError] = useState("");
  if (previous !== value) {
    setPrevious(value);
    setDraft(String(value));
  }
  function change(next: number) {
    if (disabled) return;
    if (!Number.isSafeInteger(next) || next < 0 || next > 99) {
      setError("Use a whole number from 0 to 99.");
      return;
    }
    setError("");
    setDraft(String(next));
    if (next !== value) onChange(next);
  }
  const commit = () => change(draft.trim() ? Number(draft) : NaN);
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="label block">
        I own
      </label>
      <p id={`${id}-hint`} className="text-ink-muted">
        0–99 copies. Set to 0 to remove from your Inventory.
      </p>
      <div className="inline-flex max-w-full items-center gap-1 rounded-pill border border-ink bg-surface p-1">
        <IconButton
          type="button"
          aria-label={
            value === 1 ? "Remove Card from Inventory" : "Decrease Owned Quantity"
          }
          className="shrink-0 border-0 shadow-none"
          disabled={disabled || value === 0}
          onKeyDown={(event) => {
            if (event.repeat) event.preventDefault();
          }}
          onClick={() => change(value - 1)}
        >
          {value === 1 ? (
            <Trash size={20} aria-hidden="true" />
          ) : (
            <Minus size={20} aria-hidden="true" />
          )}
        </IconButton>
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={0}
          max={99}
          step={1}
          required
          value={draft}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={`${id}-hint${error ? ` ${id}-error` : ""}`}
          className="min-h-11 w-16 min-w-0 rounded-field bg-surface text-center font-bold tabular-nums aria-[invalid=true]:border aria-[invalid=true]:border-danger aria-[invalid=true]:bg-danger-soft"
          onChange={(event) => {
            setDraft(event.target.value);
            setError("");
          }}
          onBlur={commit}
          onKeyDown={(event) => {
            if (["Enter", "ArrowUp", "ArrowDown"].includes(event.key)) {
              event.preventDefault();
              if (event.repeat) return;
              if (event.key === "Enter") commit();
              else change(value + (event.key === "ArrowUp" ? 1 : -1));
            }
          }}
        />
        <IconButton
          type="button"
          aria-label="Increase Owned Quantity"
          className="shrink-0 border-0 shadow-none"
          disabled={disabled || value === 99}
          onKeyDown={(event) => {
            if (event.repeat) event.preventDefault();
          }}
          onClick={() => change(value + 1)}
        >
          <Plus size={20} aria-hidden="true" />
        </IconButton>
      </div>
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </div>
  );
}
