"use client";

import Image from "next/image";
import type { StaticImageData } from "next/image";
import { ChatComposer, ChatPanel, type ChatEntry } from "./ChatPanel";
import { ChatBar, FloatingMessages, useFloatingChat } from "./FloatingChat";
import { FloatingReactions, type useReactions } from "./FloatingReactions";
import { LockedNotice } from "./LockedNotice";
import { MobileRoomTopBar } from "./MobileRoomTopBar";
import { MobileVideoControls } from "./MobileVideoControls";
import { SeekBar } from "./SeekBar";
import { formatClock } from "@/lib/movie";
import type { usePlayback } from "./usePlayback";
import type { ViewerStream } from "./useViewerStream";

/** The movie: the host's live stream once it arrives, with a still
 *  standing in until then. */
function Picture({
  poster,
  thumbnail,
  viewer,
}: {
  poster: StaticImageData;
  thumbnail?: string;
  viewer?: ViewerStream;
}) {
  return (
    <>
      <video
        ref={viewer?.attachVideo}
        playsInline
        muted
        autoPlay
        className={
          viewer?.receiving
            ? "absolute inset-0 h-full w-full bg-black object-contain"
            : "pointer-events-none absolute inset-0 h-full w-full opacity-0"
        }
      />
      {viewer?.receiving ? null : thumbnail ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={thumbnail} alt="" className="h-full w-full object-cover" />
      ) : (
        <Image src={poster} alt="" fill sizes="100vw" className="object-cover" />
      )}
    </>
  );
}

/** M4.2 Player, portrait — Figma 48:1068.
 *  M4.2L Player, landscape — Figma 48:1170 (full-bleed, floating chat).
 *  M4.2b Controls off — Figma 48:1214. */
export function MobilePlayer({
  poster,
  thumbnail,
  roomName,
  movieTitle,
  hostName,
  watching,
  quality,
  canControl,
  playback,
  chat,
  seedMessages,
  onSendChat,
  reactions,
  onReact,
  viewer,
}: {
  poster: StaticImageData;
  thumbnail?: string;
  roomName: string;
  movieTitle: string;
  hostName: string;
  watching: number;
  quality: string;
  canControl: boolean;
  playback: ReturnType<typeof usePlayback>;
  chat: ChatEntry[];
  seedMessages: { id: string; name: string; body: string }[];
  /** Sends a chat message to the room. */
  onSendChat?: (body: string) => void;
  /** Reactions are owned by RoomView so those sent by other people
   *  float here too, not only your own. */
  reactions: ReturnType<typeof useReactions>;
  onReact: (emoji: string) => void;
  /** The host's stream, as this phone receives it (§7.3). */
  viewer?: ViewerStream;
}) {
  const { messages } = useFloatingChat(seedMessages);
  const { floating, bundle } = reactions;
  const react = onReact;

  return (
    <>
      {/* Portrait */}
      <div className="flex min-h-dvh flex-col phone-landscape:hidden">
        <div className="pt-[max(env(safe-area-inset-top),8px)]">
          <MobileRoomTopBar
            title={roomName}
            subtitle={`${watching} watching · Private`}
          />
        </div>

        <div className="relative aspect-video w-full shrink-0 overflow-hidden bg-black">
          <Picture poster={poster} thumbnail={thumbnail} viewer={viewer} />
          {viewer?.needsSoundTap ? (
            <button
              type="button"
              onClick={() => void viewer.unlockSound()}
              className="absolute inset-0 z-10 flex items-center justify-center bg-black/40"
            >
              <span className="rounded-full border border-[color:var(--color-glass-border)] bg-[color:var(--color-glass)] px-4 py-3 text-sm font-semibold text-white backdrop-blur-[6px]">
                🔊 Tap to turn on sound
              </span>
            </button>
          ) : null}

          <FloatingReactions floating={floating} bundle={bundle} />

          <MobileVideoControls
            playing={playback.playing}
            time={playback.time}
            duration={playback.duration}
            quality={quality}
            canControl={canControl}
            onToggle={playback.toggle}
            onNudge={playback.nudge}
            onSeek={playback.seek}
            onCaptions={() => {}}
            onFullscreen={() => void document.documentElement.requestFullscreen?.()}
          />
        </div>

        <div className="shrink-0 border-b border-border px-4 py-3">
          <p className="text-base font-bold text-text">{movieTitle}</p>
          <p className="text-sm text-secondary">
            Hosted by {hostName} · Streaming in {quality}
          </p>
        </div>

        {canControl ? null : (
          <div className="px-4 pt-3">
            <LockedNotice hostName={hostName} />
          </div>
        )}

        <ChatPanel entries={chat} />
        <ChatComposer onSend={onSendChat} onReact={react} />
      </div>

      {/* Landscape: full-bleed with floating chat (M4.2L) */}
      <div className="relative hidden h-dvh w-full overflow-hidden bg-black phone-landscape:block">
        <Picture poster={poster} thumbnail={thumbnail} viewer={viewer} />
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[rgba(11,11,18,0.85)] to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[rgba(11,11,18,0.85)] to-transparent" />

        <div className="absolute inset-x-0 top-0 pt-[max(env(safe-area-inset-top),6px)]">
          <MobileRoomTopBar
            title={movieTitle}
            subtitle={`${roomName} · ${watching} watching`}
          />
        </div>

        <div className="absolute bottom-20 left-4 flex flex-col items-start gap-2">
          <FloatingMessages messages={messages} />
          {canControl ? null : <LockedNotice hostName={hostName} />}
          <ChatBar onSend={(body) => onSendChat?.(body)} onReact={react} />
        </div>

        <FloatingReactions floating={floating} bundle={bundle} />

        <div className="absolute inset-x-4 bottom-3 flex items-center gap-3">
          <button
            type="button"
            aria-label={playback.playing ? "Pause for everyone" : "Play for everyone"}
            aria-disabled={!canControl || undefined}
            onClick={canControl ? playback.toggle : undefined}
            className={canControl ? "" : "opacity-40"}
          >
            <Image src="/ui/player-pause.svg" alt="" width={24} height={24} />
          </button>
          <span className="text-xs font-medium text-white tabular-nums">
            {formatClock(playback.time)}
          </span>
          <SeekBar
            value={playback.time}
            max={playback.duration}
            disabled={!canControl}
            onSeek={playback.seek}
            className="flex-1"
          />
          <span className="text-xs font-medium text-white tabular-nums">
            {formatClock(playback.duration)}
          </span>
          <span className="rounded-md border border-white/60 px-2 py-0.5 text-[11px] font-semibold text-white">
            {quality}
          </span>
          <button type="button" aria-label="Chat">
            <Image src="/ui/player-chat.svg" alt="" width={20} height={20} />
          </button>
          <button
            type="button"
            aria-label="Exit fullscreen"
            onClick={() => void document.exitFullscreen?.()}
          >
            <Image src="/ui/player-full.svg" alt="" width={20} height={20} />
          </button>
        </div>
      </div>
    </>
  );
}
