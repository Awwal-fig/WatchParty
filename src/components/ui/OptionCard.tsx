"use client";

import Image from "next/image";
import { cn } from "@/lib/cn";

/** Figma: Option card inside Create a Room (31:840).
 *  White card, radius 16, padding 24. Selected radio #2F33B4 with a white dot;
 *  unselected is white with a #3A40DB ring. "Coming Soon" badge is #F79009. */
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
        "flex flex-1 flex-col gap-2 rounded-2xl bg-white",
        large ? "p-6" : "p-4",
        !large && selected
          ? "border-2 border-[#3a40db]"
          : "border border-[#e0e3ea]",
        disabled ? "cursor-not-allowed opacity-95" : "cursor-pointer",
      )}
    >
      <div className="flex w-full items-center justify-between">
        <input
          type="radio"
          name={name}
          checked={selected}
          disabled={disabled}
          onChange={() => onSelect?.()}
          className="sr-only"
        />
        {selected ? (
          <Image src="/ui/radio-selected.svg" alt="" width={20} height={20} />
        ) : (
          <span
            aria-hidden
            className="block h-5 w-5 rounded-full border border-[#3a40db] bg-white"
          />
        )}
        {badge ? (
          <span className="flex items-center gap-1.5 rounded-full bg-[#f79009] px-2 py-0.5">
            <Image src="/ui/badge-dot.svg" alt="" width={6} height={6} />
            <span className="text-xs font-semibold leading-4 text-[#181c27]">
              {badge}
            </span>
          </span>
        ) : null}
      </div>

      <span
        className="w-fit bg-[image:var(--grad-option-title)] bg-clip-text text-sm leading-5 text-transparent"
      >
        {title}
      </span>

      <span
        className={cn(
          "text-[10px] leading-normal text-[#525a6d]",
          large && "max-w-[183px]",
        )}
      >
        {description}
      </span>

      <span className={cn("flex flex-col gap-2", large && "mt-1")}>
        {valueLabel ? (
          <span className="text-xs font-medium leading-4 text-[#6e7689]">
            {valueLabel}
          </span>
        ) : null}
        <span
          className={cn(
            "font-numeric font-semibold tracking-[-0.36px] text-[#181c27]",
            large ? "text-4xl" : "text-[28px]",
          )}
        >
          {value}
        </span>
      </span>
    </label>
  );
}
