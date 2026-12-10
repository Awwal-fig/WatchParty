"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCallback, useState, useSyncExternalStore } from "react";
import movieFrame from "@/../public/home/movie-frame.png";
import posterWall from "@/../public/home/now-showing-pill.png";
import { cn } from "@/lib/cn";
import { useSetup } from "@/lib/handoff";
import { unfinishedShareRun } from "@/lib/livekit/breadcrumbs";
import { useLiveRoom } from "@/lib/livekit/useLiveRoom";
import { useHostStream } from "./useHostStream";
import {
  useControlRequest,
  usePlaybackBroadcast,
  usePlaybackFollow,
  useVideoPlayback,
} from "./usePlaybackSync";
import { useViewerStream } from "./useViewerStream";
import { useOnline } from "@/lib/useOnline";
import { formatDuration } from "@/lib/movie";
import { QUALITY_COPY } from "@/lib/speedtest";
import { ChatComposer, ChatPanel, type ChatEntry } from "./ChatPanel";
import { Countdown } from "./Countdown";
import { DesktopPlayer } from "./DesktopPlayer";
import { MobilePlayer } from "./MobilePlayer";
import { LobbyCard } from "./LobbyCard";
import { MobileRoomTopBar } from "./MobileRoomTopBar";
import { PlayerTopBar } from "./PlayerTopBar";
import { usePlayback } from "./usePlayback";
import { initialsFor, type Person } from "./room-data";
import { type Problem, PROBLEMS } from "./room-data";
import { useRoomChat } from "./useRoomChat";
import { useRoomDetails, type RoomDetails } from "./useRoomDetails";
import { SYNC_DELAY_SEC, useDelayedMirror } from "./useDelayedMirror";
import { useRoomSignals } from "./useRoomSignals";
import { type Layout, useLayout } from "./useLayout";
import { useHostTools } from "./useHostTools";
import { useReactions } from "./FloatingReactions";

type Stage = "lobby" | "countdown" | "playing" | "wrap";

const STAGES: Stage[] = ["lobby", "countdown", "playing", "wrap"];

function subscribeToHistory(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
}

/** ?stage=countdown opens the room straight at that stage, so states only
 *  the host can trigger can still be reviewed. */
function useInitialStage(): Stage {
  const search = useSyncExternalStore(
    subscribeToHistory,
    () => window.location.search,
    () => "",
  );
  const asked = new URLSearchParams(search).get("stage");
  return STAGES.includes(asked as Stage) ? (asked as Stage) : "lobby";
}

/** ?control=off shows the room as someone whose controls the host turned
 *  off (4.2b). The server decides this for real, via can_control(). */
function useCanControl() {
  const search = useSyncExternalStore(
    subscribeToHistory,
    () => window.location.search,
    () => "",
  );
  return new URLSearchParams(search).get("control") !== "off";
}

/** ?problem=waiting|weak|reconnecting|synced|stalled|hostleft|offline opens
 *  the room in one of the problem states, for review. Live, these come from
 *  LiveKit events and navigator.onLine. */
function useProblemParam(): Problem | undefined {
  const search = useSyncExternalStore(
    subscribeToHistory,
    () => window.location.search,
    () => "",
  );
  const asked = new URLSearchParams(search).get("problem");
  return PROBLEMS.includes(asked as Problem) ? (asked as Problem) : undefined;
}

/** ?sync=off lets the host watch their own copy at real time again,
 *  which is the only way to see the difference the delay makes. */
function useSyncParam() {
  const search = useSyncExternalStore(
    subscribeToHistory,
    () => window.location.search,
    () => "",
  );
  return new URLSearchParams(search).get("sync") !== "off";
}

/** Who you are in the room is decided by the server, which stamps the
 *  role onto your LiveKit token — not by the browser. ?as=viewer and
 *  ?as=host remain only so the two layouts can still be reviewed against
 *  the designs. */
