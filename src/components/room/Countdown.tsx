"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

/** 4.1 Countdown — Figma 39:200 (desktop), 48:1007 (mobile).
 *  Numbers scale from 1.2 to 1 over 300ms; off under
 *  prefers-reduced-motion (build spec §11). */
export function Countdown({
  from = 3,
  onDone,
  size = "lg",
}: {
  from?: number;
  onDone: () => void;
  size?: "lg" | "sm";
}) {
  const [count, setCount] = useState(from);

  useEffect(() => {
    if (count <= 0) {
      onDone();
      return;
    }
    const timer = window.setTimeout(() => setCount((n) => n - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [count, onDone]);

  if (count <= 0) return null;

  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <p
        key={count}
        className={cn(
          "font-display animate-[count-pop_300ms_ease-out] bg-[image:var(--grad-twilight-glow)] bg-clip-text leading-none text-transparent",
          size === "lg" ? "text-[240px]" : "text-[96px]",
        )}
      >
        {count}
      </p>
      <p
        className={cn(
          "font-semibold text-white",
          size === "lg" ? "text-2xl" : "text-base",
        )}
      >
        Starting together…
      </p>
    </div>
  );
}
