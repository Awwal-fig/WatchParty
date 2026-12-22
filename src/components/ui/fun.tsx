import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";

/** The playful layer: tilted stickers and a confetti burst. Colours are
 *  Paddi primitives, always with dark text on the light fills. */
export type Tone = "amber" | "green" | "sky" | "red" | "brand";

export const TONES: Record<Tone, string> = {
  amber: "bg-[color:var(--color-amber-300)] text-[color:var(--color-neutral-950)]",
  green: "bg-[color:var(--color-green-300)] text-[color:var(--color-neutral-950)]",
  sky: "bg-[color:var(--color-sky-300)] text-[color:var(--color-neutral-950)]",
  red: "bg-[color:var(--color-red-300)] text-[color:var(--color-neutral-950)]",
  brand: "bg-[color:var(--color-brand-200)] text-[color:var(--color-neutral-950)]",
};

export function Sticker({
  tone = "amber",
  className,
  children,
}: {
  tone?: Tone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex w-fit -rotate-3 items-center gap-[var(--space-4)] whitespace-nowrap rounded-[var(--radius-md)] px-[var(--space-10)] py-[var(--space-4)] text-label-sm",
        "transition-transform duration-[var(--t-hover)] ease-[var(--ease)] group-hover:rotate-3",
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

const PIECES = Array.from({ length: 28 }, (_, i) => ({
  left: (i * 37) % 100,
  delay: (i % 7) * 90,
  drift: ((i * 53) % 120) - 60,
  color: ["amber", "green", "sky", "red", "brand"][i % 5],
}));

/** One burst, then gone. Hidden entirely for reduced motion. */
export function Confetti() {
  return (
    <span
      aria-hidden
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden motion-reduce:hidden"
    >
      {PIECES.map((p, i) => (
        <span
          key={i}
          className="absolute -top-4 h-3 w-2 animate-[confetti_2200ms_ease-in_forwards] rounded-[2px] opacity-0"
          style={
            {
              left: `${p.left}%`,
              animationDelay: `${p.delay}ms`,
              backgroundColor: `var(--color-${p.color === "brand" ? "brand-300" : `${p.color}-300`})`,
              "--drift": `${p.drift}px`,
            } as CSSProperties
          }
        />
      ))}
    </span>
  );
}
