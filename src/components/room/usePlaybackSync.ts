"use client";

import { type Room, RoomEvent } from "livekit-client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  decodeMessage,
  encodeMessage,
  PROTOCOL_VERSION,
} from "@/lib/livekit/messages";

/** Keeping everyone on the same moment — build spec §7.4.
 *
 *  The host's browser is the only source of truth. It publishes
 *  playback.state every two seconds and on every change; viewers follow
 *  it. Viewers never guess: if the host says paused at 52:10, that is
 *  what the bar shows. */

export type PlaybackState = {
  status: "playing" | "paused" | "buffering" | "ended";
  positionSec: number;
  durationSec: number;
  /** When the host sent it, so a viewer can allow for the hop. */
  at: number;
};

const HEARTBEAT_MS = 2000;

/** Host: publish the state of the hidden <video>. */
export function usePlaybackBroadcast(
  room: Room | null,
  video: HTMLVideoElement | null,
  enabled: boolean,
) {
  useEffect(() => {
    if (!room || !video || !enabled) return;

    const send = (status: PlaybackState["status"]) => {
      const message = encodeMessage({
        v: PROTOCOL_VERSION,
        type: "playback.state",
        status,
        positionSec: video.currentTime,
        durationSec: Number.isFinite(video.duration) ? video.duration : 0,
        at: Date.now(),
      });

      // Lossy: a dropped update is replaced two seconds later, and
      // waiting for redelivery would only make it stale.
      void room.localParticipant
        .publishData(message, { reliable: false, topic: "playback.state" })
        .catch(() => {});
    };

    const onPlay = () => send("playing");
    const onPause = () => send("paused");
    const onWaiting = () => send("buffering");
    const onEnded = () => send("ended");

    video.addEventListener("play", onPlay);
    video.addEventListener("pause", onPause);
    video.addEventListener("waiting", onWaiting);
    video.addEventListener("ended", onEnded);

    // The spec asks for timeupdate rather than an interval: a background
    // tab throttles timers, and the clock would drift from the film.
    let lastBeat = 0;
    const onTime = () => {
      const now = Date.now();
      if (now - lastBeat < HEARTBEAT_MS) return;
      lastBeat = now;
      send(video.paused ? "paused" : "playing");
    };
    video.addEventListener("timeupdate", onTime);

    return () => {
      video.removeEventListener("play", onPlay);
      video.removeEventListener("pause", onPause);
      video.removeEventListener("waiting", onWaiting);
      video.removeEventListener("ended", onEnded);
      video.removeEventListener("timeupdate", onTime);
    };
  }, [room, video, enabled]);
}

/** Viewer: follow the host's playback state. */
export function usePlaybackFollow(room: Room | null): PlaybackState | undefined {
  const [state, setState] = useState<PlaybackState>();
  const latest = useRef(0);

  useEffect(() => {
    if (!room) return;

    const onData = (payload: Uint8Array) => {
      const message = decodeMessage(payload);
      if (!message || message.type !== "playback.state") return;

      // Lossy delivery can arrive out of order; ignore anything older
      // than what we already have.
      if (message.at < latest.current) return;
      latest.current = message.at;

      setState({
        status: message.status,
        positionSec: message.positionSec,
        durationSec: message.durationSec,
        at: message.at,
      });
    };

    room.on(RoomEvent.DataReceived, onData);
    return () => {
      room.off(RoomEvent.DataReceived, onData);
    };
  }, [room]);

  return state;
}

/** The host's own controls, driving the real <video>. What they do here
 *  is what every viewer sees, because the stream is this element's
 *  output. */
export function useVideoPlayback(video: HTMLVideoElement | null) {
  const [tick, setTick] = useState(0);

  // Held in a ref so the handlers drive the element rather than
  // mutating a hook argument.
  const elementRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    elementRef.current = video;
  }, [video]);

  useEffect(() => {
    if (!video) return;
    const bump = () => setTick((n) => n + 1);

    video.addEventListener("timeupdate", bump);
    video.addEventListener("play", bump);
    video.addEventListener("pause", bump);
    video.addEventListener("durationchange", bump);

    return () => {
      video.removeEventListener("timeupdate", bump);
      video.removeEventListener("play", bump);
      video.removeEventListener("pause", bump);
      video.removeEventListener("durationchange", bump);
    };
  }, [video]);

  void tick;

  return {
    playing: video ? !video.paused : false,
    time: video?.currentTime ?? 0,
    duration:
      video && Number.isFinite(video.duration) ? video.duration : 0,
    toggle: () => {
      const element = elementRef.current;
      if (!element) return;
      if (element.paused) void element.play();
      else element.pause();
    },
    seek: (seconds: number) => {
      const element = elementRef.current;
      if (element) element.currentTime = seconds;
    },
    nudge: (by: number) => {
      const element = elementRef.current;
      if (element) element.currentTime = Math.max(0, element.currentTime + by);
    },
  };
}

/** Ask the host to play, pause or seek. Viewers cannot publish data, so
 *  this goes through the server, which checks can_control() first. */
export function useControlRequest(roomRef: string) {
  return useCallback(
    async (action: "play" | "pause" | "seek", positionSec?: number) => {
      const response = await fetch(`/api/rooms/${roomRef}/control`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action, positionSec }),
      });
      return response.ok;
    },
    [roomRef],
  );
}
