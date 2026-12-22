import type { ReactNode } from "react";
import { Sticker, type Tone } from "@/components/ui/fun";
import { cn } from "@/lib/cn";

/** A gallery tile: an inset picture with a tag on it, and a caption
 *  row underneath. The outer radius is the inner one plus the padding,
 *  so the corners stay concentric. */
export function Tile({
  tag,
  tone,
  title,
  detail,
  onClick,
  media,
}: {
  tag: string;
  tone?: Tone;
  title: string;
  detail: string;
  onClick?: () => void;
  media: ReactNode;
}) {
  const Box = onClick ? "button" : "article";
  return (
    <Box
      {...(onClick ? { type: "button" as const, onClick } : {})}
      className={cn(
        "group mb-[var(--space-16)] block w-full break-inside-avoid rounded-[20px] border border-[color:var(--color-border-subtle)] bg-[color:var(--color-bg-surface)] p-[var(--space-8)] text-left",
        "transition duration-[var(--t-hover)] ease-[var(--ease)] hover:-translate-y-1 motion-reduce:hover:translate-y-0",
        onClick &&
          "cursor-pointer hover:border-[color:var(--color-border-focus)] active:scale-[0.98]",
      )}
    >
      <span className="relative block overflow-hidden rounded-[var(--radius-lg)] bg-[color:var(--color-bg-canvas)]">
        {media}
        <Sticker tone={tone} className="absolute left-[var(--space-12)] top-[var(--space-12)]">
          {tag}
        </Sticker>
      </span>
      <span className="block px-[var(--space-8)] pb-[var(--space-8)] pt-[var(--space-12)]">
        <span className="font-display block text-h3 text-[color:var(--color-text-primary)]">
          {title}
        </span>
        <span className="mt-[var(--space-4)] block text-body-sm text-[color:var(--color-text-secondary)]">
          {detail}
        </span>
      </span>
    </Box>
  );
}
