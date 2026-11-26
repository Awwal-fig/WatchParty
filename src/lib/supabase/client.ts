"use client";

import { createBrowserClient } from "@supabase/ssr";

/** The browser client. It may only read, and only its own room's rows:
 *  RLS blocks everything else (build spec §5). Writes go through the API. */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}

/** Anonymous sign-in on first visit (build spec §4, Auth). Each browser
 *  gets a user id; the display name lives on the participant row, not on
 *  the user. */
export async function signInAnonymously() {
  const supabase = createClient();
  const { data } = await supabase.auth.getSession();
  if (data.session) return data.session;

  const { data: signed, error } = await supabase.auth.signInAnonymously();
  if (error) throw error;
  return signed.session;
}
