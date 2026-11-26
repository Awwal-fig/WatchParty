import "server-only";

import { createClient } from "@supabase/supabase-js";

/** The service-role client. It bypasses RLS, so it is the only thing that
 *  writes — and only from an API route that has already checked the
 *  caller's participant row (build spec §12, "Server is the gate").
 *
 *  `server-only` makes importing this from a client component a build
 *  error, so the key can never reach the browser. */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error(
      "Supabase is not configured: set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.",
    );
  }

  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
