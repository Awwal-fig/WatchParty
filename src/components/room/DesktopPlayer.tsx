"use client";

import Image from "next/image";
import type { StaticImageData } from "next/image";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { enterCinema, exitCinema, isFullscreen } from "@/lib/fullscreen";
import { ChatBar, FloatingMessages, useFloatingChat } from "./FloatingChat";
import { FloatingReactions, type useReactions } from "./FloatingReactions";
import { EndRoomModal } from "@/components/modals/EndRoomModal";
import { HostLeftModal } from "@/components/modals/HostLeftModal";
import { OfflineModal } from "@/components/modals/OfflineModal";
import { ReportModal } from "@/components/modals/ReportModal";
import { StopSharingModal } from "@/components/modals/StopSharingModal";
import { LiveChatPanel, type ChatLine } from "./LiveChatPanel";
import { LockedNotice } from "./LockedNotice";
import { PeoplePanel, type ControlMode } from "./PeoplePanel";
import type { HostTools } from "./useHostTools";
import { PersonMenu } from "./PersonMenu";
import {
  BackInSyncToast,
  ReconnectingBanner,
  StillCantConnect,
} from "./Reconnecting";
import { WaitingForHost, WeakConnectionBanner } from "./WaitingForHost";
import { WrapOverlay } from "./WrapOverlay";
import type { Person, Problem } from "./room-data";
import { SharingBar } from "./SharingBar";
import { PlayerControls } from "./PlayerControls";
import { PlayerTopBar } from "./PlayerTopBar";
import { useAutoHide } from "./useAutoHide";
import type { ViewerStream } from "./useViewerStream";
import type { usePlayback } from "./usePlayback";

/** 4.2 Player – viewer (private) — Figma 39:221.
 *  4.2b Viewer controls off — Figma 41:855. */
