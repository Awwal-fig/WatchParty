import { allow, callerIp } from "@/lib/api/rateLimit";
import { fail, ok } from "@/lib/api/respond";
import { roomCode } from "@/lib/api/schemas";
import { PRIVATE_ROOM_LIMIT } from "@/lib/permissions";
import { createAdminClient } from "@/lib/supabase/admin";
import { currentUserId } from "@/lib/supabase/server";

/** GET /api/rooms/[code] — the preview the join screens need.
 *
 *  Open to anyone, so failed lookups are throttled per IP to stop
 *  someone walking the million possible codes (build spec §12). */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ room: string }> },
) {
  const { room: raw } = await params;

  const parsed = roomCode.safeParse(raw);
  if (!parsed.success) {
    return fail("bad_request", "Room codes are six digits.");
  }

  if (!(await allow(callerIp(request), "codeLookup"))) {
    return fail("rate_limited", "Too many tries. Wait a minute and try again.");
  }

  const admin = createAdminClient();

  const { data: room } = await admin
    .from("rooms")
    .select(
      "id, name, status, locked, host_user_id, movie_title, movie_duration_sec, quality",
    )
    .eq("code", parsed.data)
    .neq("status", "ended")
    .maybeSingle();

  if (!room) {
    return ok({ exists: false });
  }

  const { data: people } = await admin
    .from("participants")
    .select("id, user_id, display_name, role, removed, left_at")
    .eq("room_id", room.id);

  const active = (people ?? []).filter(
    (person) => !person.removed && person.left_at === null,
  );
  const host = (people ?? []).find((person) => person.role === "host");

  // Who the caller is in this room, when they are signed in. The room
  // page needs this before LiveKit has finished connecting: without it
  // the host spends the first few seconds looking at the viewer's
  // screen, waiting for themselves to start the movie.
  const userId = await currentUserId();
  const me = userId
    ? (people ?? []).find((person) => person.user_id === userId)
    : undefined;

  return ok({
    exists: true,
    name: room.name,
    hostName: host?.display_name ?? null,
    peopleCount: active.length,
    full: active.length >= PRIVATE_ROOM_LIMIT,
    locked: room.locked,
    status: room.status,
    // What the host is showing, so viewers see the real film rather than
    // the example from the designs.
    movieTitle: room.movie_title,
    movieDurationSec: room.movie_duration_sec,
    quality: room.quality,
    you: me
      ? { participantId: me.id, isHost: me.role === "host", removed: me.removed }
      : null,
  });
}
