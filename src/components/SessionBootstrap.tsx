"use client";

import { useEffect } from "react";
import { signInAnonymously } from "@/lib/supabase/client";

/** Anonymous sign-in on first visit (build spec §4, Auth).
 *
 *  Each browser gets a Supabase user id and nothing else: no email, no
 *  password, no profile. The display name lives on the participant row,
 *  per room, so the same person can be "Awwal" in one room and "A" in
 *  another. */
export function SessionBootstrap() {
  useEffect(() => {
    let cancelled = false;

    signInAnonymously().catch((error) => {
      if (cancelled) return;
      // Nothing the viewer can do about it; the API routes answer 401 and
      // the screens show their own errors.
      console.error("Anonymous sign-in failed", error);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  return null;
}