function useHostOverride(): boolean | undefined {
  const search = useSyncExternalStore(
    subscribeToHistory,
    () => window.location.search,
    () => "",
  );
  const params = new URLSearchParams(search);
  const asked = params.get("as");
  if (asked === "viewer" || params.get("control") === "off") return false;
  if (asked === "host") return true;
  return undefined;
}

export function RoomView({ code }: { code: string }) {
  const formattedCode = `${code.slice(0, 3)}-${code.slice(3)}`;
  // The URL sets the opening stage; anything the room does from then on
  // wins. (useState alone would freeze the server's "lobby" at hydration.)
  const initialStage = useInitialStage();
  const router = useRouter();
  const [moved, setStage] = useState<Stage>();
  const [ready, setReady] = useState(false);
  const canControlByUrl = useCanControl();
  const hostOverride = useHostOverride();
  const askedProblem = useProblemParam();
  const online = useOnline();
  const [dismissed, setDismissed] = useState(false);
  // Losing the connection outranks anything the URL asks for.
  const problem: Problem | undefined = dismissed
    ? undefined
    : online
      ? askedProblem
      : "offline";

  // Re-read when the room moves on, so a viewer sitting in the lobby
  // picks up the film the host has just started.
  const [roomVersion, setRoomVersion] = useState(0);
  const room = useRoomDetails(code, roomVersion);

  // Someone opening a room where the film is already playing goes
  // straight to it; the lobby is for rooms that have not started.
  const stage: Stage =
    moved ?? (room.status === "live" ? "playing" : initialStage);

  // Everyone in the room right now, straight from LiveKit (step 6).
  const live = useLiveRoom(code);
  const people: Person[] = live.people.map((person) => ({
    id: person.id,
    name: person.name,
    initials: initialsFor(person.name),
    // Being in the room is the only thing a browser can know about
    // someone else — LiveKit tells you what they publish, never what
    // they have subscribed to. Once the film is running that is
    // enough: they are connected to a room that is playing.
    status: person.isHost
      ? "host"
      : stage === "lobby" || stage === "countdown"
        ? person.ready
          ? "ready"
          : "joining"
        : "watching",
  }));
  const you = live.people.find((person) => person.isLocal);
  const youId = you?.id;

  // The server decides this, not the URL: it stamps the role on the
  // token, LiveKit carries it as an attribute, and it arrives here.
  // The server's answer arrives first (a plain fetch), LiveKit's a few
  // seconds later. Taking whichever we have stops the host being shown
  // the viewer's lobby while they wait to connect.
  const isHost = hostOverride ?? you?.isHost ?? room.you?.isHost ?? false;

  // What the host has allowed, as broadcast by the server when they
  // change it. Until one arrives the room is in its default state,
  // where everyone may control playback.
  const [allowedToControl, setAllowedToControl] =
    useState<Record<string, boolean>>();

  const canControl = !canControlByUrl
    ? false
    : isHost
      ? true
      : allowedToControl
        ? (allowedToControl[youId ?? ""] ?? false)
        : true;

  // What the host picked in setup, when they came through that flow.
  const setup = useSetup();
  // The host knows the film from their own setup; everyone else learns it
  // from the room, once the host has started something.
  const roomQuality = room.quality ?? "standard";
  const title =
    setup?.title ?? room.movieTitle ?? (stage === "lobby" ? "Not picked yet" : "The movie");
  const durationSec = setup?.durationSec ?? room.movieDurationSec ?? 0;
  const duration = durationSec > 0 ? formatDuration(durationSec) : "—";
  const quality = QUALITY_COPY[setup?.quality ?? roomQuality].value;
  // The controls pill shows the resolution; the host's sharing bar shows the
  // preset's name ("Sharing quality: Standard").
  const qualityLabel = QUALITY_COPY[setup?.quality ?? roomQuality].title;
  const thumbnail = setup?.thumbnail;
  const playback = usePlayback(durationSec);

  const hostStream = useHostStream(
    live.room,
    setup?.quality ?? "standard",
    isHost,
  );
  const { attachVideo: attachHostVideo, src: hostSrc } = hostStream;
  // Everyone subscribes, including the host — it costs nothing when
  // there is no remote screen share to attach.
  const viewer = useViewerStream(live.room);
  // The host watches their own file, and that same element is the one
  // captured and published — so what they see is what is sent.
  //
  // It is mounted here and never moved. Publishing begins in the lobby,
  // before any player exists, and re-parenting a <video> (into the
  // player, say, through a portal) destroys the element the capture is
  // running on: the sound carries on from a node that is no longer on
  // the page and the picture never appears. So it stays put and only
  // its size changes.
  const hostFilm = Boolean(isHost && hostSrc);

  // The host sits a second behind their own film so that what they see
  // is what the room sees. ?sync=off puts them back in front, which is
  // the only way to compare the two.
  // Always two elements, so there is one code path: with the delay set
  // to zero the mirror simply tracks the source, which is how it
  // behaved before.
  const matchRoom = useSyncParam();
  const { attachMirror } = useDelayedMirror(
    hostStream.element,
    hostFilm,
    matchRoom ? SYNC_DELAY_SEC : 0,
  );

  // If the tab died last time ("Aw, Snap!") there is no error to catch
  // and no console left to read, so the only account of what happened
  // is the trail of marks the last attempt left behind.
  const [lastFailure] = useState(() =>
    typeof window === "undefined" ? undefined : unfinishedShareRun(),
  );
  const chat = useRoomChat(code, live.room);
  // Locking, muting, removing and handing out playback control.
  const hostTools = useHostTools(code, { locked: room.locked, code });
  // Reactions live here, not inside each player, so one arriving from
  // someone else can be floated on this screen too. They used to be
  // purely local: you saw your own and nobody else's.
  const reactions = useReactions();
  const sendReaction = useCallback(
    (emoji: string) => {
      reactions.react(emoji);
      void chat.react(emoji);
    },
    [reactions, chat],
  );


  // The host publishes what their own <video> is doing; everyone else
  // follows it (§7.4). Nobody guesses at the position.
  usePlaybackBroadcast(live.room, hostStream.element, isHost && hostStream.sharing);
  const followed = usePlaybackFollow(live.room);
  const hostPlayback = useVideoPlayback(hostStream.element);
  const requestControl = useControlRequest(code);

  // The host's "Start the Movie" reaches everyone else here. Without
  // this, viewers never left the lobby however long they waited.
  useRoomSignals(live.room, {
    onCountdown: () => {
      setRoomVersion((version) => version + 1);
      setStage((current) =>
        current === "playing" || current === "wrap" ? current : "countdown",
      );
    },
    onLive: () => {
      setStage((current) => (current === "lobby" ? "playing" : current));
    },
    // The host's film has run out. They work this out from their own
    // clock; everyone else only ever finds out here.
    onFilmEnded: () => setStage("wrap"),
    // A viewer pressed pause. The server has already checked they are
    // allowed to, and relays it here — but nothing was applying it, so
    // viewer controls did nothing at all.
    onControlRequest: (action, positionSec) => {
      if (!isHost) return;

      if (action === "seek") {
        if (typeof positionSec === "number") hostPlayback.seek(positionSec);
        return;
      }

      const wantsPlaying = action === "play";
      if (hostPlayback.playing !== wantsPlaying) hostPlayback.toggle();
    },
    onReaction: (emoji, participantId) => {
      // Your own comes back from the server; you already saw it.
      if (participantId !== youId) reactions.react(emoji);
    },
    onPermissions: (canControlMap) => {
      setAllowedToControl(canControlMap);
    },
    onEnded: (reason) => {
      router.push(reason === "host_ended" ? "/?closed=ended" : "/?closed=host-left");
    },
    onRemoved: () => router.push("/?closed=removed"),
  });

  const playbackView = isHost && hostStream.element
    ? hostPlayback
    : followed
      ? {
          playing: followed.status === "playing",
          time: followed.positionSec,
          duration: followed.durationSec,
          // A viewer has no copy to scrub, so every control is a request
          // the server checks before passing to the host.
          toggle: () =>
            void requestControl(followed.status === "playing" ? "pause" : "play"),
          seek: (seconds: number) => void requestControl("seek", seconds),
          nudge: (by: number) =>
            void requestControl("seek", Math.max(0, followed.positionSec + by)),
        }
      : playback;

  /** Start the movie: publish first, so nobody counts down to a stream
   *  that never arrives, then tell the server (which broadcasts the
   *  countdown to everyone at the same instant). */
  const start = useCallback(async () => {
    // Publish first, so the stream is on its way before anyone counts
    // down to it. But a publish that goes wrong must not swallow the
    // start: the server has to hear about it either way, or the whole
    // room — the host included — sits in the lobby while the film plays
    // to nobody on the host's own laptop. Any trouble is shown to the
    // host instead, by the banner below.
    if (hostStream.src) await hostStream.start();

    void fetch(`/api/rooms/${code}/start`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        // Never store the placeholder the lobby shows.
        movieTitle: setup?.title ?? room.movieTitle ?? "Movie",
        durationSec: setup?.durationSec ?? 118 * 60,
        sizeBytes: 1,
        quality: setup?.quality ?? "standard",
      }),
    });

    setStage("countdown");
  }, [code, hostStream, room.movieTitle, setup]);
  const stopSharing = useCallback(async () => {
    await hostStream.stop();
    setStage("lobby");
  }, [hostStream]);
  const endRoom = useCallback(() => router.push("/?closed=ended"), [router]);
  const leaveRoom = useCallback(() => router.push("/"), [router]);
  const hostGone = useCallback(() => router.push("/?closed=host-left"), [router]);
  const watchAnother = useCallback(() => router.push("/?movie"), [router]);
  const stayAndChat = useCallback(() => setStage("playing"), []);
  const clearProblem = useCallback(() => setDismissed(true), []);
  const wrap = useCallback(() => setStage("wrap"), []);
  const layout = useLayout();
  const played = useCallback(() => setStage("playing"), []);
  const markReady = useCallback(() => {
    // Optimistic: the tick appears at once, and the server mirrors it
    // onto this person's LiveKit attributes for everyone else.
    setReady(true);
    void fetch(`/api/rooms/${code}/ready`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ready: true }),
    });
  }, [code]);

  const shared = {
    layout,
    room,
    people,
    youId,
    title,
    duration,
    quality,
    qualityLabel,
    thumbnail,
    formattedCode,
    stage,
    ready,
    canControl,
    isHost,
    viewer,
    hostFilm,
    host: isHost ? hostTools : undefined,
    chat,
    reactions,
    onReact: sendReaction,
    problem,
    playback: playbackView,
    onStart: start,
    onDone: played,
    onReady: markReady,
    onStopSharing: stopSharing,
    onEndRoom: endRoom,
    onLeave: leaveRoom,
    onClearProblem: clearProblem,
    onHostGone: hostGone,
    onWatchAnother: watchAnother,
    onStayAndChat: stayAndChat,
    onWrap: wrap,
  };

  const showingFilm = stage === "playing" || stage === "wrap";

  return (
    <>
      {hostFilm ? (
        <>
          {/* The element the room receives. Hidden and muted: it runs at
              real time, and the host neither watches nor hears it. */}
          <video
            ref={attachHostVideo}
            src={hostSrc}
            playsInline
            muted
            className="pointer-events-none fixed left-0 top-0 h-px w-px opacity-0"
          />

          {/* The element the host watches, held a second behind so what
              they see is what the room is seeing. */}
          <video
            ref={attachMirror}
            src={hostSrc}
            playsInline
            className={
              showingFilm
                ? "fixed inset-0 h-full w-full bg-black object-contain"
                : "pointer-events-none fixed left-0 top-0 h-px w-px opacity-0"
            }
          />
        </>
      ) : null}

      {/* Sharing went wrong. The host used to get no word of this at
          all — the film simply played to them and to no one else. */}
      {isHost && !hostStream.error && hostStream.warning ? (
        <div className="fixed inset-x-0 top-4 z-50 flex justify-center px-4">
          <div className="flex max-w-[560px] items-start gap-3 rounded-2xl border border-[color:var(--color-glass-border)] bg-[rgba(11,11,18,0.94)] px-5 py-4 backdrop-blur-[6px]">
            <span aria-hidden className="text-xl leading-none">
              🔇
            </span>
            <div className="flex flex-col gap-1 text-left">
              <p className="text-sm font-bold text-white">Playing without sound</p>
              <p className="text-sm text-secondary">{hostStream.warning}</p>
            </div>
          </div>
        </div>
      ) : null}

      {isHost && hostStream.error ? (
        <div className="fixed inset-x-0 top-4 z-50 flex justify-center px-4">
          <div className="flex max-w-[560px] items-start gap-3 rounded-2xl border border-[#f04438]/50 bg-[rgba(11,11,18,0.94)] px-5 py-4 backdrop-blur-[6px]">
            <span aria-hidden className="text-xl leading-none">
              ⚠️
            </span>
            <div className="flex flex-col gap-1 text-left">
              <p className="text-sm font-bold text-white">
                Trouble sharing the movie
              </p>
              <p className="text-sm text-secondary">{hostStream.error}</p>
            </div>
          </div>
        </div>
      ) : null}

      {/* A reload empties the tab's memory, and the film only ever
          existed there — it is never uploaded. Say so plainly instead of
          leaving the host with silence and a black screen. */}
      {isHost && !hostSrc && showingFilm ? (
        <div className="fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
          <div className="flex max-w-[560px] flex-col items-center gap-3 rounded-2xl border border-[color:var(--color-glass-border)] bg-[rgba(11,11,18,0.92)] px-5 py-4 text-center backdrop-blur-[6px]">
            <p className="text-base font-bold text-white">
              Your movie file was lost when the page reloaded
            </p>
            <p className="text-sm text-secondary">
              The file never leaves your laptop, so refreshing lets go of it.
              Choose it again to carry on — everyone stays in the room.
            </p>
            {lastFailure ? (
              <p className="text-sm text-[color:var(--color-rose-light)]">
                Sharing didn&apos;t finish last time. {lastFailure}
              </p>
            ) : null}
            <button
              type="button"
              onClick={watchAnother}
              className="h-11 rounded-full bg-[image:var(--grad-twilight)] px-6 text-sm font-bold text-white"
            >
              Choose the file again
            </button>
          </div>
        </div>
      ) : null}

      {/* Laptop: the host's room. Phones are viewer-only (build spec §2). */}
      <DesktopRoom {...shared} />
      <MobileRoom {...shared} />
      <span className="sr-only">Room {code}</span>
    </>
  );
}

