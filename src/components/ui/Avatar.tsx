import { cn } from "@/lib/cn";
import { TONES, type Tone } from "./fun";

const ORDER: Tone[] = ["amber", "green", "sky", "red", "brand"];

/** Initials on a colour that stays the same for the same initials. */
export function Avatar({
  initials,
  size = "md",
  className,
}: {
  initials: string;
  size?: "md" | "sm";
  className?: string;
}) {
  const seed = [...initials].reduce((n, c) => n + c.charCodeAt(0), 0);
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full font-bold",
        TONES[ORDER[seed % ORDER.length]],
        size === "md" ? "h-10 w-10 text-sm" : "h-[34px] w-[34px] text-[12px]",
        className,
      )}
    >
      {initials}
    </span>
  );
}
