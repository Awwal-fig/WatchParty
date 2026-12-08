"use client";

import { useCallback, useEffect, useRef } from "react";

/** Holding the host's own picture back so they are not ahead of the room.
 *
 *  The host plays the film off their own disk, so they see it instantly,
 *  while everyone else waits for it to be captured, encoded, carried
 *  across the internet and decoded. That gap cannot be closed by making
 *  the viewers faster — a second or so is simply what the trip costs.
 *  It can be closed by making the host later.
 *
 *  Delaying the element that is being captured would achieve nothing:
 *  the stream comes from that element, so everything would shift
 *  together and the gap would stay exactly where it was. So there are
 *  two elements playing the same file:
 *
 *  - the **source**, hidden and muted, playing at real time. This is
 *    the one `captureStream` takes and the room receives. (A muted
 *    element still publishes its sound: muting changes what comes out
 *    of the host's speakers, not what is captured.)
 *  - the **mirror**, visible and audible, held a second behind. This is
 *    the one the host watches, and it lands at about the moment the
 *    room sees the same frame.
 *
 *  The cost is decoding the film twice over. That is real, but it is
 *  far cheaper than encoding it twice, which is what took the tab down
 *  earlier in this project — decoding H.264 is hardware work on any
 *  machine that can host at all.
 */

/** How far behind the host sits. Roughly the trip a frame makes:
 *  capture and encode, the network, then decode at the other end. */
export const SYNC_DELAY_SEC = 1;

/** How often to compare the two. Often enough to correct drift, rarely
 *  enough to cost nothing. */
const CHECK_MS = 250;

/** Past this much drift, jump rather than creep — a seek is visible,
 *  but so is being three seconds out. */
const SEEK_THRESHOLD_SEC = 0.75;

/** Nudging the speed closes small gaps invisibly; anything beyond this
 *  would be audible as a change in pitch. */
const MAX_RATE_NUDGE = 0.06;

function clamp(value: number, low: number, high: number) {
  return Math.min(high, Math.max(low, value));
}

export function useDelayedMirror(
  source: HTMLVideoElement | null,
  enabled: boolean,
  delaySec: number = SYNC_DELAY_SEC,
) {
  const mirrorRef = useRef<HTMLVideoElement | null>(null);

  const attachMirror = useCallback((element: HTMLVideoElement | null) => {
    if (!element) return undefined;
    mirrorRef.current = element;
    return () => {
      if (mirrorRef.current === element) mirrorRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!source) return;

    const mirror = mirrorRef.current;

    // Switched off: the host watches the element being captured, and is
    // a second ahead of everyone, which is how this started.
    if (!enabled) {
      if (mirror) mirror.pause();
      return;
    }

    const tick = () => {
      const behind = mirrorRef.current;
      if (!behind) return;

      if (source.paused) {
        if (!behind.paused) behind.pause();
        return;
      }

      const target = Math.max(0, source.currentTime - delaySec);
      const drift = behind.currentTime - target;

      if (Math.abs(drift) > SEEK_THRESHOLD_SEC) {
        // Too far out to creep back: jump. This is also what happens
        // when the host seeks, which is exactly right.
        behind.currentTime = target;
        behind.playbackRate = 1;
      } else {
        // Ahead of where it should be: play a little slower. Behind:
        // a little faster. Small enough that nobody hears it.
        behind.playbackRate = clamp(
          1 - drift * 0.4,
          1 - MAX_RATE_NUDGE,
          1 + MAX_RATE_NUDGE,
        );
      }

      if (behind.paused) void behind.play().catch(() => {});
    };

    const timer = window.setInterval(tick, CHECK_MS);
    tick();

    return () => {
      window.clearInterval(timer);
      const behind = mirrorRef.current;
      if (behind) behind.playbackRate = 1;
    };
  }, [source, enabled, delaySec]);

  return { attachMirror };
}
