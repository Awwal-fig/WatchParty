"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { CantJoinModal, type CantJoinReason } from "@/components/modals/CantJoinModal";
import { CantShareModal, type CantShareReason } from "@/components/modals/CantShareModal";
import { ChooseMovieModal } from "@/components/modals/ChooseMovieModal";
import { SharingQualityModal } from "@/components/modals/SharingQualityModal";
import { CreateRoomModal } from "@/components/modals/CreateRoomModal";
import { EnterNameModal } from "@/components/modals/EnterNameModal";
import { HostingNeedsLaptopSheet } from "@/components/modals/HostingNeedsLaptopSheet";
import { JoinRoomModal } from "@/components/modals/JoinRoomModal";
import { type ClosedReason, RoomClosedModal } from "@/components/modals/RoomClosedModal";
import { RoomCodeModal } from "@/components/modals/RoomCodeModal";
import { browserCanCapture, useCanHost } from "@/lib/device";
import { keepChosenFile, saveSetup } from "@/lib/handoff";
import {
  clearConverted,
  OutOfRoomError,
  repackageToMp4,
  TooLargeToRepackageError,
} from "@/lib/convert/repackage";
import { inspectMovie } from "@/lib/movie";
import type { ChosenMovie } from "@/lib/movie";
import type { ConnectionResult, Quality } from "@/lib/speedtest";

/** The room this visitor has just created or is joining. Until an API
 *  call fills it in, the screens fall back to the example from the
 *  designs so they still read sensibly. */
type ActiveRoom = {
  id?: string;
  code: string;
  name: string;
  hostName: string;
};

const EXAMPLE: ActiveRoom = {
  code: "154772",
  name: "Friday Night Movie",
  hostName: "Awwal",
};

export type HomeView =
  | { kind: "none" }
  | { kind: "create" }
  | { kind: "code" }
  | { kind: "join" }
  | { kind: "name" }
  | { kind: "cant"; reason: CantJoinReason }
  | { kind: "movie" }
  | { kind: "quality"; force?: ConnectionResult["status"] }
  | { kind: "cantshare" }
  | { kind: "closed"; reason: ClosedReason };

const CANT_REASONS: CantJoinReason[] = ["full", "locked", "gone", "removed"];

function viewToQuery(view: HomeView) {
  switch (view.kind) {
    case "create":
      return "?create";
    case "code":
      return "?code";
    case "join":
      return "?join";
    case "name":
      return "?name";
    case "movie":
      return "?movie";
    case "quality":
      return view.force ? `?quality=${view.force}` : "?quality";
    case "cantshare":
      return "?cantshare";
    case "closed":
      return `?closed=${view.reason}`;
    case "cant":
      return `?cant=${view.reason}`;
    default:
      return window.location.pathname;
  }
}

function queryToView(search: string): HomeView {
  const params = new URLSearchParams(search);
  if (params.has("create")) return { kind: "create" };
  if (params.has("code")) return { kind: "code" };
  if (params.has("join")) return { kind: "join" };
  if (params.has("name")) return { kind: "name" };
  if (params.has("movie")) return { kind: "movie" };
  if (params.has("quality")) {
    const forced = params.get("quality");
    const states: ConnectionResult["status"][] = ["great", "ok", "slow"];
    return {
      kind: "quality",
      force: states.includes(forced as ConnectionResult["status"])
        ? (forced as ConnectionResult["status"])
        : undefined,
    };
  }
  if (params.has("cantshare")) return { kind: "cantshare" };
  const closed = params.get("closed");
  const reasons: ClosedReason[] = ["ended", "host-left", "removed"];
  if (closed && reasons.includes(closed as ClosedReason)) {
    return { kind: "closed", reason: closed as ClosedReason };
  }
  const cant = params.get("cant");
  if (cant && (CANT_REASONS as string[]).includes(cant)) {
    return { kind: "cant", reason: cant as CantJoinReason };
  }
  return { kind: "none" };
}

