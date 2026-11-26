import Link from "next/link";
import { cn } from "@/lib/cn";

/** Figma: Logo 25:12 — "📺WatchParty" wordmark. Use on dark backgrounds. */
export function Logo({
  size = "md",
  className,
}: {
  size?: "sm" | "md";
  className?: string;
}) {
  return (
    <Link
      href="/"
      aria-label="WatchParty home"
      className={cn(
        "font-display text-text leading-none whitespace-nowrap",
        size === "sm" ? "text-[21.84px]" : "text-[28px]",
        className,
      )}
    >
      📺WatchParty
    </Link>
  );
}
