import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes, Ref } from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "brutal-press inline-flex min-h-11 items-center justify-center gap-2 rounded-pill border border-ink px-4 py-3 text-label font-bold uppercase tracking-[.04em] text-ink",
  {
    variants: {
      variant: {
        primary: "bg-accent",
        secondary: "bg-surface",
        strong: "bg-blue-600 text-white",
        accent: "bg-accent",
        highlight: "bg-accent",
        destructive: "bg-danger text-white",
        ghost: "button-ghost bg-transparent",
      },
    },
    defaultVariants: { variant: "secondary" },
  },
);

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    ref?: Ref<HTMLButtonElement>;
  };
export function Button({
  className,
  variant,
  asChild = false,
  ...props
}: ButtonProps) {
  const Component = asChild ? Slot : "button";
  return (
    <Component
      className={cn(buttonVariants({ variant }), className)}
      {...props}
    />
  );
}

export function IconButton({
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <Button
      className={cn("h-11 w-11 shrink-0 rounded-pill p-0", className)}
      {...props}
    />
  );
}
