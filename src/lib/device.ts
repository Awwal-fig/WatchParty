import { useSyncExternalStore } from "react";

/** Who can host.
 *
 *  The build spec made this laptop-only (§2, §10), and for a while the
 *  code asked "is this a phone?". It now asks the question that
 *  actually decides the matter: can this browser capture a playing
 *  <video> element and publish it?
 *
 *  - Android Chrome can, so an Android phone can host.
 *  - No browser on iOS can, because every one of them is WebKit
 *    underneath and WebKit has never implemented captureStream. An
 *    iPhone gets the "hosting needs another device" sheet.
 *  - A laptop on Safari or Firefox is in the same position as the
 *    iPhone, and gets the same answer.
 *
 *  `isHandheld()` is still here because the layout cares which kind of
 *  device this is, even though hosting no longer does.
 */

/** A phone or tablet: no hosting, per build spec §10. */
export function isHandheld() {
  if (typeof window === "undefined") return false;

  const nav = navigator as Navigator & {
    userAgentData?: { mobile?: boolean };
  };

  // Chromium states it outright.
  if (typeof nav.userAgentData?.mobile === "boolean") {
    return nav.userAgentData.mobile;
  }

  // Elsewhere (Safari, Firefox, iPadOS — which claims a desktop UA), a touch
  // screen with no hovering pointer is the reliable signal. Window width is
  // deliberately not used: a narrow window on a laptop is still a laptop.
  const coarsePointer = window.matchMedia?.("(pointer: coarse)").matches ?? false;
  const cannotHover = window.matchMedia?.("(hover: none)").matches ?? false;
  const touchPoints = navigator.maxTouchPoints ?? 0;

  return coarsePointer && cannotHover && touchPoints > 0;
}

/** Can host: any browser that can capture a playing <video>, phones
 *  included. Safari and every browser on iOS cannot, because WebKit
 *  does not implement captureStream at all. */
export function canHost() {
  return browserCanCapture();
}

/** Can this browser capture the <video> element? Chrome and Edge can;
 *  Firefox uses mozCaptureStream; Safari cannot. Used at the movie-setup
 *  step, not when deciding which "Create a room" surface to show. */
export function browserCanCapture() {
  if (typeof window === "undefined") return true;

  const proto = HTMLVideoElement.prototype as HTMLVideoElement & {
    captureStream?: () => MediaStream;
    mozCaptureStream?: () => MediaStream;
  };

  return (
    typeof proto.captureStream === "function" ||
    typeof proto.mozCaptureStream === "function"
  );
}

/** `canHost()` for components, without tripping over the server render.
 *  The server has no browser to ask, so it answers "no" and the client
 *  corrects it on hydration. */
export function useCanHost() {
  return useSyncExternalStore(
    () => () => {},
    () => canHost(),
    () => false,
  );
}