type RoomProps = {
  /** Which layout is really on screen, so only that one builds a
   *  <video> for the incoming film. */
  layout: Layout;
  room: RoomDetails;
  people: Person[];
  youId?: string;
  title: string;
  duration: string;
  quality: string;
  qualityLabel: string;
  thumbnail?: string;
  formattedCode: string;
  stage: Stage;
  ready: boolean;
  canControl: boolean;
  isHost: boolean;
  viewer: ReturnType<typeof useViewerStream>;
  /** Set only for the host: their own copy of the film, which is the
   *  element that gets captured and published. */
  /** True when the host's own film is on screen behind the player, so
   *  the player draws no picture and nothing opaque over it. */
  hostFilm?: boolean;
  host?: ReturnType<typeof useHostTools>;
  chat: ReturnType<typeof useRoomChat>;
  reactions: ReturnType<typeof useReactions>;
  onReact: (emoji: string) => void;
  problem?: Problem;
  playback: ReturnType<typeof usePlayback>;
  onStart: () => void | Promise<void>;
  onDone: () => void;
  onReady: () => void;
  onStopSharing: () => void | Promise<void>;
  onEndRoom: () => void;
  onLeave: () => void;
  onClearProblem: () => void;
  onHostGone: () => void;
  onWatchAnother: () => void;
  onStayAndChat: () => void;
  onWrap: () => void;
};

