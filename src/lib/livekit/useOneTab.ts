"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** One tab per room, per browser.
 *
 *  A LiveKit identity is p_<participantId> — one per person per room,
 *  because the server maps it back to a database row to target data
 *  messages, mirror the ready flag and remove people. So two tabs of the
 *  same browser arrive as the same participant, and the SFU disconnects
 *  the older one: the host opening their room a second time silently
 *  killed the film for everyone, with nothing on screen to say why.
 *
 *  The identity can't be made per-tab without breaking that mapping, so
 *  the second tab is kept out instead. A Web Lock is what holds the
 *  place: the browser drops it when the tab closes or crashes, which a
 *  flag in storage would not — that would lock someone out of their own
 *  room until they cleared it.
 *
 *  Being shut out of a tab you can't find is its own trap, so the new
 *  tab can ask for the room. The holder hears it over a BroadcastChannel,
 *  lets go, and says where the room went. */

export type TabClaim = "pending" | "held" | "taken";

const key = (roomRef: string) => `watchparty-room-${roomRef}`;

/** Browsers without the Web Locks API keep the old behaviour: one tab
 *  works, a second evicts it. Better than barring everyone. */
function locksAvailable() {
  return typeof navigator !== "undefined" && typeof navigator.locks?.request === "function";
}

/** Takes the place, or reports that another tab has it. Where there is
 *  no Web Locks API there is nothing to hold, so the tab is let through
 *  and the old behaviour stands: one tab works, a second evicts it. */
async function grab(name: string): Promise<(() => void) | null> {
  if (!locksAvailable()) return () => {};

  let release: (() => void) | null = null;

  const held = await new Promise<boolean>((resolve) => {
    void navigator.locks.request(name, { ifAvailable: true }, (lock) => {
      if (!lock) {
        resolve(false);
        return;
      }
      // Holding the lock means not returning from here. The promise this
      // callback gives back is what keeps it, until release() settles it.
      return new Promise<void>((letGo) => {
        release = letGo;
        resolve(true);
      });
    });
  });

  return held ? release : null;
}

export function useOneTab(roomRef: string, enabled: boolean) {
  const [claim, setClaim] = useState<TabClaim>("pending");
  // "taken" covers two different situations: arriving second, and being
  // asked for the room you had. Only the second needs explaining.
  const [yielded, setYielded] = useState(false);
  const release = useRef<(() => void) | null>(null);
  const channel = useRef<BroadcastChannel | null>(null);
  const live = useRef(true);

  const letGo = useCallback(() => {
    release.current?.();
    release.current = null;
  }, []);

  useEffect(() => {
    if (!enabled) return;

    live.current = true;
    const name = key(roomRef);

    // Without a channel the lock still keeps the tabs apart; only
    // handing the room over between them stops working.
    const post =
      typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(name);
    channel.current = post;

    if (post) {
      // Another tab wants the room. Step aside and say so.
      post.onmessage = (event: MessageEvent) => {
        if (event.data !== "take-over" || !live.current) return;
        if (!release.current) return;
        letGo();
        setYielded(true);
        setClaim("taken");
      };
    }

    void (async () => {
      const got = await grab(name);
      if (!live.current) {
        got?.();
        return;
      }
      release.current = got;
      setClaim(got ? "held" : "taken");
    })();

    return () => {
      live.current = false;
      if (post) {
        post.onmessage = null;
        post.close();
      }
      channel.current = null;
      letGo();
    };
  }, [roomRef, enabled, letGo]);

  // Let this tab go when the page does, rather than waiting on React.
  useEffect(() => {
    const drop = () => letGo();
    window.addEventListener("pagehide", drop);
    return () => window.removeEventListener("pagehide", drop);
  }, [letGo]);

  /** Ask whichever tab holds the room to hand it over. */
  const takeOver = useCallback(async () => {
    setClaim("pending");
    setYielded(false);
    const name = key(roomRef);
    channel.current?.postMessage("take-over");

    // The holder lets go on its own clock, so try for a moment rather
    // than once. If it never answers — a tab that is gone but whose
    // lock the browser has not reaped yet — say so again.
    for (let attempt = 0; attempt < 24; attempt += 1) {
      const got = await grab(name);
      if (got) {
        if (!live.current) {
          got();
          return;
        }
        release.current = got;
        setClaim("held");
        return;
      }
      await new Promise((r) => setTimeout(r, 125));
    }

    if (live.current) setClaim("taken");
  }, [roomRef]);

  return { claim, yielded, takeOver };
}
