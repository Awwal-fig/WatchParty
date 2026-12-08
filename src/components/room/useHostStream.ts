"use client";

import type { Room } from "livekit-client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  beginShareRun,
  clearShareRun,
  markShareStep,
} from "@/lib/livekit/breadcrumbs";
import { takeChosenFile } from "@/lib/handoff";
import {
  CaptureUnsupportedError,
  NoVideoTrackError,
  type PublishedMovie,
  publishMovie,
  unpublishMovie,
} from "@/lib/livekit/host";
import type { Quality } from "@/lib/speedtest";

/** The host side of the stream — build spec §7.1.
 *
 *  Holds the hidden <video> that plays the host's own file, publishes
 *  its output to the room, and keeps the laptop from going to sleep
 *  while it does. */

export type HostStream = {
  /** The hidden element, once it is on the page. */
  element: HTMLVideoElement | null;
  /** Put this on a hidden <video>: a callback ref, so the element is
   *  captured without anyone reading a ref during render. */
  attachVideo: (element: HTMLVideoElement | null) => void;
  /** The object URL of the chosen file, if we still have it. */
  src?: string;
  sharing: boolean;
  error?: string;
  /** Sharing worked, but something about it is worth saying — the film
   *  going out silently, above all. Not a failure: the evening carries
   *  on, the host just needs to know before everyone asks. */
  warning?: string;
  start: () => Promise<boolean>;
  stop: () => Promise<void>;
};

export function useHostStream(
  room: Room | null,
  quality: Quality,
  enabled: boolean,
): HostStream {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [element, setElement] = useState<HTMLVideoElement | null>(null);
  const attachVideo = useCallback((node: HTMLVideoElement | null) => {
    videoRef.current = node;
    setElement(node);
  }, []);
  const publishedRef = useRef<PublishedMovie>(null);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);

  const [sharing, setSharing] = useState(false);
  const [error, setError] = useState<string>();
  const [warning, setWarning] = useState<string>();

  const chosen = enabled ? takeChosenFile() : undefined;

  const start = useCallback(async () => {
    const video = videoRef.current;
    if (!room || !video) return false;

    beginShareRun();

    try {
      // Audio tracks only exist once playback has begun (§7.1.3), so the
      // film starts before anything is captured.
      //
      // Muted on purpose: this element is the one being captured, and
      // the host does not watch it. They watch the mirror, a second
      // behind, and hear that instead. Muting changes what reaches the
      // speakers, not what `captureStream` publishes, so the room still
      // gets the sound.
      video.muted = true;
      await video.play();

      // Playing is not the same as decoding. A container Chrome cannot
      // handle can reach this line with no picture at all, and
      // capturing from it is what took the whole tab down.
      if (!video.videoWidth || !video.videoHeight) {
        throw new NoVideoTrackError("This file won't play here.");
      }

      markShareStep("playing");

      const published = await publishMovie(room, video, quality);
      publishedRef.current = published;
      markShareStep("done");
      clearShareRun();
      setSharing(true);
      setError(undefined);
      setWarning(
        published.silent
          ? "This film is playing with no sound. Your browser can't decode its audio — usually AC3 or DTS. Convert the audio to AAC and everyone will hear it."
          : undefined,
      );

      // Ask the laptop to stay awake while sharing (§7.1.7).
      try {
        wakeLockRef.current =
          (await navigator.wakeLock?.request("screen")) ?? null;
      } catch {
        // Not fatal; the "keep this tab open" banner still warns them.
      }

      return true;
    } catch (cause) {
      // The reason is kept, not flattened to "try again": this is the
      // one place that knows why a movie failed to go out, and without
      // it the host is left guessing at a silent room.
      console.error("[watchparty] couldn't publish the movie", cause);

      if (cause instanceof CaptureUnsupportedError) {
        setError("Your browser can't share movies. Use the latest Chrome or Edge to host.");
      } else if (cause instanceof NoVideoTrackError) {
        setError("This file won't play here. Try an MP4 (H.264).");
      } else {
        const detail = cause instanceof Error ? cause.message : String(cause);
        setError(`Couldn't start sharing: ${detail}`);
      }
      return false;
    }
  }, [room, quality]);

  const stop = useCallback(async () => {
    const published = publishedRef.current;
    if (room && published) await unpublishMovie(room, published);

    publishedRef.current = null;
    videoRef.current?.pause();
    setSharing(false);

    try {
      await wakeLockRef.current?.release();
    } catch {
      // Already gone.
    }
    wakeLockRef.current = null;
  }, [room]);

  // Release the wake lock if the tab is left for long enough to lose it.
  useEffect(() => {
    return () => {
      void wakeLockRef.current?.release().catch(() => {});
      wakeLockRef.current = null;
    };
  }, []);

  return {
    attachVideo,
    element,
    src: chosen?.url,
    sharing,
    error,
    warning,
    start,
    stop,
  };
}