/** 3.4 Lobby (host) — Figma 39:90 — and 4.1 Countdown — Figma 39:200. */
function DesktopRoom({
  layout,
  room,
  people,
  youId,
  title,
  duration,
  quality,
  qualityLabel,
  thumbnail,
  formattedCode,
  stage,
  ready,
  canControl,
  isHost,
  viewer,
  hostFilm,
  host,
  chat,
  reactions,
  onReact,
  problem,
  playback,
  onStart,
  onDone,
  onReady,
  onStopSharing,
  onEndRoom,
  onLeave,
  onClearProblem,
  onHostGone,
  onWatchAnother,
  onStayAndChat,
  onWrap,
}: RoomProps) {
  if (stage === "playing" || stage === "wrap") {
    return (
      <main
        className={cn(
          "relative hidden h-viewport min-h-[832px] w-full overflow-hidden md:block phone-landscape:hidden",
          hostFilm ? "bg-transparent" : "bg-bg",
        )}
      >
        <DesktopPlayer
          picture={layout === "desktop"}
          poster={movieFrame}
          thumbnail={thumbnail}
          roomName={room.name}
          movieTitle={title}
          hostName={room.host}
          watching={people.length}
          quality={quality}
          qualityLabel={qualityLabel}
          canControl={canControl}
          isHost={isHost}
          viewer={viewer}
          hostFilm={hostFilm}
          host={host}
          playback={playback}
          seedMessages={chat.floating}
          people={people}
          youId={youId ?? ""}
          roomCode={formattedCode}
          chatLines={chat.lines}
          onSendChat={chat.send}
          reactions={reactions}
          onReact={onReact}
          problem={problem}
          onStopSharing={onStopSharing}
          onEndRoom={onEndRoom}
          onLeave={onLeave}
          onClearProblem={onClearProblem}
          onHostGone={onHostGone}
          wrapped={stage === "wrap"}
          onWrap={onWrap}
          onWatchAnother={onWatchAnother}
          onStayAndChat={onStayAndChat}
        />
      </main>
    );
  }

  return (
    <main className="relative hidden min-h-[832px] w-full overflow-hidden bg-bg md:block phone-landscape:hidden">
      {/* The lobby sits over the poster wall; the countdown over the movie. */}
      <Image
        src={stage === "lobby" ? posterWall : movieFrame}
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover"
      />

      {stage === "lobby" ? (
        <div className="absolute inset-0 bg-black/[0.78]" />
      ) : (
        <>
          <div className="absolute inset-x-0 top-0 h-[180px] bg-gradient-to-b from-[rgba(11,11,18,0.85)] to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent via-[60%] to-[rgba(11,11,18,0.85)]" />
          <div className="absolute inset-0 bg-black/55" />
        </>
      )}

      <div className="absolute inset-x-10 top-6">
        <PlayerTopBar
          roomName={room.name}
          watching={`· ${
            stage === "lobby"
              ? `${people.length} here`
              : `${people.length} watching`
          }`}
        />
      </div>

      {stage === "lobby" ? (
        <div className="relative flex justify-center px-10 pb-16 pt-24">
          <LobbyCard
            variant={isHost ? "host" : "viewer"}
            roomName={room.name}
            hostName={room.host}
            roomType={room.type}
            movie={{ title, meta: `${duration} · Streaming in ${quality}`, thumbnail }}
            people={people}
            youId={youId ?? (isHost ? "p1" : "p4")}
            isReady={ready}
            onStart={onStart}
            onReady={onReady}
          />
        </div>
      ) : null}

      {stage === "countdown" ? (
        <div className="absolute inset-x-0 top-[233px] flex justify-center">
          <Countdown onDone={onDone} />
        </div>
      ) : null}
    </main>
  );
}

