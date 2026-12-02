import { useEffect, useId, useRef, useState } from "react";
import { Minus, Plus, Trash } from "@phosphor-icons/react";
import { IconButton } from "@/components/ui/button";
import { FieldError } from "@/components/ui/input";

export function QuantityStepper({
  label,
  value,
  onChange,
  min = 0,
  disabled = false,
  announce = true,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void | Promise<boolean>;
  min?: number;
  disabled?: boolean;
  announce?: boolean;
}) {
  const id = useId();
  const savedValue = useRef(value);
  useEffect(() => {
    savedValue.current = value;
  }, [value]);
  const [draft, setDraft] = useState(String(value));
  const [previous, setPrevious] = useState(value);
  const [error, setError] = useState("");
  if (previous !== value) {
    setPrevious(value);
    setDraft(String(value));
  }
  async function change(next: number) {
    if (disabled) return;
    if (!Number.isSafeInteger(next) || next < min) {
      setError(`Use a whole number of ${min} or more.`);
      return;
    }
    setError("");
    setDraft(String(next));
    if (next !== value) {
      try {
        if ((await onChange(next)) === false)
          setDraft(String(savedValue.current));
      } catch {
        setDraft(String(savedValue.current));
      }
    }
  }
  const remove = min === 0 && value === 1;
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="label block">
        Quantity <span className="sr-only">for {label}</span>
      </label>
      <div className="inline-flex max-w-full items-center gap-1 rounded-pill border border-ink bg-surface p-1">
        <IconButton
          type="button"
          aria-label={
            remove ? `Remove ${label}` : `Decrease quantity for ${label}`
          }
          className="shrink-0 border-0 shadow-none"
          disabled={disabled || value <= min}
          onKeyDown={(event) => {
            if (event.repeat) event.preventDefault();
          }}
          onClick={() => change(value - 1)}
        >
          {remove ? (
            <Trash size={20} aria-hidden="true" />
          ) : (
            <Minus size={20} aria-hidden="true" />
          )}
        </IconButton>
        <input
          id={id}
          name="quantity"
          required
          type="number"
          inputMode="numeric"
          min={min}
          step={1}
          value={draft}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className="min-h-11 w-16 min-w-0 rounded-field bg-surface text-center font-bold tabular-nums aria-[invalid=true]:border aria-[invalid=true]:border-danger aria-[invalid=true]:bg-danger-soft"
          onChange={(event) => {
            setDraft(event.target.value);
            setError("");
          }}
          onBlur={() => change(draft.trim() ? Number(draft) : NaN)}
          onKeyDown={(event) => {
            if (["Enter", "ArrowUp", "ArrowDown"].includes(event.key)) {
              event.preventDefault();
              if (event.repeat) return;
              change(
                event.key === "Enter"
                  ? draft.trim()
                    ? Number(draft)
                    : NaN
                  : value + (event.key === "ArrowUp" ? 1 : -1),
              );
            }
          }}
        />
        <IconButton
          type="button"
          aria-label={`Increase quantity for ${label}`}
          className="shrink-0 border-0 shadow-none"
          disabled={disabled || value === Number.MAX_SAFE_INTEGER}
          onKeyDown={(event) => {
            if (event.repeat) event.preventDefault();
          }}
          onClick={() => change(value + 1)}
        >
          <Plus size={20} aria-hidden="true" />
        </IconButton>
      </div>
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
      {announce && (
        <p role="status" aria-live="polite" className="sr-only">
          {label}: {value} {value === 1 ? "copy" : "copies"}.
        </p>
      )}
    </div>
  );
}
