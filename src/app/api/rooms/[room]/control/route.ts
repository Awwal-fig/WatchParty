import { permissionsOf, resolveCaller } from "@/lib/api/caller";
import { allow } from "@/lib/api/rateLimit";
import { fail, ok } from "@/lib/api/respond";
import { controlBody } from "@/lib/api/schemas";
import { PROTOCOL_VERSION } from "@/lib/livekit/messages";
import { broadcast } from "@/lib/livekit/server";
import { canControl } from "@/lib/permissions";
import { createAdminClient } from "@/lib/supabase/admin";

/** POST /api/rooms/[id]/control — ask the host to play, pause or seek.
 *
 *  Viewers cannot publish data, so this is the only way a request can
 *  reach the host — and it only gets there after can_control() passes
 *  (build spec §6, "Why controls go through the server"). */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ room: string }> },
) {
  const { room: ref } = await params;
  const caller = await resolveCaller(ref);

  if (!caller) return fail("unauthorised", "Join the room first.");
  if (!caller.participant) return fail("not_found", "You're not in this room.");
  if (caller.room.status === "ended") {
    return fail("ended", "This room doesn't exist anymore.");
  }

  if (!(await allow(caller.userId, "control"))) {
    return fail("rate_limited", "Slow down a moment.");
  }

  if (!canControl({ controlMode: caller.room.control_mode }, permissionsOf(caller.participant))) {
    return fail("no_control", "Only the host can control playback.");
  }

  const parsed = controlBody.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return fail("bad_request", parsed.error.issues[0]?.message ?? "Unknown action.");
  }

  const { action, positionSec } = parsed.data;
  const duration = caller.room.movie_duration_sec;

  if (action === "seek" && duration && positionSec !== undefined) {
    if (positionSec < 0 || positionSec > duration) {
      return fail("bad_request", "That's outside the movie.");
    }
  }

  // Find the host's participant id: the request goes to them alone.
  const { data: host } = await createAdminClient()
    .from("participants")
    .select("id")
    .eq("room_id", caller.room.id)
    .eq("role", "host")
    .maybeSingle<{ id: string }>();

  if (!host) return fail("not_found", "The host has left this room.");

  try {
    await broadcast(
      caller.room.id,
      {
        v: PROTOCOL_VERSION,
        type: "control.request",
        action,
        ...(positionSec !== undefined ? { positionSec } : {}),
        fromParticipantId: caller.participant.id,
        fromName: caller.participant.display_name,
      },
      [host.id],
    );
  } catch {
    return fail("server_error", "Couldn't reach the host. Try again.");
  }

  await createAdminClient()
    .from("rooms")
    .update({ last_activity_at: new Date().toISOString() })
    .eq("id", caller.room.id);

  return ok({ sent: true });
}
