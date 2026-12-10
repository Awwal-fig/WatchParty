"use client";

import Image from "next/image";
import type { StaticImageData } from "next/image";
import { useCallback, useRef, useState } from "react";
import { enterCinema, exitCinema, isFullscreen } from "@/lib/fullscreen";
import { ChatComposer, ChatPanel, type ChatEntry } from "./ChatPanel";
import { ChatBar, FloatingMessages, useFloatingChat } from "./FloatingChat";
import { FloatingReactions, type useReactions } from "./FloatingReactions";
import { LockedNotice } from "./LockedNotice";
import { MobileRoomTopBar } from "./MobileRoomTopBar";
import { MobileVideoControls } from "./MobileVideoControls";
import { SeekBar } from "./SeekBar";
import type { Layout } from "./useLayout";
import { WrapOverlay } from "./WrapOverlay";
import { formatClock } from "@/lib/movie";
import type { usePlayback } from "./usePlayback";
import type { ViewerStream } from "./useViewerStream";

/** The movie: the host's live stream once it arrives, with a still
 *  standing in until then. */
function Picture({
  poster,
  thumbnail,
  viewer,
  live,
}: {
  poster: StaticImageData;
  thumbnail?: string;
  viewer?: ViewerStream;
  /** Build the <video> here. Portrait and landscape are both in the
   *  DOM at all times — only one is displayed — and each used to make
   *  its own element and attach the same incoming track to it. An
   *  iPhone plays one video at a time and picks for itself, so turning
   *  the phone left the sound playing and the screen black. */
  live: boolean;
}) {
  return (
    <>
      {live ? (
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
      ) : null}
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
  layout,
  isHost,
  wrapped = false,
  onWatchAnother,
  onStayAndChat,
  onEndRoom,
  onLeave,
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
  /** Which layout is really on screen, so only that one builds the
   *  <video> for the film. */
  layout: Layout;
  isHost: boolean;
  /** The film has reached its end — screen 6.4. */
  wrapped?: boolean;
  onWatchAnother: () => void;
  onStayAndChat: () => void;
  onEndRoom: () => void;
  onLeave: () => void;
}) {
  const { messages } = useFloatingChat(seedMessages);
  // The last few lines, kept on screen while the chat is open.
  const recent = chat
    .filter(
      (line): line is Extract<ChatEntry, { kind: "message" }> =>
        line.kind === "message",
    )
    .slice(-5);

  // Full screen needs a real element to take over with, and on iPhone
  // the <video> itself, because that is all iOS will allow.
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [turnHint, setTurnHint] = useState(false);
  const [chatOpen, setChatOpen] = useState(true);

  const toggleCinema = useCallback(async () => {
    if (isFullscreen()) {
      await exitCinema();
      return;
    }

    const stage = stageRef.current;
    const outcome = await enterCinema(stage, stage?.querySelector("video"));

    // Neither full screen nor a rotation was possible — an iPhone, most
    // likely. Say what to do instead of appearing broken.
    if (outcome === "turn-your-phone") {
      setTurnHint(true);
      window.setTimeout(() => setTurnHint(false), 4000);
    }
  }, []);
  const { floating, bundle } = reactions;
  const react = onReact;

  return (
    <>
      {/* Portrait */}
      <div className="flex min-h-viewport flex-col phone-landscape:hidden">
        <div className="pt-[max(env(safe-area-inset-top),8px)]">
          <MobileRoomTopBar
            title={roomName}
            subtitle={`${watching} watching · Private`}
          />
        </div>

        <div
          ref={stageRef}
          className="relative aspect-video w-full shrink-0 overflow-hidden bg-black"
        >
          <Picture
            poster={poster}
            thumbnail={thumbnail}
            viewer={viewer}
            live={layout === "portrait"}
          />

          {turnHint ? (
            <div className="pointer-events-none absolute inset-x-0 bottom-14 z-20 flex justify-center px-4">
              <span className="rounded-full bg-[rgba(11,11,18,0.9)] px-4 py-2 text-sm font-semibold text-white">
                Turn your phone sideways for full screen
              </span>
            </div>
          ) : null}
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
            muted={viewer?.muted}
            onMute={() => viewer?.setMuted(!viewer.muted)}
            onFullscreen={() => void toggleCinema()}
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
      <div className="relative hidden h-viewport w-full overflow-hidden bg-black phone-landscape:block">
        <Picture
          poster={poster}
          thumbnail={thumbnail}
          viewer={viewer}
          live={layout === "landscape"}
        />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[rgba(11,11,18,0.85)] to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[rgba(11,11,18,0.85)] to-transparent" />

        <div className="absolute inset-x-0 top-0 pt-[max(env(safe-area-inset-top),6px)]">
          <MobileRoomTopBar
            title={movieTitle}
            subtitle={`${roomName} · ${watching} watching`}
          />
        </div>

        {/* With the chat open, the recent messages stay put. The
            floating ones fade after six seconds by design, which is
            right over a film and wrong when you have deliberately
            opened the chat to read it. */}
        {chatOpen ? (
          <div className="absolute bottom-20 left-4 z-20 flex max-w-[min(70%,420px)] flex-col items-start gap-2">
            {recent.length > 0 ? (
              <ul className="flex max-h-[38vh] list-none flex-col gap-1.5 overflow-y-auto">
                {recent.map((line) => (
                  <li
                    key={line.id}
                    className="rounded-2xl bg-[rgba(11,11,18,0.6)] px-3 py-1.5 text-sm backdrop-blur-[5px]"
                  >
                    <span className="font-bold text-[color:var(--color-rose-light)]">
                      {line.name}
                    </span>{" "}
                    <span className="text-text">{line.body}</span>
                  </li>
                ))}
              </ul>
            ) : null}
            {canControl ? null : <LockedNotice hostName={hostName} />}
            <ChatBar onSend={(body) => onSendChat?.(body)} onReact={react} />
          </div>
        ) : (
          <div className="pointer-events-none absolute bottom-20 left-4 z-20 flex flex-col items-start gap-2">
            <FloatingMessages messages={messages} />
          </div>
        )}

        <FloatingReactions floating={floating} bundle={bundle} />

        <div className="absolute inset-x-4 bottom-3 z-20 flex items-center gap-3">
          <button
            type="button"
            aria-label={playback.playing ? "Pause for everyone" : "Play for everyone"}
            aria-disabled={!canControl || undefined}
            onClick={canControl ? playback.toggle : undefined}
            className={canControl ? "" : "opacity-40"}
          >
            {playback.playing ? (
              <Image src="/ui/player-pause.svg" alt="" width={24} height={24} />
            ) : (
              <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden>
                <path d="M7 4.5v15l12-7.5-12-7.5Z" fill="white" />
              </svg>
            )}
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
          <button
            type="button"
            aria-label={chatOpen ? "Hide chat" : "Show chat"}
            aria-pressed={chatOpen}
            onClick={() => setChatOpen((open) => !open)}
            className={chatOpen ? "" : "opacity-50"}
          >
            <Image src="/ui/player-chat.svg" alt="" width={20} height={20} />
          </button>
          <button
            type="button"
            aria-label="Exit fullscreen"
            onClick={() => void exitCinema()}
          >
            <Image src="/ui/player-full.svg" alt="" width={20} height={20} />
          </button>
        </div>
      </div>

      {/* The end of the film, for the phone too. It was only ever drawn
          on the desktop player, so a viewer on a phone sat looking at a
          frozen last frame with no idea the evening had finished. */}
      {wrapped ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-5">
          <WrapOverlay
            movieTitle={movieTitle}
            isHost={isHost}
            onWatchAnother={onWatchAnother}
            onEndRoom={onEndRoom}
            onStayAndChat={onStayAndChat}
            onLeave={onLeave}
          />
        </div>
      ) : null}
    </>
  );
}
