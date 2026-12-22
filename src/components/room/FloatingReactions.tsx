"use client";

import {
  type CSSProperties,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/cn";
import { localId } from "@/lib/id";

/** Reactions rise 160px over 2.4s with a slight sway (build spec §11).
 *  A burst of the same emoji bundles into one pill, as in frame 39:268. */
type Floating = {
  id: string;
  emoji: string;
  offset: number;
  size: number;
  delay: number;
  drift: number;
  spin: number;
};

/** One tap throws a small handful. */
const BURST = 5;

export function useReactions() {
  const [floating, setFloating] = useState<Floating[]>([]);
  const [bundle, setBundle] = useState<{ emoji: string; count: number }>();
  const bundleTimer = useRef<number>(0);

  const react = useCallback((emoji: string) => {
    const burst = Array.from({ length: BURST }, (_, i) => ({
      id: localId(),
      emoji,
      offset: Math.round(Math.random() * 80),
      size: 24 + Math.round(Math.random() * 24),
      delay: i * 90,
      drift: Math.round(Math.random() * 80 - 40),
      spin: Math.round(Math.random() * 60 - 30),
    }));
    const ids = new Set(burst.map((one) => one.id));
    setFloating((current) => [...current.slice(-30), ...burst]);
    window.setTimeout(
      () => setFloating((current) => current.filter((one) => !ids.has(one.id))),
      2400 + BURST * 90,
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
  className,
}: {
  className?: string;
  floating: ReturnType<typeof useReactions>["floating"];
  bundle: ReturnType<typeof useReactions>["bundle"];
}) {
  return (
    <div
      aria-hidden
      className={cn("pointer-events-none absolute bottom-40 right-10 top-40 w-28", className)}
    >
      {bundle && bundle.count > 1 ? (
        <span className="absolute right-0 top-0 rounded-full border border-[color:var(--color-panel-line)] bg-[color:var(--color-panel)] px-3 py-1.5 text-lg font-bold text-white">
          {bundle.emoji} ×{bundle.count}
        </span>
      ) : null}

      {floating.map((one) => (
        <span
          key={one.id}
          className="absolute bottom-0 animate-[reaction-rise_2400ms_ease-out_both] motion-reduce:hidden"
          style={
            {
              right: `${one.offset}px`,
              fontSize: `${one.size}px`,
              animationDelay: `${one.delay}ms`,
              "--drift": `${one.drift}px`,
              "--spin": `${one.spin}deg`,
            } as CSSProperties
          }
        >
          {one.emoji}
        </span>
      ))}
    </div>
  );
}
