"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { localId } from "@/lib/id";

/** Reactions rise 160px over 2.4s with a slight sway (build spec §11).
 *  A burst of the same emoji bundles into one pill, as in frame 39:268. */
type Floating = { id: string; emoji: string; offset: number; size: number };

export function useReactions() {
  const [floating, setFloating] = useState<Floating[]>([]);
  const [bundle, setBundle] = useState<{ emoji: string; count: number }>();
  const bundleTimer = useRef<number>(0);

  const react = useCallback((emoji: string) => {
    const id = localId();
    setFloating((current) => [
      ...current.slice(-11),
      {
        id,
        emoji,
        offset: Math.round(Math.random() * 60),
        size: 28 + Math.round(Math.random() * 12),
      },
    ]);
    window.setTimeout(
      () => setFloating((current) => current.filter((one) => one.id !== id)),
      2400,
    );

    setBundle((current) =>
      current?.emoji === emoji
        ? { emoji, count: current.count + 1 }
        : { emoji, count: 1 },
    );
    window.clearTimeout(bundleTimer.current);
    bundleTimer.current = window.setTimeout(() => setBundle(undefined), 3000);
  }, []);

  useEffect(() => () => window.clearTimeout(bundleTimer.current), []);

  return { floating, bundle, react };
}

export function FloatingReactions({
  floating,
  bundle,
}: {
  floating: ReturnType<typeof useReactions>["floating"];
  bundle: ReturnType<typeof useReactions>["bundle"];
}) {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute bottom-40 right-10 top-40 w-28"
    >
      {bundle && bundle.count > 1 ? (
        <span className="absolute right-0 top-0 rounded-full border border-[color:var(--color-glass-border)] bg-[color:var(--color-glass)] px-3 py-1.5 text-lg font-bold text-white backdrop-blur-[6px]">
          {bundle.emoji} ×{bundle.count}
        </span>
      ) : null}

      {floating.map((one) => (
        <span
          key={one.id}
          className="absolute bottom-0 animate-[reaction-rise_2400ms_ease-out_forwards]"
          style={{ right: `${one.offset}px`, fontSize: `${one.size}px` }}
        >
          {one.emoji}
        </span>
      ))}
    </div>
  );
}
