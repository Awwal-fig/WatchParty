/** Hosting is laptop-only (build spec §2, §10): phones and tablets can join
 *  and watch but cannot host.
 *
 *  Two separate questions, deliberately kept apart:
 *
 *  - `isHandheld()` — is this a phone or tablet? This alone decides whether
 *    "Create a room" opens the Create modal (1.2, Figma 31:822) or the
 *    "Hosting works on a laptop for now" sheet (M1.0b, Figma 46:889).
 *  - `browserCanCapture()` — can this browser capture a <video> element?
 *    A laptop on Safari or Firefox fails this, but it is still a laptop: the
 *    spec answers it at the file step with screen 3.3 ("Your browser can't
 *    share movies"), never with the phone sheet.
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

/** Can host: a laptop or desktop. */
export function canHost() {
  return !isHandheld();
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
