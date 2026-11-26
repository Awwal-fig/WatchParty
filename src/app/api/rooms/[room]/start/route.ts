import { resolveCaller } from "@/lib/api/caller";
import { fail, ok } from "@/lib/api/respond";
import { startRoomBody } from "@/lib/api/schemas";
import { PROTOCOL_VERSION } from "@/lib/livekit/messages";
import { broadcast } from "@/lib/livekit/server";
import { isHost } from "@/lib/permissions";
import { permissionsOf } from "@/lib/api/caller";
import { createAdminClient } from "@/lib/supabase/admin";

/** POST /api/rooms/[id]/start — the host starts the movie (screen 4.1).
 *  Everyone counts down to the same instant. */
const COUNTDOWN_MS = 3000;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ room: string }> },
) {
  const { room: ref } = await params;
  const caller = await resolveCaller(ref);

  if (!caller) return fail("unauthorised", "Join the room first.");
  if (!caller.participant || !isHost(permissionsOf(caller.participant))) {
    return fail("forbidden", "Only the host can start the movie.");
  }
  if (caller.room.status === "ended") {
    return fail("ended", "This room doesn't exist anymore.");
  }
  if (caller.room.status === "live") {
    return fail("bad_request", "The movie is already playing.");
  }

  const parsed = startRoomBody.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return fail("bad_request", parsed.error.issues[0]?.message ?? "Check the movie details.");
  }

  const { movieTitle, durationSec, sizeBytes, quality } = parsed.data;
  const startsAt = Date.now() + COUNTDOWN_MS;

  const { error } = await createAdminClient()
    .from("rooms")
    .update({
      status: "live",
      movie_title: movieTitle,
      movie_duration_sec: Math.round(durationSec),
      movie_size_bytes: Math.round(sizeBytes),
      quality,
      last_activity_at: new Date().toISOString(),
    })
    .eq("id", caller.room.id);

  if (error) return fail("server_error", "Couldn't start the movie. Try again.");

  try {
    await broadcast(caller.room.id, {
      v: PROTOCOL_VERSION,
      type: "room.countdown",
      startsAt,
    });
  } catch {
    // The room is live either way; the host's own client starts the
    // countdown from the response.
  }

  return ok({ startsAt });
}
