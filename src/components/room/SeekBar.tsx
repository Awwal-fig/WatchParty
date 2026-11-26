"use client";

import { cn } from "@/lib/cn";

/** The player's seek bar (Figma 36:53): 4px track at white 25%, Twilight
 *  Glow progress, 14px white knob. Built as a real control rather than the
 *  exported still, since it has to track playback. */
export function SeekBar({
  value,
  max,
  disabled = false,
  onSeek,
  className,
}: {
  value: number;
  max: number;
  disabled?: boolean;
  onSeek: (seconds: number) => void;
  className?: string;
}) {
  const progress = max > 0 ? Math.min(1, value / max) : 0;

  return (
    <div className={cn("relative h-3.5 w-full", className)}>
      <div className="absolute inset-x-0 top-[5px] h-1 rounded-sm bg-white/25" />
      <div
        className="absolute left-0 top-[5px] h-1 rounded-sm bg-[image:var(--grad-twilight-glow)]"
        style={{ width: `${progress * 100}%` }}
      />
      <span
        aria-hidden
        className={cn(
          "absolute top-0 h-3.5 w-3.5 -translate-x-1/2 rounded-full bg-white transition-opacity",
          disabled && "opacity-40",
        )}
        style={{ left: `${progress * 100}%` }}
      />
      <input
        type="range"
        min={0}
        max={Math.max(1, Math.floor(max))}
        value={Math.floor(value)}
        disabled={disabled}
        aria-label="Seek"
        onChange={(event) => onSeek(Number(event.target.value))}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
      />
    </div>
  );
}
