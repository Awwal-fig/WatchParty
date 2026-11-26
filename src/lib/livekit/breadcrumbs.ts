"use client";

/** Breadcrumbs that outlive the tab dying.
 *
 *  When Chrome kills the renderer ("Aw, Snap!", error code 5) there is
 *  no exception to catch and the console goes with it, so a crash while
 *  starting a movie tells us nothing at all. These marks are written to
 *  sessionStorage as each step completes, which survives the crash and
 *  the reload after it — so the next page life can say exactly how far
 *  sharing got before the tab went down. */

const KEY = "watchparty:sharing-steps";

export type ShareStep =
  | "playing"
  | "captured"
  | "sized"
  | "video-published"
  | "audio-published"
  | "done";

/** Plain English for each step, for the notice shown after a crash. */
const WHERE: Record<ShareStep, string> = {
  playing: "starting the film playing",
  captured: "capturing the picture from the file",
  sized: "scaling the picture down",
  "video-published": "sending the picture",
  "audio-published": "sending the sound",
  done: "finished",
};

type Run = { at: number; steps: ShareStep[] };

function read(): Run | undefined {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Run) : undefined;
  } catch {
    return undefined;
  }
}

/** Called when the host presses start, before anything heavy happens. */
export function beginShareRun() {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ at: Date.now(), steps: [] }));
  } catch {
    // Private mode, or storage full. Diagnostics are not worth failing for.
  }
}

export function markShareStep(step: ShareStep) {
  try {
    const run = read() ?? { at: Date.now(), steps: [] };
    run.steps.push(step);
    sessionStorage.setItem(KEY, JSON.stringify(run));
  } catch {
    // As above.
  }
}

export function clearShareRun() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // As above.
  }
}

/** If the last attempt to share began and never finished, this says
 *  where it stopped. An attempt that finished returns nothing. */
export function unfinishedShareRun(): string | undefined {
  const run = read();
  if (!run) return undefined;

  const last = run.steps[run.steps.length - 1];
  if (last === "done") return undefined;

  return last
    ? `It stopped while ${WHERE[last]}.`
    : "It stopped before the film began playing.";
}
