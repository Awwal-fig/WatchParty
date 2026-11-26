"use client";

import Image from "next/image";
import { cn } from "@/lib/cn";
import { formatClock } from "@/lib/movie";
import { SeekBar } from "./SeekBar";

const LOCKED_HINT = "Only the host can control playback";

/** Figma: Mobile/Video controls 47:941 — over the portrait video.
 *  Quality and captions sit top right; transport is centred; the clock,
 *  seek bar and fullscreen run along the bottom. */
export function MobileVideoControls({
  playing,
  time,
  duration,
  quality,
  canControl,
  captionsOn = false,
  onToggle,
  onNudge,
  onSeek,
  onCaptions,
  onFullscreen,
}: {
  playing: boolean;
  time: number;
  duration: number;
  quality: string;
  canControl: boolean;
  captionsOn?: boolean;
  onToggle: () => void;
  onNudge: (by: number) => void;
  onSeek: (seconds: number) => void;
  onCaptions: () => void;
  onFullscreen: () => void;
}) {
  const locked = !canControl;

  return (
    <div className="absolute inset-0 flex flex-col justify-between">
      <div className="flex justify-end gap-2 p-2.5">
        <span className="rounded-md border border-white/60 px-2 py-0.5 text-[11px] font-semibold text-white">
          {quality}
        </span>
        <button
          type="button"
          aria-label={captionsOn ? "Hide subtitles" : "Show subtitles"}
          onClick={onCaptions}
          className="rounded-md border border-white/60 px-1.5 py-0.5"
        >
          <Image
            src="/ui/player-cc.svg"
            alt=""
            width={16}
            height={16}
            className={cn(!captionsOn && "opacity-60")}
          />
        </button>
      </div>

      <div className="flex items-center justify-center gap-7">
        <button
          type="button"
          aria-label={locked ? `Back 10 seconds — ${LOCKED_HINT}` : "Back 10 seconds for everyone"}
          aria-disabled={locked || undefined}
          onClick={locked ? undefined : () => onNudge(-10)}
          className={cn("flex h-11 w-11 items-center justify-center", locked && "opacity-40")}
        >
          <Image src="/ui/player-back10.svg" alt="" width={28} height={28} />
        </button>
        <button
          type="button"
          aria-label={
            locked
              ? `${playing ? "Pause" : "Play"} — ${LOCKED_HINT}`
              : playing
                ? "Pause for everyone"
                : "Play for everyone"
          }
          aria-disabled={locked || undefined}
          onClick={locked ? undefined : onToggle}
          className={cn(
            "flex h-14 w-14 items-center justify-center rounded-full border-2 border-white/70",
            locked && "opacity-40",
          )}
        >
          {playing ? (
            <Image src="/ui/player-pause.svg" alt="" width={26} height={26} />
          ) : (
            <svg viewBox="0 0 28 28" width="26" height="26" aria-hidden>
              <path d="M8 5.5v17l14-8.5-14-8.5Z" fill="white" />
            </svg>
          )}
        </button>
        <button
          type="button"
          aria-label={locked ? `Forward 10 seconds — ${LOCKED_HINT}` : "Forward 10 seconds for everyone"}
          aria-disabled={locked || undefined}
          onClick={locked ? undefined : () => onNudge(10)}
          className={cn("flex h-11 w-11 items-center justify-center", locked && "opacity-40")}
        >
          <Image src="/ui/player-fwd10.svg" alt="" width={28} height={28} />
        </button>
      </div>

      <div className="flex items-center gap-2.5 px-3 pb-2.5">
        <span className="text-xs font-medium text-white tabular-nums">
          {formatClock(time)}
        </span>
        <SeekBar value={time} max={duration} disabled={locked} onSeek={onSeek} className="flex-1" />
        <span className="text-xs font-medium text-white tabular-nums">
          {formatClock(duration)}
        </span>
        <button type="button" aria-label="Fullscreen" onClick={onFullscreen}>
          <Image src="/ui/player-full.svg" alt="" width={18} height={18} />
        </button>
      </div>
    </div>
  );
}
