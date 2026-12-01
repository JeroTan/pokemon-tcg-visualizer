import { Command as CommandPrimitive } from "cmdk";
import { MagnifyingGlass, X } from "@phosphor-icons/react";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { IconButton } from "./button";

export function Command({
  className,
  ...props
}: ComponentProps<typeof CommandPrimitive>) {
  return (
    <CommandPrimitive
      className={cn("flex w-full flex-col", className)}
      {...props}
    />
  );
}
export function CommandInput({
  className,
  onClear,
  ...props
}: ComponentProps<typeof CommandPrimitive.Input> & { onClear?: () => void }) {
  return (
    <div className="command-pill flex min-h-11 items-center gap-2 rounded-pill border border-ink bg-surface pl-3 pr-1">
      <MagnifyingGlass size={20} aria-hidden="true" />
      <CommandPrimitive.Input
        className={cn(
          "h-11 w-full min-w-0 bg-transparent text-body",
          className,
        )}
        {...props}
      />
      {props.value && onClear && (
        <IconButton
          aria-label="Clear profile search"
          className="h-11 w-11 border-0 shadow-none"
          onClick={onClear}
        >
          <X size={20} aria-hidden="true" />
        </IconButton>
      )}
    </div>
  );
}
export function CommandList(
  props: ComponentProps<typeof CommandPrimitive.List>,
) {
  return (
    <CommandPrimitive.List
      className="max-h-[320px] overflow-y-auto p-2"
      {...props}
    />
  );
}
export function CommandEmpty(
  props: ComponentProps<typeof CommandPrimitive.Empty>,
) {
  return (
    <CommandPrimitive.Empty
      className="px-2 py-4 text-body text-ink-muted"
      {...props}
    />
  );
}
export function CommandGroup(
  props: ComponentProps<typeof CommandPrimitive.Group>,
) {
  return <CommandPrimitive.Group {...props} />;
}
export function CommandItem({
  className,
  ...props
}: ComponentProps<typeof CommandPrimitive.Item>) {
  return (
    <CommandPrimitive.Item
      className={cn(
        "command-item my-2 flex min-h-11 cursor-pointer items-center gap-2 break-words rounded-field border border-ink bg-surface px-3 py-2 font-bold data-[selected=true]:bg-accent data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-45",
        className,
      )}
      {...props}
    />
  );
}
