import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/cn";

/** Figma: Modal/Button 36:42 — full-width modal button.
 *  Primary = lavender, Secondary = white, Ghost = translucent on the gradient
 *  card, Danger = destructive. */
export type ModalButtonVariant = "primary" | "secondary" | "ghost" | "danger";

const variants: Record<ModalButtonVariant, string> = {
  primary: "bg-[color:var(--color-violet-light)] text-white hover:brightness-105",
  secondary: "bg-white text-bg hover:bg-white/90",
  ghost: "border border-white/45 bg-white/12 text-white hover:bg-white/20",
  danger: "bg-[#f04438] text-white hover:brightness-105",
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
        "flex h-14 w-full items-center justify-center rounded-lg px-5 py-3",
        "text-base font-semibold leading-6 transition disabled:opacity-60",
        variants[variant],
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
