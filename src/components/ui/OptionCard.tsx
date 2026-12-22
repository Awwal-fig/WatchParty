"use client";

import { cn } from "@/lib/cn";

/** Paddi / Option card. Figma origin: Create a Room (31:840).
 *
 *  The card was drawn in Paddi's light mode — a white panel with a
 *  #3A40DB ring and a #F79009 badge — and those values were typed into
 *  this file as raw hex. They are all Paddi primitives, so they are
 *  semantic tokens now and the card follows whichever mode is in play.
 *  In the app's dark mode that makes it a surface panel rather than a
 *  white one, which is what the library's dark mode asks for.
 *
 *  The radio and the badge dot were PNG-adjacent SVG assets whose
 *  colours had to be edited by hand every time the palette moved. Both
 *  are drawn here now and take their colour from tokens.
 */
export function OptionCard({
  title,
  description,
  value,
  valueLabel,
  badge,
  selected = false,
  disabled = false,
  /** "lg" is the Create a Room card (31:840); "sm" is the quality card in
   *  Sharing Quality (38:321), which also rings the selected card. */
  size = "lg",
  name,
  onSelect,
}: {
  title: string;
  description: string;
  value: string;
  valueLabel?: string;
  badge?: string;
  selected?: boolean;
  disabled?: boolean;
  size?: "lg" | "sm";
  name: string;
  onSelect?: () => void;
}) {
  const large = size === "lg";

  return (
    <label
      className={cn(
        "flex flex-1 flex-col gap-[var(--space-8)] rounded-[var(--radius-xl)]",
        "transition-colors duration-[var(--t-hover)] ease-[var(--ease)]",
        large ? "p-[var(--space-24)]" : "p-[var(--space-16)]",
        selected
          ? "border-2 border-[color:var(--color-border-brand)] bg-[color:var(--color-bg-brand-subtle)]"
          : "border border-[color:var(--color-border-default)] bg-[color:var(--color-bg-surface)]",
        // Keep the box the same size whether or not the border doubles.
        selected ? "" : "m-px",
        disabled
          ? "cursor-not-allowed opacity-60"
          : "cursor-pointer hover:border-[color:var(--color-border-strong)]",
      )}
    >
      <div className="flex w-full items-center justify-between gap-[var(--space-8)]">
        <input
          type="radio"
          name={name}
          checked={selected}
          disabled={disabled}
          onChange={() => onSelect?.()}
          className="peer sr-only"
        />
        <span
          aria-hidden
          className={cn(
            "flex h-5 w-5 shrink-0 items-center justify-center rounded-[var(--radius-full)] border",
            "peer-focus-visible:ring-4 peer-focus-visible:ring-[color:var(--color-border-focus)]/40",
            selected
              ? "border-[color:var(--color-bg-brand)] bg-[color:var(--color-bg-brand)]"
              : "border-[color:var(--color-border-strong)]",
          )}
        >
          {selected ? (
            <span className="block h-2 w-2 rounded-[var(--radius-full)] bg-[color:var(--color-icon-on-brand)]" />
          ) : null}
        </span>

        {badge ? (
          <span className="flex items-center gap-[var(--space-6)] rounded-[var(--radius-full)] bg-[color:var(--color-bg-warning)] px-[var(--space-8)] py-[var(--space-2)]">
            <span
              aria-hidden
              className="block h-1.5 w-1.5 rounded-[var(--radius-full)] bg-[color:var(--color-text-on-warning)]"
            />
            <span className="text-label-sm text-[color:var(--color-text-on-warning)]">
              {badge}
            </span>
          </span>
        ) : null}
      </div>

      <span className="w-fit text-label-md text-[color:var(--color-text-primary)]">
        {title}
      </span>

      <span
        className={cn(
          "text-body-sm text-[color:var(--color-text-secondary)]",
          large && "max-w-[28ch]",
        )}
      >
        {description}
      </span>

      <span
        className={cn(
          "flex flex-col gap-[var(--space-4)]",
          large && "mt-[var(--space-8)]",
        )}
      >
        {valueLabel ? (
          <span className="text-caption text-[color:var(--color-text-tertiary)]">
            {valueLabel}
          </span>
        ) : null}
        <span
          className={cn(
            "font-display tabular-nums text-[color:var(--color-text-primary)]",
            large ? "text-display-sm" : "text-h1",
          )}
        >
          {value}
        </span>
      </span>
    </label>
  );
}
