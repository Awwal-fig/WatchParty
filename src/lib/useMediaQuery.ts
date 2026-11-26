"use client";

import { useCallback, useSyncExternalStore } from "react";

/** SSR-safe media query. The server snapshot assumes the desktop layout,
 *  matching the mobile-last order of the marketing page. */
export function useMediaQuery(query: string, serverValue = false) {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    [query],
  );

  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => serverValue,
  );
}
