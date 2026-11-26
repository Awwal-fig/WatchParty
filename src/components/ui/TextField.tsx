"use client";

import type { ComponentPropsWithoutRef } from "react";
import { useId } from "react";
import { cn } from "@/lib/cn";

/** Figma: Field 36:43 — label + white input, as on Create a Room.
 *  Error state (37:193) swaps the border for a 2px #F04438 and adds the message. */
export function TextField({
  label,
  error,
  hint,
  className,
  id,
  ...rest
}: {
  label: string;
  error?: string;
  hint?: string;
  className?: string;
} & ComponentPropsWithoutRef<"input">) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const messageId = `${fieldId}-message`;
  const message = error ?? hint;

  return (
    <div className={cn("flex w-full flex-col gap-2", className)}>
      <div className="flex w-full flex-col gap-1.5">
        <label
          htmlFor={fieldId}
          className="text-sm font-semibold leading-5 text-text"
        >
          {label}
        </label>
        <input
          id={fieldId}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? messageId : undefined}
          className={cn(
            "h-14 w-full rounded-lg bg-white px-3 py-2 text-base leading-6 text-[#181c27]",
            "placeholder:text-[#6e7689] focus-visible:outline-2 focus-visible:outline-offset-2",
            error
              ? "border-2 border-[#f04438]"
              : "border border-[#e0e3ea] focus-visible:outline-[color:var(--color-violet-light)]",
          )}
          {...rest}
        />
      </div>
      {message ? (
        <p
          id={messageId}
          className={cn(
            "text-xs leading-[18px]",
            error ? "font-medium text-[#ffd5d2]" : "text-white/80",
          )}
        >
          {message}
        </p>
      ) : null}
    </div>
  );
}
