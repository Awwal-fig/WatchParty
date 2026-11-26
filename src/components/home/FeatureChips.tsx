import { cn } from "@/lib/cn";
import { HOME_COPY } from "./scenes";

/** Figma "Feature chips" — glass pills over the backdrop. */
export function FeatureChips({
  size = "desktop",
  className,
}: {
  size?: "desktop" | "mobile";
  className?: string;
}) {
  const desktop = size === "desktop";

  return (
    <ul
      className={cn(
        "flex list-none items-center justify-center",
        // Figma stacks the chips one per row on the 390px frame.
        desktop ? "gap-3" : "flex-col gap-2",
        className,
      )}
    >
      {HOME_COPY.chips.map((chip) => (
        <li
          key={chip}
          className={cn(
            "rounded-full border border-white/25 bg-[rgba(11,11,18,0.5)] font-medium",
            "whitespace-pre text-white/92 backdrop-blur-[8px]",
            desktop ? "px-[14px] py-2 text-sm" : "px-3 py-[7px] text-[13px]",
          )}
        >
          {chip}
        </li>
      ))}
    </ul>
  );
}
