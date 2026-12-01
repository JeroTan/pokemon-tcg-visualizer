import { useId, useState } from "react";
import { CaretDown, Check } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import type { Format } from "./deck-store";

/** Feature-local shadcn combobox, built on the existing Radix primitives. */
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
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-2">
      <label id={`${id}-label`} htmlFor={id} className="label block">
        Format
      </label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            role="combobox"
            aria-labelledby={`${id}-label`}
            aria-describedby={`${id}-value`}
            aria-expanded={open}
            aria-controls={`${id}-options`}
            disabled={disabled}
            className="w-full justify-between"
          >
            <span id={`${id}-value`}>
              {value === "standard" ? "Standard" : "Expanded"}
            </span>
            <CaretDown size={20} aria-hidden="true" />
          </Button>
        </PopoverTrigger>
        <PopoverContent aria-label="Choose Format">
          <Command label="Search formats" defaultValue={value}>
            <CommandInput autoFocus />
            <CommandList id={`${id}-options`}>
              {(["standard", "expanded"] as const).map((format) => (
                <CommandItem
                  key={format}
                  value={format}
                  onSelect={() => {
                    onChange(format);
                    setOpen(false);
                  }}
                >
                  {format === "standard" ? "Standard" : "Expanded"}
                  {value === format && <Check size={20} aria-hidden="true" />}
                </CommandItem>
              ))}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}
