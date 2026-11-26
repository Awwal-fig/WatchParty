"use client";

import {
  ConnectionState,
  type Participant,
  type RemoteParticipant,
  Room,
  RoomEvent,
} from "livekit-client";
import { useCallback, useEffect, useRef, useState } from "react";
import { participantIdFromIdentity } from "./identity";

/** Connecting a browser to its room — build spec §7.3, build order step 6.
 *
 *  The token comes from our API, which decides from the caller's
 *  participant row whether they may publish. Nothing here grants itself
 *  permission. */

export type LivePerson = {
  /** The participants row id, taken from the LiveKit identity. */
  id: string;
  name: string;
  isLocal: boolean;
  /** Set by the server when they press "I'm ready" (lobby 3.4). */
  ready: boolean;
  isHost: boolean;
};

export type LiveRoomState = {
  room: Room | null;
  status: ConnectionState;
  people: LivePerson[];
  error?: string;
};

function toPerson(participant: Participant, isLocal: boolean): LivePerson | null {
  const id = participantIdFromIdentity(participant.identity);
  if (!id) return null;

  return {
    id,
    name: participant.name?.trim() || "Someone",
    isLocal,
    ready: participant.attributes?.ready === "1",
    isHost: participant.attributes?.role === "host",
  };
}

/** Connects to the room and keeps the people list in step with it.
 *  Pass `enabled: false` to stay disconnected (the room page does this
 *  until the visitor has actually joined). */
export function useLiveRoom(roomRef: string, enabled = true): LiveRoomState {
  const [state, setState] = useState<LiveRoomState>({
    room: null,
    status: ConnectionState.Disconnected,
    people: [],
  });

  const roomRefCurrent = useRef<Room | null>(null);

  const snapshot = useCallback((room: Room) => {
    const local = toPerson(room.localParticipant, true);
    const remote = [...room.remoteParticipants.values()]
      .map((person: RemoteParticipant) => toPerson(person, false))
      .filter((person): person is LivePerson => person !== null);

    const everyone = [local, ...remote].filter(
      (person): person is LivePerson => person !== null,
    );

    // The host leads the list, as the lobby designs show.
    return everyone.sort((a, b) => Number(b.isHost) - Number(a.isHost));
  }, []);

  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;
    // Both of these are off deliberately.
    //
    // adaptiveStream decides what resolution to ask for from the size
    // of the attached <video> elements, and will pause a track whose
    // elements it believes are not visible. The room has a desktop and
    // a mobile layout mounted at once with CSS hiding one, so two of
    // the three video elements measure 0x0 at any moment — which is
    // how a phone turned to landscape ended up with a blank player.
    //
    // dynacast pauses publishing layers nobody is subscribed to, which
    // earns its keep with a simulcast ladder. There is a single layer
    // now, so it has nothing to switch off except the whole film.
    const room = new Room({ adaptiveStream: false, dynacast: false });
    roomRefCurrent.current = room;

    const refresh = () => {
      if (cancelled) return;
      setState((current) => ({ ...current, room, people: snapshot(room) }));
    };

    const onState = (status: ConnectionState) => {
      if (cancelled) return;
      setState((current) => ({ ...current, room, status, people: snapshot(room) }));
    };

    room
      .on(RoomEvent.ParticipantConnected, refresh)
      .on(RoomEvent.ParticipantDisconnected, refresh)
      .on(RoomEvent.ParticipantAttributesChanged, refresh)
      .on(RoomEvent.ParticipantNameChanged, refresh)
      .on(RoomEvent.ConnectionStateChanged, onState);

    (async () => {
      try {
        const response = await fetch(`/api/rooms/${roomRef}/token`, {
          method: "POST",
        });
        const body = (await response.json()) as
          | { ok: true; token: string; url: string }
          | { ok: false; error: { message: string } };

        if (cancelled) return;

        if (!body.ok) {
          setState((current) => ({ ...current, error: body.error.message }));
          return;
        }

        await room.connect(body.url, body.token);
        if (cancelled) {
          await room.disconnect();
          return;
        }

        refresh();
      } catch {
        if (!cancelled) {
          setState((current) => ({
            ...current,
            error: "Couldn't connect to the room.",
          }));
        }
      }
    })();

    return () => {
      cancelled = true;
      room.removeAllListeners();
      void room.disconnect();
      roomRefCurrent.current = null;
    };
  }, [roomRef, enabled, snapshot]);

  return state;
}
