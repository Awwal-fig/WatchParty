import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Figma: Button 25:11 — pill button.
 *  Primary uses the Twilight gradient; Secondary is a translucent dark pill
 *  for use over imagery. */
export type ButtonVariant = "primary" | "secondary";
export type ButtonSize = "md" | "lg";

const base =
  "inline-flex items-center justify-center rounded-full font-sans font-bold " +
  "whitespace-nowrap transition-transform duration-150 ease-out " +
  "hover:-translate-y-px active:translate-y-0 motion-reduce:transform-none";

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-[image:var(--grad-twilight)] text-text " +
    "drop-shadow-[0_8px_12px_rgba(214,51,108,0.45)] hover:brightness-110",
  secondary:
    "bg-[color:var(--color-glass)] text-text backdrop-blur-[6px] " +
    "border-[1.5px] border-[color:var(--color-glass-border)] hover:bg-[rgba(11,11,18,0.72)]",
};

const sizes: Record<ButtonSize, string> = {
  md: "px-6 py-3 text-base leading-[1.3]",
  lg: "px-8 py-4 text-[18px] leading-[1.3]",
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
  size = "lg",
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
  size = "lg",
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