/** M3.4 Lobby — Figma 48:941 — and M4.1 Countdown — Figma 48:1007. */
function MobileRoom({
  layout,
  room,
  people,
  youId,
  title,
  duration,
  quality,
  thumbnail,
  stage,
  ready,
  canControl,
  isHost,
  viewer,
  chat,
  reactions,
  onReact,
  playback,
  onStart,
  onDone,
  onReady,
  onWatchAnother,
  onStayAndChat,
  onEndRoom,
  onLeave,
}: RoomProps) {
  if (stage === "playing" || stage === "wrap") {
    return (
      <main className="bg-bg md:hidden phone-landscape:block">
        <MobilePlayer
          layout={layout}
          poster={movieFrame}
          thumbnail={thumbnail}
          roomName={room.name}
          movieTitle={title}
          hostName={room.host}
          watching={people.length}
          quality={quality}
          canControl={canControl}
          playback={playback}
          chat={chat.lines as ChatEntry[]}
          seedMessages={chat.floating}
          onSendChat={chat.send}
          reactions={reactions}
          onReact={onReact}
          viewer={viewer}
          isHost={isHost}
          wrapped={stage === "wrap"}
          onWatchAnother={onWatchAnother}
          onStayAndChat={onStayAndChat}
          onEndRoom={onEndRoom}
          onLeave={onLeave}
        />
      </main>
    );
  }

  return (
    <main className="flex min-h-viewport flex-col bg-bg md:hidden phone-landscape:flex">
      <div className="pt-[max(env(safe-area-inset-top),8px)]">
        <MobileRoomTopBar
          title={stage === "lobby" ? "Lobby" : room.name}
          subtitle={
            stage === "lobby"
              ? room.name
              : `${people.length} watching · Private`
          }
        />
      </div>

      {stage === "lobby" ? (
        <div className="relative flex-1 overflow-hidden">
          <Image src={posterWall} alt="" fill sizes="100vw" className="object-cover" />
          <div className="absolute inset-0 bg-black/80" />
          <div className="relative px-4 pb-10 pt-2">
            <LobbyCard
              size="sm"
              variant={isHost ? "host" : "viewer"}
              roomName={room.name}
              hostName={room.host}
              roomType={room.type}
              movie={{ title, meta: `${duration} · ${quality}`, thumbnail }}
              people={people}
              youId={youId ?? ""}
              isReady={ready}
              onStart={onStart}
              onReady={onReady}
            />
          </div>
        </div>
      ) : (
        <>
          <div className="relative aspect-video w-full shrink-0 overflow-hidden bg-black">
            <Image src={movieFrame} alt="" fill sizes="100vw" className="object-cover" />
            {stage === "countdown" ? (
              <div className="absolute inset-0 flex items-center justify-center bg-black/55">
                <Countdown size="sm" onDone={onDone} />
              </div>
            ) : null}
          </div>

          <div className="shrink-0 border-b border-border px-4 py-3">
            <p className="text-base font-bold text-text">{title}</p>
            <p className="text-sm text-secondary">
              Hosted by {room.host} · Streaming in {quality}
            </p>
          </div>

          <ChatPanel entries={chat.lines as ChatEntry[]} />
          <ChatComposer onSend={chat.send} onReact={onReact} />
        </>
      )}
    </main>
  );
}
