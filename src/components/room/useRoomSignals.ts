"use client";

import { type Room, RoomEvent } from "livekit-client";
import { useEffect, useRef } from "react";
import { decodeMessage } from "@/lib/livekit/messages";

/** What the room tells everyone — build spec §7.4.
 *
 *  The host pressing "Start the Movie" sends `room.countdown` through
 *  the server to every browser. Nothing was listening for it, so the
 *  host moved to the film on their own and everyone else sat in the
 *  lobby watching nothing happen. This is the ear for those signals. */

export type RoomSignals = {
  /** The host has started: everyone counts down to the same instant. */
  onCountdown?: (startsAt: number) => void;
  /** A playback update arrived — proof the film is already running, for
   *  anyone who joined after the countdown had been and gone. */
  onLive?: () => void;
  /** The host's film has reached its end.
   *
   *  Viewers cannot work this out for themselves: what they receive is
   *  a live stream, which has no duration and no end, so the check the
   *  host runs against the clock can never fire for them. Without this
   *  the host saw "That's a wrap" and everyone else sat watching a
   *  frozen last frame. */
  onFilmEnded?: () => void;
  /** Host only: a viewer has asked to play, pause or seek, and the
   *  server has already checked they are allowed to. */
  onControlRequest?: (
    action: "play" | "pause" | "seek",
    positionSec: number | undefined,
    fromName: string,
  ) => void;
  /** Someone sent a reaction; float it over the film. */
  onReaction?: (emoji: string, participantId: string) => void;
  /** The host changed who may control playback, or who is muted. */
  onPermissions?: (
    canControl: Record<string, boolean>,
    muted: Record<string, boolean>,
  ) => void;
  onHostLeft?: (deadline: number) => void;
  onHostBack?: () => void;
  onEnded?: (reason: "host_ended" | "host_gone" | "inactive") => void;
  onRemoved?: () => void;
};

export function useRoomSignals(room: Room | null, handlers: RoomSignals) {
  // Held in a ref so a new set of callbacks each render does not
  // re-subscribe to the room on every render.
  const latest = useRef(handlers);
  useEffect(() => {
    latest.current = handlers;
  });

  useEffect(() => {
    if (!room) return;

    const onData = (payload: Uint8Array) => {
      const message = decodeMessage(payload);
      if (!message) return;

      switch (message.type) {
        case "room.countdown":
          latest.current.onCountdown?.(message.startsAt);
          break;
        case "playback.state":
          if (message.status === "ended") latest.current.onFilmEnded?.();
          else latest.current.onLive?.();
          break;
        case "control.request":
          latest.current.onControlRequest?.(
            message.action,
            message.positionSec,
            message.fromName,
          );
          break;
        case "reaction":
          latest.current.onReaction?.(message.emoji, message.participantId);
          break;
        case "room.permissions_changed":
          latest.current.onPermissions?.(message.canControl, message.muted);
          break;
        case "room.host_left":
          latest.current.onHostLeft?.(message.deadline);
          break;
        case "room.host_back":
          latest.current.onHostBack?.();
          break;
        case "room.ended":
          latest.current.onEnded?.(message.reason);
          break;
        case "room.removed":
          latest.current.onRemoved?.();
          break;
        default:
          break;
      }
    };

    room.on(RoomEvent.DataReceived, onData);
    return () => {
      room.off(RoomEvent.DataReceived, onData);
    };
  }, [room]);
}