export function DesktopPlayer({
  poster,
  thumbnail,
  roomName,
  movieTitle,
  hostName,
  watching,
  quality,
  qualityLabel,
  canControl,
  isHost = false,
  playback,
  seedMessages,
  people,
  youId,
  roomCode,
  chatLines,
  problem,
  picture = true,
  wrapped = false,
  viewer,
  hostFilm,
  onSendChat,
  reactions,
  onReact,
  host,
  onStopSharing,
  onEndRoom,
  onLeave,
  onClearProblem,
  onHostGone,
  onWrap,
  onWatchAnother,
  onStayAndChat,
}: {
  poster: StaticImageData;
  thumbnail?: string;
  roomName: string;
  movieTitle: string;
  hostName: string;
  watching: number;
  quality: string;
  qualityLabel: string;
  canControl: boolean;
  /** The host sees the sharing bar and the keep-this-tab-open warning (4.7). */
  isHost?: boolean;
  playback: ReturnType<typeof usePlayback>;
  seedMessages: { id: string; name: string; body: string }[];
  people: Person[];
  youId: string;
  roomCode: string;
  chatLines: ChatLine[];
  /** Screens 4.4, 4.5, 4.6 and 6.6. */
  problem?: Problem;
  /** 6.4: the movie has reached the end. */
  /** Build the <video> for the incoming film here. False when another
   *  layout is the one actually on screen: three hidden players fed by
   *  one stream is what left iPhones with sound and no picture. */
  picture?: boolean;
  wrapped?: boolean;
  /** The host's stream, as this browser receives it (§7.3). */
  viewer?: ViewerStream;
  /** The host's own copy of the film. This is the element that gets
   *  captured and published, so the host watches the same picture
   *  everyone else is sent rather than a blank panel (§7.1). */
  /** True when the host's own film is already on screen behind this
   *  player (RoomView owns that element and never moves it). The player
   *  then draws no picture of its own and nothing opaque over it. */
  hostFilm?: boolean;
  /** Sends a chat message to the room. */
  onSendChat?: (body: string) => void;
  /** Reactions are owned by RoomView so those sent by other people
   *  float here too, not only your own. */
  reactions: ReturnType<typeof useReactions>;
  onReact: (emoji: string) => void;
  /** The host's controls over the room; absent for viewers. */
  host?: HostTools;
  onStopSharing?: () => void;
  onEndRoom?: () => void;
  onLeave?: () => void;
  onClearProblem?: () => void;
  onHostGone?: () => void;
  onWrap?: () => void;
  onWatchAnother?: () => void;
  onStayAndChat?: () => void;
}) {
  const { visible, show } = useAutoHide();
  const [confirmStop, setConfirmStop] = useState(false);
  const [warned, setWarned] = useState(false);
  const [panel, setPanel] = useState<"chat" | "people">();
  const [overlayOn, setOverlayOn] = useState(true);
  // The room's real conversation, held by RoomView; this used to keep a
  // local copy seeded with the example chat from the designs.
  const lines = chatLines;
  const [menuFor, setMenuFor] = useState<Person>();
  const [reportFor, setReportFor] = useState<Person>();
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [toast, setToast] = useState<string>();
  // The host's switches reach the server through here. They used to set
  // local state and show a toast claiming it had worked.
  const { locked, controlMode, allowed } = host ?? {
    locked: false,
    controlMode: "everyone" as ControlMode,
    allowed: [] as string[],
  };
  const { messages } = useFloatingChat(seedMessages);
  const { floating, bundle } = reactions;
  const react = onReact;

  // Player keyboard shortcuts (build spec §11).
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA)$/.test(target.tagName)) return;

      if (event.key === " ") {
        event.preventDefault();
        if (canControl) playback.toggle();
      } else if (event.key === "ArrowLeft" && canControl) {
        playback.nudge(-10);
      } else if (event.key === "ArrowRight" && canControl) {
        playback.nudge(10);
      } else if (event.key.toLowerCase() === "f") {
        void (isFullscreen() ? exitCinema() : enterCinema(document.documentElement));
      }
      show();
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canControl, playback, show]);

  // The movie reaching its end is screen 6.4.
  useEffect(() => {
    if (wrapped || playback.duration <= 0) return;
    if (playback.time < playback.duration) return;
    onWrap?.();
  }, [wrapped, playback.time, playback.duration, onWrap]);

  // Closing the tab stops the movie for everyone, so ask first (4.7b).
  useEffect(() => {
    if (!isHost) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isHost]);

  return (
    <div className="absolute inset-0">
      {/* The host plays their own file here; everyone else sees the
          stream. Hidden until there is something to show, so the still
          below stands in while we wait. */}
      {hostFilm || !picture ? null : (
        <video
          ref={viewer?.attachVideo}
          playsInline
          muted
          autoPlay
          className={cn(
            "absolute inset-0 h-full w-full bg-black object-contain",
            viewer?.receiving ? "opacity-100" : "pointer-events-none opacity-0",
          )}
        />
      )}

      {hostFilm || viewer?.receiving ? null : thumbnail ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={thumbnail} alt="" className="h-full w-full object-cover" />
      ) : (
        <Image src={poster} alt="" fill priority sizes="100vw" className="object-cover" />
      )}

      <div className="absolute inset-x-0 top-0 h-[180px] bg-gradient-to-b from-[rgba(11,11,18,0.85)] to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent via-[60%] to-[rgba(11,11,18,0.85)]" />

      <div
        className={cn(
          "absolute inset-0 transition-opacity duration-300",
          visible ? "opacity-100" : "opacity-0",
        )}
      >
        <div className="absolute inset-x-10 top-6">
          <PlayerTopBar
            roomName={roomName}
            watching={`· ${watching} watching`}
            onPeople={() => setPanel((open) => (open === "people" ? undefined : "people"))}
          />
        </div>

        {problem === "weak" || problem === "reconnecting" || problem === "synced" ? null : isHost ? (
          <div className="absolute left-1/2 top-[92px] flex -translate-x-1/2 flex-col items-center gap-2">
            <SharingBar
              movieTitle={movieTitle}
              watchers={watching - 1}
              quality={qualityLabel}
              onStop={() => setConfirmStop(true)}
            />
            {warned ? null : (
              <button
                type="button"
                onClick={() => setWarned(true)}
                className="flex max-w-[640px] items-center gap-2 rounded-full border border-[color:var(--color-glass-border)] bg-[color:var(--color-glass)] px-4 py-2.5 text-left text-sm text-white backdrop-blur-[6px]"
              >
                <span aria-hidden>⚠️</span>
                <span className="font-medium">
                  Keep this tab open. If you close it, let your laptop sleep or
                  lose Wi-Fi, the movie stops for everyone.
                </span>
                <span className="shrink-0 text-xs text-white/70">Got it</span>
              </button>
            )}
          </div>
        ) : canControl ? (
          <p className="absolute left-1/2 top-24 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-[color:var(--color-glass-border)] bg-[color:var(--color-glass)] px-4 py-2.5 text-sm text-white backdrop-blur-[6px]">
            <span aria-hidden>💡</span>
            <span className="font-medium">
              Anyone here can pause or skip, and the movie changes for everyone.
            </span>
          </p>
        ) : null}

        <div className="absolute inset-x-10 bottom-7">
          <PlayerControls
            playing={playback.playing}
            time={playback.time}
            duration={playback.duration}
            quality={quality}
            canControl={canControl}
            onToggle={playback.toggle}
            onNudge={playback.nudge}
            onSeek={playback.seek}
            onMute={() => {}}
            onCaptions={() => {}}
            onChat={() => setPanel((open) => (open === "chat" ? undefined : "chat"))}
            onFullscreen={() =>
              void (isFullscreen() ? exitCinema() : enterCinema(document.documentElement))
            }
          />
        </div>
      </div>

      {/* Chat and reactions stay put while the controls fade. */}
      <div className="absolute bottom-[150px] left-10 flex flex-col items-start gap-2">
        {overlayOn ? <FloatingMessages messages={messages} /> : null}
        {canControl ? null : <LockedNotice hostName={hostName} />}
        <ChatBar onSend={(body) => onSendChat?.(body)} onReact={react} />
      </div>

      <FloatingReactions floating={floating} bundle={bundle} />

      {panel ? (
        <div className="pointer-events-none absolute right-6 top-[88px]">
          {panel === "chat" ? (
            <LiveChatPanel
              lines={lines}
              overlayOn={overlayOn}
              onOverlayChange={setOverlayOn}
              onClose={() => setPanel(undefined)}
              onReact={react}
              onOpenPerson={(name) =>
                setMenuFor(people.find((one) => one.name === name))
              }
              onSend={(body) => onSendChat?.(body)}
            />
          ) : (
            <PeoplePanel
              people={people}
              isHost={isHost}
              youId={youId}
              roomCode={roomCode}
              locked={locked}
              controlMode={controlMode}
              allowed={allowed}
              onClose={() => setPanel(undefined)}
              onLockedChange={(next) => {
                void host?.setLocked(next);
                setToast(next ? "Room locked" : "Room unlocked");
              }}
              onNewCode={() => {
                void host?.newCode().then((made) => {
                  setToast(made ? `New code: ${made}` : "Couldn't make a new code");
                });
              }}
              onControlModeChange={(mode) => void host?.setControlMode(mode)}
              onAllowedChange={(ids) => void host?.setAllowed(ids)}
              onEndRoom={() => setConfirmEnd(true)}
              onOpenPerson={setMenuFor}
            />
          )}
        </div>
      ) : null}

      {menuFor ? (
        <>
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setMenuFor(undefined)}
            className="absolute inset-0 cursor-default"
          />
          <div className="absolute bottom-[230px] left-10">
            <PersonMenu
              person={menuFor}
              isHost={isHost}
              onMute={() => {
                void host?.setMuted(menuFor.id, true);
                setToast(`${menuFor.name} is muted`);
                setMenuFor(undefined);
              }}
              onRemove={() => {
                void host?.remove(menuFor.id);
                setToast(`${menuFor.name} was removed`);
                setMenuFor(undefined);
              }}
              onHide={() => {
                setToast(`You won't see ${menuFor.name}'s messages`);
                setMenuFor(undefined);
              }}
              onReport={() => {
                setReportFor(menuFor);
                setMenuFor(undefined);
              }}
            />
          </div>
        </>
      ) : null}

      {toast ? (
        <p
          aria-live="polite"
          className="absolute bottom-[120px] left-1/2 -translate-x-1/2 animate-[toast-life_2800ms_ease-out_forwards] rounded-full border border-[color:var(--color-glass-border)] bg-[color:var(--color-glass)] px-4 py-2 text-sm text-white backdrop-blur-[6px]"
          onAnimationEnd={() => setToast(undefined)}
        >
          {toast}
        </p>
      ) : null}

      <ReportModal
        open={Boolean(reportFor)}
        onOpenChange={(next) => {
          if (!next) setReportFor(undefined);
        }}
        name={reportFor?.name ?? ""}
        onSend={() => {
          setReportFor(undefined);
          setToast("Thanks. We'll look into it.");
        }}
      />

      <EndRoomModal
        open={confirmEnd}
        onOpenChange={setConfirmEnd}
        onEnd={() => {
          setConfirmEnd(false);
          onEndRoom?.();
        }}
      />

      {viewer?.needsSoundTap ? (
        <button
          type="button"
          onClick={() => void viewer.unlockSound()}
          className="absolute inset-0 z-10 flex items-center justify-center bg-black/40"
        >
          <span className="flex items-center gap-3 rounded-full border border-[color:var(--color-glass-border)] bg-[color:var(--color-glass)] px-6 py-4 text-lg font-semibold text-white backdrop-blur-[6px]">
            <span aria-hidden>🔊</span> Tap to turn on sound
          </span>
        </button>
      ) : null}

      {wrapped ? (
        <WrapOverlay
          movieTitle={movieTitle}
          isHost={isHost}
          onWatchAnother={() => onWatchAnother?.()}
          onEndRoom={() => onEndRoom?.()}
          onStayAndChat={() => onStayAndChat?.()}
          onLeave={() => onLeave?.()}
        />
      ) : null}

      {/* Connection notices stay put while the controls fade. */}
      {problem === "weak" || problem === "reconnecting" || problem === "synced" ? (
        <div className="absolute left-1/2 top-[88px] flex -translate-x-1/2 flex-col items-center gap-3">
          {problem === "weak" ? <WeakConnectionBanner hostName={hostName} /> : null}
          {problem === "reconnecting" ? <ReconnectingBanner /> : null}
          {problem === "synced" ? <BackInSyncToast /> : null}
        </div>
      ) : null}

      {problem === "waiting" || problem === "stalled" ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="pointer-events-auto">
            {problem === "waiting" ? (
              <WaitingForHost hostName={hostName} />
            ) : (
              <StillCantConnect onRetry={() => onClearProblem?.()} />
            )}
          </div>
        </div>
      ) : null}

      <HostLeftModal
        open={problem === "hostleft"}
        onOpenChange={(next) => {
          if (!next) onClearProblem?.();
        }}
        hostName={hostName}
        onLeave={() => onLeave?.()}
        onExpired={() => onHostGone?.()}
      />

      <OfflineModal
        open={problem === "offline"}
        onOpenChange={(next) => {
          if (!next) onClearProblem?.();
        }}
        onRetry={() => onClearProblem?.()}
      />

      <StopSharingModal
        open={confirmStop}
        onOpenChange={setConfirmStop}
        onStop={() => {
          setConfirmStop(false);
          onStopSharing?.();
        }}
      />
    </div>
  );
}
