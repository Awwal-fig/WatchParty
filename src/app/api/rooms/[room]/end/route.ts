import { permissionsOf, resolveCaller } from "@/lib/api/caller";
import { fail, ok } from "@/lib/api/respond";
import { PROTOCOL_VERSION } from "@/lib/livekit/messages";
import { broadcast, deleteLivekitRoom } from "@/lib/livekit/server";
import { isHost } from "@/lib/permissions";
import { createAdminClient } from "@/lib/supabase/admin";

/** POST /api/rooms/[room]/end — the host ends the room (screen 6.2).
 *  Everyone is told, the chat is deleted, and the SFU room is closed. */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ room: string }> },
) {
  const { room: ref } = await params;
  const caller = await resolveCaller(ref);

  if (!caller) return fail("unauthorised", "Join the room first.");
  if (!caller.participant || !isHost(permissionsOf(caller.participant))) {
    return fail("forbidden", "Only the host can end the room.");
  }

  const roomId = caller.room.id;

  // Tell everyone before the room disappears from under them.
  try {
    await broadcast(roomId, {
      v: PROTOCOL_VERSION,
      type: "room.ended",
      reason: "host_ended",
    });
  } catch {
    // Carry on: ending matters more than the notice.
  }

  // end_room() sets the status and deletes the chat in one place, so the
  // cron sweep and this route cannot drift apart.
  const { error } = await createAdminClient().rpc("end_room", {
    target: roomId,
  });

  if (error) return fail("server_error", "Couldn't end the room. Try again.");

  try {
    await deleteLivekitRoom(roomId);
  } catch {
    // The SFU reaps empty rooms on its own.
  }

  return ok({ ended: true });
}
