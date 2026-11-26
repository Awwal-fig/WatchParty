"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** Playback state for the room.
 *
 *  There is no media yet — the host's stream arrives with LiveKit at
 *  build-order step 7 — so this advances a local clock. Play, pause and
 *  seek are real state changes; the picture behind them is still a frame.
 *  Swap the body for the LiveKit track and keep the shape. */
export function usePlayback(durationSec: number) {
  const [playing, setPlaying] = useState(true);
  const [time, setTime] = useState(0);
  const last = useRef<number>(0);

  useEffect(() => {
    if (!playing) return;

    last.current = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      const elapsed = (now - last.current) / 1000;
      last.current = now;
      setTime((current) => Math.min(durationSec, current + elapsed));
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, durationSec]);

  const toggle = useCallback(() => setPlaying((on) => !on), []);
  const seek = useCallback(
    (seconds: number) =>
      setTime(Math.min(durationSec, Math.max(0, seconds))),
    [durationSec],
  );
  const nudge = useCallback(
    (by: number) => setTime((t) => Math.min(durationSec, Math.max(0, t + by))),
    [durationSec],
  );

  return { playing, time, duration: durationSec, toggle, seek, nudge };
}
