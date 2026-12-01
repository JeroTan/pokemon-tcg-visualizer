import { useId } from "react";
import type { Format } from "./deck-store";

/**
 * Styled native <select> for Deck Format. Native controls work inside modal
 * dialogs (no portal stacking/z-index issues), keep keyboard + screen-reader
 * semantics, and provide touch-friendly pickers on mobile. Props unchanged.
 */
export function FormatSelect({
  value,
  onChange,
  disabled = false,
}: {
  value: Format;
  onChange: (format: Format) => void;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="label block">
        Format
      </label>
      <select
        id={id}
        name="format"
        value={value}
        disabled={disabled}
        className="min-h-11 w-full min-w-0 rounded-pill border border-ink bg-surface py-2 pl-4 pr-8 text-body"
        onChange={(event) => onChange(event.target.value as Format)}
      >
        <option value="standard">Standard</option>
        <option value="expanded">Expanded</option>
      </select>
    </div>
  );
}
