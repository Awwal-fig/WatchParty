import { createRoomBody } from "@/lib/api/schemas";
import { fail, ok } from "@/lib/api/respond";
import { allow } from "@/lib/api/rateLimit";
import { createAdminClient } from "@/lib/supabase/admin";
import { currentUserId } from "@/lib/supabase/server";

/** POST /api/rooms — create a private room (build spec §6).
 *  Creates the room in the lobby plus the host's participant row. */
export async function POST(request: Request) {
  const userId = await currentUserId();
  if (!userId) {
    return fail("unauthorised", "Sign in before creating a room.");
  }

  if (!(await allow(userId, "createRoom"))) {
    return fail("rate_limited", "You've made a lot of rooms. Try again later.");
  }

  const parsed = createRoomBody.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return fail("bad_request", parsed.error.issues[0]?.message ?? "Check the form.");
  }

  const { name, displayName } = parsed.data;
  const admin = createAdminClient();

  // The database hands out the code: it retries on collision and refuses
  // to reuse a code from a room that ended under 24 hours ago.
  const { data: code, error: codeError } = await admin.rpc("generate_room_code");
  if (codeError || typeof code !== "string") {
    return fail("server_error", "Couldn't make a room code. Try again.");
  }

  const id = crypto.randomUUID();

  const { data: room, error: roomError } = await admin
    .from("rooms")
    .insert({
      id,
      code,
      name,
      type: "private",
      host_user_id: userId,
      status: "lobby",
      livekit_room_name: `wp_${id}`,
    })
    .select("id, code, name")
    .single();

  if (roomError || !room) {
    return fail("server_error", "Couldn't create the room. Try again.");
  }

  const { data: participant, error: participantError } = await admin
    .from("participants")
    .insert({
      room_id: room.id,
      user_id: userId,
      display_name: displayName,
      role: "host",
    })
    .select("id")
    .single();

  if (participantError || !participant) {
    // Don't leave a room nobody can host.
    await admin.from("rooms").delete().eq("id", room.id);
    return fail("server_error", "Couldn't create the room. Try again.");
  }

  return ok({ room, participantId: participant.id });
}
