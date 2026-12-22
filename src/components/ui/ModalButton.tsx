import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/cn";

/** Figma: Modal/Button 36:42 — full-width modal button.
 *  Primary = lavender, Secondary = white, Ghost = translucent on the gradient
 *  card, Danger = destructive. */
export type ModalButtonVariant = "primary" | "secondary" | "ghost" | "danger";

const variants: Record<ModalButtonVariant, string> = {
  primary:
    "bg-[color:var(--color-bg-brand)] text-[color:var(--color-text-on-brand)] hover:bg-[color:var(--color-bg-brand-hover)]",
  secondary:
    "bg-[color:var(--color-neutral-0)] text-[color:var(--color-neutral-950)] hover:bg-[color:var(--color-neutral-100)]",
  ghost:
    "border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg-subtle)] text-[color:var(--color-text-primary)] hover:bg-[color:var(--color-bg-muted)]",
  danger:
    "bg-[color:var(--color-bg-danger)] text-[color:var(--color-text-on-brand)] hover:bg-[color:var(--color-bg-danger-hover)]",
};

export function ModalButton({
  variant = "primary",
  className,
  children,
  ...rest
}: { variant?: ModalButtonVariant } & ComponentPropsWithoutRef<"button">) {
  return (
    <button
      className={cn(
        "flex min-h-14 w-full cursor-pointer items-center justify-center rounded-[var(--radius-full)] px-5 py-3",
        "text-label-lg transition duration-[var(--t-press)] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50",
        variants[variant],
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
