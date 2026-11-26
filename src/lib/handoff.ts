"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import type { Quality } from "./speedtest";

/** What the host picked during setup, handed to the room on navigation.
 *  A stopgap until the Zustand room store lands (build spec §13, step 4);
 *  the movie file itself never travels, only its details. */
export type SetupHandoff = {
  title: string;
  durationSec: number;
  quality: Quality;
  thumbnail?: string;
};

/** The chosen file itself, kept in memory for the hop from the setup
 *  modals into the room. Navigation there is client-side, so the module
 *  survives; a reload does not, and the host is asked to pick again —
 *  which is right, because the object URL is gone too. The file is never
 *  uploaded anywhere. */
let chosenFile: { file: File; url: string } | undefined;

export function keepChosenFile(file: File, url: string) {
  if (chosenFile && chosenFile.url !== url) {
    URL.revokeObjectURL(chosenFile.url);
  }
  chosenFile = { file, url };
}

export function takeChosenFile() {
  return chosenFile;
}

export function releaseChosenFile() {
  if (chosenFile) URL.revokeObjectURL(chosenFile.url);
  chosenFile = undefined;
}

const KEY = "watchparty:setup";
const EVENT = "watchparty:setup-changed";

export function saveSetup(setup: SetupHandoff) {
  sessionStorage.setItem(KEY, JSON.stringify(setup));
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function useSetup(): SetupHandoff | undefined {
  const getSnapshot = useCallback(() => sessionStorage.getItem(KEY), []);
  const raw = useSyncExternalStore(subscribe, getSnapshot, () => null);

  return useMemo(() => {
    if (!raw) return undefined;
    try {
      return JSON.parse(raw) as SetupHandoff;
    } catch {
      return undefined;
    }
  }, [raw]);
}
