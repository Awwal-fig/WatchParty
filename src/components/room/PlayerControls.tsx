"use client";

import Image from "next/image";
import { cn } from "@/lib/cn";
import { formatClock } from "@/lib/movie";
import { SeekBar } from "./SeekBar";

const LOCKED_HINT = "Only the host can control playback";

function PlayIcon() {
  return (
    <svg viewBox="0 0 28 28" width="28" height="28" aria-hidden>
      <path d="M8 5.5v17l14-8.5-14-8.5Z" fill="white" />
    </svg>
  );
}

function ControlButton({
  label,
  onClick,
  locked = false,
  children,
}: {
  label: string;
  onClick?: () => void;
  locked?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={locked ? `${label} — ${LOCKED_HINT}` : label}
      title={locked ? LOCKED_HINT : undefined}
      aria-disabled={locked || undefined}
      onClick={locked ? undefined : onClick}
      className={cn(
        "flex items-center justify-center rounded-full transition",
        locked ? "cursor-not-allowed opacity-40" : "hover:opacity-80",
      )}
    >
      {children}
    </button>
  );
}

/** Figma: Player/Controls 36:52 — seek bar, pause, back/forward 10s, time,
 *  volume, quality, captions, chat, fullscreen.
 *  4.2b (41:855): without control, the shared controls grey out and
 *  explain themselves; the personal ones keep working. */
export function PlayerControls({
  playing,
  time,
  duration,
  quality,
  canControl,
  captionsOn = false,
  muted = false,
  onToggle,
  onNudge,
  onSeek,
  onMute,
  onCaptions,
  onChat,
  onFullscreen,
}: {
  playing: boolean;
  time: number;
  duration: number;
  quality: string;
  canControl: boolean;
  captionsOn?: boolean;
  muted?: boolean;
  onToggle: () => void;
  onNudge: (by: number) => void;
  onSeek: (seconds: number) => void;
  onMute: () => void;
  onCaptions: () => void;
  onChat: () => void;
  onFullscreen: () => void;
}) {
  const locked = !canControl;

  return (
    <div className="flex w-full flex-col gap-3.5">
      <SeekBar value={time} max={duration} disabled={locked} onSeek={onSeek} />

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-5">
          <ControlButton
            label={playing ? "Pause for everyone" : "Play for everyone"}
            locked={locked}
            onClick={onToggle}
          >
            {playing ? (
              <Image src="/ui/player-pause.svg" alt="" width={28} height={28} />
            ) : (
              <PlayIcon />
            )}
          </ControlButton>
          <ControlButton
            label="Back 10 seconds for everyone"
            locked={locked}
            onClick={() => onNudge(-10)}
          >
            <Image src="/ui/player-back10.svg" alt="" width={24} height={24} />
          </ControlButton>
          <ControlButton
            label="Forward 10 seconds for everyone"
            locked={locked}
            onClick={() => onNudge(10)}
          >
            <Image src="/ui/player-fwd10.svg" alt="" width={24} height={24} />
          </ControlButton>
          <p className="text-sm font-medium text-text tabular-nums">
            {formatClock(time)} / {formatClock(duration)}
          </p>
        </div>

        {/* Personal controls: never locked. */}
        <div className="flex items-center gap-5">
          <ControlButton label={muted ? "Unmute" : "Mute"} onClick={onMute}>
            <Image
              src="/ui/player-volume.svg"
              alt=""
              width={24}
              height={24}
              className={cn(muted && "opacity-40")}
            />
          </ControlButton>
          <button
            type="button"
            className="rounded-md border border-white/60 px-2 py-[3px] text-xs font-semibold text-white transition hover:bg-[color:var(--color-bg-surface)]/10"
          >
            {quality}
          </button>
          <ControlButton
            label={captionsOn ? "Hide subtitles" : "Show subtitles"}
            onClick={onCaptions}
          >
            <Image
              src="/ui/player-cc.svg"
              alt=""
              width={24}
              height={24}
              className={cn(!captionsOn && "opacity-60")}
            />
          </ControlButton>
          <ControlButton label="Chat" onClick={onChat}>
            <Image src="/ui/player-chat.svg" alt="" width={24} height={24} />
          </ControlButton>
          <ControlButton label="Fullscreen" onClick={onFullscreen}>
            <Image src="/ui/player-full.svg" alt="" width={24} height={24} />
          </ControlButton>
        </div>
      </div>
    </div>
  );
}
