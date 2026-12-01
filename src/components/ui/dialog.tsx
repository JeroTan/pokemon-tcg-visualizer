import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "@phosphor-icons/react";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { IconButton } from "./button";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogTitle = DialogPrimitive.Title;
export const DialogDescription = DialogPrimitive.Description;
export function DialogContent({
  className,
  children,
  drawer = false,
  closeLabel = "Close dialog",
  ...props
}: ComponentProps<typeof DialogPrimitive.Content> & {
  drawer?: boolean;
  closeLabel?: string;
}) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="dialog-overlay fixed inset-0 z-dialog bg-[var(--scrim)]" />
      <DialogPrimitive.Content
        className={cn(
          "dialog-panel fixed z-dialog overflow-y-auto overscroll-contain border border-ink bg-surface p-4 shadow-brutal-lg md:p-6",
          drawer
            ? "drawer-panel inset-y-0 left-0 w-[min(320px,calc(100vw-32px))] bg-blue-100"
            : "left-1/2 top-1/2 w-[calc(100%-32px)] max-w-[480px] max-h-[calc(100dvh-32px)] -translate-x-1/2 -translate-y-1/2 rounded-panel",
          className,
        )}
        {...props}
      >
        {children}
        <DialogPrimitive.Close asChild>
          <IconButton
            className="absolute right-4 top-4"
            aria-label={closeLabel}
          >
            <X size={24} aria-hidden="true" />
          </IconButton>
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
