import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

/** Rate limits from build spec §12, counted in Postgres. */
export const LIMITS = {
  createRoom: { max: 5, window: "1 hour" },
  join: { max: 20, window: "1 minute" },
  chat: { max: 1, window: "1 second" },
  control: { max: 4, window: "1 second" },
  codeLookup: { max: 10, window: "1 minute" },
} as const;

export type LimitName = keyof typeof LIMITS;

/** Counts one attempt and says whether the caller may proceed.
 *
 *  `subject` is the Supabase user id for per-person limits, or the client
 *  IP for the ones the spec counts per IP (joins, code lookups).
 *
 *  If the counter itself fails we let the request through: a broken
 *  limiter should not take the product down. */
export async function allow(subject: string, limit: LimitName): Promise<boolean> {
  const { max, window } = LIMITS[limit];

  try {
    const { data, error } = await createAdminClient().rpc("take_rate_limit", {
      p_subject: subject,
      p_action: limit,
      p_limit: max,
      p_window: window,
    });

    if (error) return true;
    return data !== false;
  } catch {
    return true;
  }
}

/** The caller's IP, for the limits the spec counts per IP. */
export function callerIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return request.headers.get("x-real-ip") ?? "unknown";
}
