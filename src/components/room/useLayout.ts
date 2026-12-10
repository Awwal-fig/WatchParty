"use client";

import { useSyncExternalStore } from "react";

/** Which of the three player layouts is actually on screen.
 *
 *  The layouts themselves are chosen in CSS, and that is right for
 *  chrome: it costs nothing to lay out a panel nobody can see. It is
 *  the wrong tool for the film, because a hidden <video> is not an
 *  idle one. Every layout rendered its own, and all three were handed
 *  the same incoming track.
 *
 *  Two of the three are invisible, so on a laptop nobody noticed. An
 *  iPhone plays one video at a time: give it three elements fed by one
 *  stream and it picks one, which is as likely to be a hidden one as
 *  not. Turning the phone sideways swapped which layout was visible
 *  without changing iOS's mind about which element owned the picture —
 *  so the sound carried on and the screen went black.
 *
 *  This says which layout is really showing, so exactly one element is
 *  ever built. The queries are the ones in globals.css, kept in step
 *  with them by hand. */
export type Layout = "desktop" | "portrait" | "landscape";

/** Matches the `phone-landscape` variant in globals.css. */
const LANDSCAPE = "(orientation: landscape) and (max-height: 500px)";
/** Matches Tailwind's `md` breakpoint. */
const DESKTOP = "(min-width: 768px)";

function read(): Layout {
  if (window.matchMedia(LANDSCAPE).matches) return "landscape";
  if (window.matchMedia(DESKTOP).matches) return "desktop";
  return "portrait";
}

function subscribe(onChange: () => void) {
  const queries = [window.matchMedia(LANDSCAPE), window.matchMedia(DESKTOP)];
  for (const query of queries) query.addEventListener("change", onChange);
  // Turning a phone can change the viewport before the media query
  // settles on some browsers; this catches the rest.
  window.addEventListener("orientationchange", onChange);
  window.addEventListener("resize", onChange);

  return () => {
    for (const query of queries) query.removeEventListener("change", onChange);
    window.removeEventListener("orientationchange", onChange);
    window.removeEventListener("resize", onChange);
  };
}

export function useLayout(): Layout {
  // The server has no viewport. Desktop is the safe guess: it is the
  // only layout that can host, and a phone corrects it on hydration
  // before any stream has arrived.
  return useSyncExternalStore(subscribe, read, () => "desktop" as Layout);
}
