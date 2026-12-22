"use client";

import { useEffect, useState } from "react";
import { Sticker, type Tone } from "@/components/ui/fun";
import { cn } from "@/lib/cn";

const TONE: Tone[] = ["red", "amber", "green"];
const LINE = ["Here we go", "Phones down", "Popcorn up"];

/** Three, two, one. Each number lands on its own colour. */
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
  const i = (count - 1) % 3;

  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <p
        key={count}
        className={cn(
          "font-display animate-[count-pop_300ms_ease-out] leading-none text-white",
          size === "lg" ? "text-[240px]" : "text-[96px]",
        )}
      >
        {count}
      </p>
      <Sticker key={`s${count}`} tone={TONE[i]} className={size === "lg" ? "text-h3" : ""}>
        {LINE[i]}
      </Sticker>
    </div>
  );
}
