"use client";

import { useEffect, useState } from "react";

/** The room as the server knows it — name, host, whether it is still
 *  open. The room page used to render the example room from the designs
 *  ("Friday Night Movie", hosted by Awwal) whoever you were and whatever
 *  room you had joined; this is where the real one comes from. */

export type RoomDetails = {
  name: string;
  host: string;
  type: string;
  status?: "lobby" | "live" | "ended";
  locked?: boolean;
  /** Set once the host has started something. */
  movieTitle?: string;
  movieDurationSec?: number;
  quality?: "data_saver" | "standard" | "hd";
  /** Who the caller is in this room, as the server sees it. Known well
   *  before LiveKit finishes connecting. `null` — not undefined — is the
   *  server saying you are not in this room: the difference is what lets
   *  a shared link ask someone for their name instead of dropping them
   *  into a lobby that can never move on. */
  you?: { participantId: string; isHost: boolean; removed: boolean } | null;
  /** The server has answered. Nothing above is known until it has. */
  loaded?: boolean;
  /** The code matches no room that is still open. */
  missing?: boolean;
};

/** Shown for the moment between opening the page and the first reply.
 *  Deliberately plain: a placeholder that cannot be mistaken for someone
 *  else's room. */
export const PENDING_ROOM: RoomDetails = {
  name: "Room",
  host: "the host",
  type: "Private room",
};

type Preview = {
  ok: true;
  exists: boolean;
  name?: string | null;
  hostName?: string | null;
  status?: "lobby" | "live" | "ended";
  locked?: boolean;
  movieTitle?: string | null;
  movieDurationSec?: number | null;
  quality?: "data_saver" | "standard" | "hd";
  you?: { participantId: string; isHost: boolean; removed: boolean } | null;
};

/** `refreshKey` re-reads the room: pass something that changes when the
 *  room moves on, so viewers pick up the film the host just started. */
export function useRoomDetails(code: string, refreshKey?: unknown): RoomDetails {
  const [details, setDetails] = useState<RoomDetails>(PENDING_ROOM);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const response = await fetch(`/api/rooms/${code}`);
        const body = (await response.json()) as Preview | { ok: false };

        if (cancelled) return;

        if (!("exists" in body) || !body.exists) {
          setDetails({ ...PENDING_ROOM, loaded: true, missing: true });
          return;
        }

        setDetails({
          loaded: true,
          name: body.name?.trim() || "Room",
          host: body.hostName?.trim() || "the host",
          type: "Private room",
          status: body.status,
          locked: body.locked,
          movieTitle: body.movieTitle ?? undefined,
          movieDurationSec: body.movieDurationSec ?? undefined,
          quality: body.quality,
          you: body.you ?? null,
        });
      } catch {
        // Couldn't ask. Say the answer is in so the page stops waiting,
        // but claim nothing about the room or who you are in it: the
        // room is let through rather than barred on a flaky network.
        if (!cancelled) setDetails({ ...PENDING_ROOM, loaded: true });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [code, refreshKey]);

  return details;
}
