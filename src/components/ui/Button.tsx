import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Paddi / Button.
 *
 *  Straight from the library (Figma 13:386):
 *
 *    "Primary actions use Primary; one per view. Secondary for
 *     alternatives, Ghost for low-emphasis actions in toolbars and
 *     tables, Danger for destructive actions."
 *
 *  Sizes are Small 32px for dense tables and toolbars, Medium 40px by
 *  default, Large 48px for forms and marketing. Padding, radius and
 *  label style all come from the tokens rather than from numbers
 *  typed in here: 16/10 padding, radius-md, Label/Medium.
 *
 *  Focus shows the 4px ring the system asks for. Small is below the
 *  44px touch minimum by design — it is only for pointer-dense
 *  surfaces, so the room's own controls use Medium or Large.
 */
export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-[var(--space-8)] " +
  "rounded-[var(--radius-full)] active:scale-[0.96] font-sans whitespace-nowrap cursor-pointer " +
  "transition duration-[var(--t-press)] ease-[var(--ease)] " +
  "focus-visible:outline-none " +
  "focus-visible:ring-4 focus-visible:ring-[color:var(--color-border-focus)]/40 " +
  "focus-visible:border-[color:var(--color-border-focus)] " +
  "disabled:cursor-not-allowed " +
  "disabled:bg-[color:var(--color-bg-disabled)] " +
  "disabled:text-[color:var(--color-text-disabled)] " +
  "disabled:border-transparent";

const variants: Record<ButtonVariant, string> = {
  primary:
    "border border-transparent bg-[color:var(--color-bg-brand)] text-[color:var(--color-text-on-brand)] " +
    "hover:bg-[color:var(--color-bg-brand-hover)] active:bg-[color:var(--color-bg-brand-pressed)]",
  secondary:
    "border border-[color:var(--color-border-default)] bg-[color:var(--color-bg-surface)] text-[color:var(--color-text-primary)] " +
    "hover:bg-[color:var(--color-bg-subtle)] active:bg-[color:var(--color-bg-muted)]",
  ghost:
    "border border-transparent bg-transparent text-[color:var(--color-text-brand)] " +
    "hover:bg-[color:var(--color-bg-brand-subtle)] active:bg-[color:var(--color-bg-brand-subtle-hover)] " +
    "disabled:bg-transparent",
  danger:
    "border border-transparent bg-[color:var(--color-bg-danger)] text-[color:var(--color-text-on-brand)] " +
    "hover:bg-[color:var(--color-bg-danger-hover)]",
};

/** Height comes from the padding, as it does in the library. */
const sizes: Record<ButtonSize, string> = {
  sm: "px-[var(--space-12)] py-[var(--space-6)] text-label-sm",
  md: "px-[var(--space-16)] py-[var(--space-10)] text-label-md",
  lg: "px-[var(--space-20)] py-[var(--space-12)] text-label-lg",
};

type CommonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
  children: ReactNode;
};

export function Button({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className,
  children,
  ...rest
}: CommonProps & ComponentPropsWithoutRef<"button">) {
  return (
    <button
      className={cn(base, variants[variant], sizes[size], fullWidth && "w-full", className)}
      {...rest}
    >
      {children}
    </button>
  );
}

export function ButtonLink({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className,
  children,
  ...rest
}: CommonProps & ComponentPropsWithoutRef<typeof Link>) {
  return (
    <Link
      className={cn(base, variants[variant], sizes[size], fullWidth && "w-full", className)}
      {...rest}
    >
      {children}
    </Link>
  );
}
