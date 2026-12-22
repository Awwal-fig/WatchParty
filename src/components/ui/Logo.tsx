import Link from "next/link";
import { cn } from "@/lib/cn";

/** The wordmark, set in Paddi's display face.
 *
 *  It used to open with a 📺, which is an emoji doing an icon's job:
 *  a different drawing on every platform, in somebody else's colours.
 *  The name in Bricolage Grotesque is the mark.
 */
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
        "font-display inline-flex min-h-[44px] items-center whitespace-nowrap",
        "rounded-[var(--radius-md)] text-[color:var(--color-text-primary)]",
        "transition-colors duration-[var(--t-hover)] ease-[var(--ease)]",
        "hover:text-[color:var(--color-text-brand)]",
        size === "sm" ? "text-h3" : "text-h2",
        className,
      )}
    >
      WatchParty
    </Link>
  );
}