const NAVIGATION_EVENT = "watchparty:navigate";

function subscribe(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  window.addEventListener(NAVIGATION_EVENT, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(NAVIGATION_EVENT, onChange);
  };
}

/** Create a room and Join a room open as modals over the home page, with
 *  ?create and ?join in the URL so the back button closes them (spec §9). */
export function useHomeModals() {
  const search = useSyncExternalStore(
    subscribe,
    () => window.location.search,
    () => "",
  );
  const view = queryToView(search);

  const go = useCallback((next: HomeView, replace = false) => {
    const url = viewToQuery(next);
    if (replace) window.history.replaceState(null, "", url);
    else window.history.pushState(null, "", url);
    window.dispatchEvent(new Event(NAVIGATION_EVENT));
  }, []);

  const close = useCallback(() => {
    window.history.pushState(null, "", window.location.pathname);
    window.dispatchEvent(new Event(NAVIGATION_EVENT));
  }, []);

  return { view, go, close };
}

export function HomeModals({
  view,
  go,
  close,
}: {
  view: HomeView;
  go: (next: HomeView, replace?: boolean) => void;
  close: () => void;
}) {
  // Hosting is laptop-only (build spec §2, §10). "Create a room" opens the
  // Create modal on a laptop and the M1.0b sheet on a phone or tablet — and
  // also below the 768px breakpoint, where the whole page is the viewer-only
  // mobile layout.
  const router = useRouter();
  const [room, setRoom] = useState<ActiveRoom>(EXAMPLE);
  const enterRoom = useCallback(
    (code: string) => {
      window.history.replaceState(null, "", window.location.pathname);
      router.push(`/r/${code}`);
    },
    [router],
  );

  const startHosting = useCallback(
    (quality: Quality, chosen?: ChosenMovie) => {
      if (chosen) {
        saveSetup({
          title: chosen.title.replace(/\.[^.]+$/, ""),
          durationSec: chosen.durationSec,
          quality,
          thumbnail: chosen.thumbnail,
        });
      }
      enterRoom(room.code);
    },
    [enterRoom, room.code],
  );

  const [movie, setMovie] = useState<ChosenMovie>();
  // The film that was turned away, held so it can be repackaged in
  // place rather than chosen again.
  const [rejected, setRejected] = useState<File>();
  const [converting, setConverting] = useState(false);
  const [convertProgress, setConvertProgress] = useState(0);

  const [shareProblem, setShareProblem] = useState<CantShareReason>({
    kind: "browser",
  });

  // A converted film is written to disk so that holding onto it costs
  // the browser nothing. Being back on the home screen means no film is
  // in play, so whatever a previous evening left behind can go — a
  // feature film is not something to leave on someone's disk.
  useEffect(() => {
    void clearConverted();
  }, []);

  const repackage = useCallback(async () => {
    if (!rejected) return;

    setConverting(true);
    setConvertProgress(0);

    try {
      const mp4 = await repackageToMp4(rejected, ({ ratio }) =>
        setConvertProgress(ratio),
      );
      const inspected = await inspectMovie(mp4);
      keepChosenFile(mp4, inspected.url);
      setMovie(inspected);
      setRejected(undefined);
      go({ kind: "quality" }, true);
    } catch (cause) {
      console.error("[watchparty] repackaging failed", cause);
      setShareProblem({
        kind: "file",
        diagnosis: {
          container: "unknown",
          verdict: "unreadable",
          repackageable: false,
          message:
            cause instanceof TooLargeToRepackageError
              ? "This film is too large to repackage in the browser. Converting it with VLC takes about a minute and has no size limit."
              : cause instanceof OutOfRoomError
                ? // It got partway and ran out of room, which is worth
                  // saying plainly: after a wait that long the obvious
                  // thing to try is the same film again, and it would
                  // fail again in the same place.
                  "This film ran the browser out of memory partway through — the converter here can only hold about 2 GB at once, and this one needs more. Converting it with VLC or HandBrake has no size limit and will work."
                : "Repackaging didn't work on this film. Converting it with VLC should do it.",
        },
      });
    } finally {
      setConverting(false);
    }
  }, [rejected, go]);


  // Hosting is gated on what the browser can actually do, not on the
  // size of the screen. Android Chrome can capture a playing <video>
  // and so can host; no WebKit browser can, which rules out every
  // browser on an iPhone or iPad whatever it is called. The old rule
  // turned away Android phones that were perfectly capable.
  const hostable = useCanHost();

  const wantsCreate = view.kind === "create";
  const showCreate = wantsCreate && hostable;
  const showLaptop = wantsCreate && !hostable;

  const keepOpen = (open: boolean) => {
    if (!open) close();
  };

  return (
    <>
      <CreateRoomModal
        open={showCreate}
        onOpenChange={keepOpen}
        onCreated={(created) => {
          setRoom({
            id: created.room.id,
            code: created.room.code,
            name: created.room.name,
            hostName: created.hostName,
          });
          go({ kind: "code" }, true);
        }}
      />

      <HostingNeedsLaptopSheet
        open={showLaptop}
        onOpenChange={keepOpen}
        onJoinWithCode={() => go({ kind: "join" }, true)}
      />

      <RoomCodeModal
        open={view.kind === "code"}
        onOpenChange={keepOpen}
        code={room.code}
        onChooseMovie={() => {
          // A laptop on Safari is still a laptop: the browser limit is
          // answered here, at the file step, with screen 3.3.
          if (!browserCanCapture()) {
            setShareProblem({ kind: "browser" });
            go({ kind: "cantshare" }, true);
            return;
          }
          go({ kind: "movie" }, true);
        }}
      />

      <JoinRoomModal
        open={view.kind === "join"}
        onOpenChange={keepOpen}
        onFound={(code, preview) => {
          setRoom({
            code,
            name: preview.name ?? "this room",
            hostName: preview.hostName ?? "the host",
          });
          go({ kind: "name" }, true);
        }}
        onRefused={(reason) => go({ kind: "cant", reason }, true)}
      />

      <EnterNameModal
        open={view.kind === "name"}
        onOpenChange={keepOpen}
        code={room.code}
        roomName={room.name}
        hostName={room.hostName}
        onEntered={() => enterRoom(room.code)}
        onRefused={(reason) => go({ kind: "cant", reason }, true)}
      />

      <ChooseMovieModal
        open={view.kind === "movie"}
        onOpenChange={keepOpen}
        movie={movie}
        onPicked={setMovie}
        onCleared={() => setMovie(undefined)}
        onUseMovie={() => go({ kind: "quality" })}
        onUnplayable={(diagnosis, file) => {
          setShareProblem({ kind: "file", diagnosis });
          // Kept so it can be repackaged without asking for it again.
          setRejected(file);
          go({ kind: "cantshare" });
        }}
      />

      <SharingQualityModal
        open={view.kind === "quality"}
        onOpenChange={keepOpen}
        force={view.kind === "quality" ? view.force : undefined}
        onContinue={(quality) => startHosting(quality, movie)}
      />

      <CantShareModal
        open={view.kind === "cantshare"}
        onOpenChange={keepOpen}
        reason={shareProblem}
        sizeBytes={rejected?.size}
        converting={converting}
        progress={convertProgress}
        onRepackage={rejected ? repackage : undefined}
        onChooseAnother={() => {
          setMovie(undefined);
          setRejected(undefined);
          go({ kind: "movie" }, true);
        }}
      />

      <RoomClosedModal
        open={view.kind === "closed"}
        onOpenChange={keepOpen}
        reason={view.kind === "closed" ? view.reason : "ended"}
        hostName={room.hostName}
        onBackHome={close}
      />

      <CantJoinModal
        open={view.kind === "cant"}
        onOpenChange={keepOpen}
        reason={view.kind === "cant" ? view.reason : "full"}
        hostName={room.hostName}
        onBackHome={close}
      />
    </>
  );
}
