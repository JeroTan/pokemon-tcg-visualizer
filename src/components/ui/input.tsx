import type { InputHTMLAttributes, Ref } from "react";
import { WarningCircle } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

export function Input({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { ref?: Ref<HTMLInputElement> }) {
  return (
    <input
      className={cn(
        "h-11 w-full min-w-0 rounded-field border border-ink bg-surface px-3 text-body aria-[invalid=true]:border-danger aria-[invalid=true]:bg-danger-soft disabled:cursor-not-allowed disabled:opacity-45",
        className,
      )}
      {...props}
    />
  );
}

export function FieldError({
  id,
  children,
}: {
  id: string;
  children: React.ReactNode;
}) {
  return (
    <p
      id={id}
      role="alert"
      className="flex items-start gap-2 text-body font-medium"
    >
      <WarningCircle size={20} className="mt-1 shrink-0" aria-hidden="true" />
      {children}
    </p>
  );
}
