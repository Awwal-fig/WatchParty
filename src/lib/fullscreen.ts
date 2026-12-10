"use client";

/** Going full screen on a phone, across browsers that disagree about
 *  how it is done.
 *
 *  The player called `document.documentElement.requestFullscreen()`,
 *  which is the standard and which iOS Safari does not implement at
 *  all — so on an iPhone the button did nothing, silently. iOS only
 *  allows a <video> element to go full screen, through its own
 *  `webkitEnterFullscreen`, and it has no orientation lock, so there
 *  the best we can do is ask the person to turn the phone. */

type WebkitElement = Element & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

type WebkitVideo = HTMLVideoElement & {
  webkitEnterFullscreen?: () => void;
  webkitSupportsFullscreen?: boolean;
};

type WebkitDocument = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};

type LockableOrientation = ScreenOrientation & {
  lock?: (orientation: "landscape") => Promise<void>;
};

export type CinemaOutcome =
  /** Full screen, and turned to landscape. */
  | "landscape"
  /** Full screen, but the phone decides the orientation. */
  | "fullscreen"
  /** Nothing doing — the person has to turn the phone themselves. */
  | "turn-your-phone";

export function isFullscreen(): boolean {
  const owner = document as WebkitDocument;
  return Boolean(document.fullscreenElement ?? owner.webkitFullscreenElement);
}

/** Takes the player full screen and, where the browser allows it, turns
 *  it to landscape. Returns what actually happened, so the player can
 *  say "turn your phone" rather than appear broken. */
export async function enterCinema(
  container: HTMLElement | null,
  video?: HTMLVideoElement | null,
): Promise<CinemaOutcome> {
  const target = container as WebkitElement | null;

  if (target?.requestFullscreen) {
    try {
      await target.requestFullscreen();
    } catch {
      // Refused — fall through to the video-only route below.
    }
  } else if (target?.webkitRequestFullscreen) {
    try {
      await target.webkitRequestFullscreen();
    } catch {
      // As above.
    }
  }

  if (!isFullscreen()) {
    const player = video as WebkitVideo | null | undefined;

    // Some browsers refuse a container but allow the <video> itself.
    if (player?.requestFullscreen) {
      try {
        await player.requestFullscreen();
      } catch {
        // Fall through to the iOS route.
      }
    }

    // iPhone: only a <video> may go full screen, and only through this.
    //
    // `webkitSupportsFullscreen` used to gate this call. It should not:
    // it reports false until the element has metadata, and a <video>
    // fed by a live stream can sit at false even while it is plainly
    // playing. Reading it turned "iOS has not decided yet" into "this
    // phone cannot do it", and the button did nothing. Trying and
    // catching costs nothing and is honest about the answer.
    if (!isFullscreen() && player?.webkitEnterFullscreen) {
      try {
        player.webkitEnterFullscreen();
        // iOS turns the film to landscape itself and has no API to ask.
        return "fullscreen";
      } catch {
        return "turn-your-phone";
      }
    }

    if (!isFullscreen()) return "turn-your-phone";
  }

  const orientation = screen.orientation as LockableOrientation | undefined;
  if (orientation?.lock) {
    try {
      await orientation.lock("landscape");
      return "landscape";
    } catch {
      // Locking is refused on a desktop, and unsupported on iOS.
    }
  }

  return "fullscreen";
}

export async function exitCinema() {
  const owner = document as WebkitDocument;

  try {
    screen.orientation?.unlock?.();
  } catch {
    // Nothing was locked.
  }

  try {
    if (document.exitFullscreen) await document.exitFullscreen();
    else if (owner.webkitExitFullscreen) await owner.webkitExitFullscreen();
  } catch {
    // Already out.
  }
}
