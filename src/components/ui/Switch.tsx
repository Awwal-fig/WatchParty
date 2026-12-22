"use client";

import * as RadixSwitch from "@radix-ui/react-switch";
import { cn } from "@/lib/cn";

/** Figma: the toggles in the chat and people panels (39:407, 40:510).
 *  On uses the Twilight gradient; off is a translucent track. */
export function Switch({
  checked,
  onCheckedChange,
  label,
  size = "md",
  className,
}: {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: string;
  size?: "md" | "sm";
  className?: string;
}) {
  const small = size === "sm";

  return (
    <RadixSwitch.Root
      checked={checked}
      onCheckedChange={onCheckedChange}
      aria-label={label}
      className={cn(
        "relative shrink-0 rounded-full transition-colors",
        small ? "h-5 w-9" : "h-[22px] w-10",
        checked ? "bg-[color:var(--color-bg-brand)]" : "bg-[color:var(--color-bg-muted)]",
        className,
      )}
    >
      <RadixSwitch.Thumb
        className={cn(
          "block rounded-full bg-[color:var(--color-neutral-0)] transition-transform",
          small ? "h-4 w-4 translate-x-0.5" : "h-[18px] w-[18px] translate-x-0.5",
          checked && (small ? "translate-x-[18px]" : "translate-x-5"),
        )}
      />
    </RadixSwitch.Root>
  );
}
