import { permissionsOf, resolveCaller } from "@/lib/api/caller";
import { fail, ok } from "@/lib/api/respond";
import { isHost } from "@/lib/permissions";
import { createAdminClient } from "@/lib/supabase/admin";

/** POST /api/rooms/[room]/new-code — issue a fresh code (screen 6.1).
 *  The old code stops working; people already in the room stay. */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ room: string }> },
) {
  const { room: ref } = await params;
  const caller = await resolveCaller(ref);

  if (!caller) return fail("unauthorised", "Join the room first.");
  if (!caller.participant || !isHost(permissionsOf(caller.participant))) {
    return fail("forbidden", "Only the host can change the code.");
  }
  if (caller.room.status === "ended") {
    return fail("ended", "This room doesn't exist anymore.");
  }

  const admin = createAdminClient();

  const { data: code, error: codeError } = await admin.rpc("generate_room_code");
  if (codeError || typeof code !== "string") {
    return fail("server_error", "Couldn't make a new code. Try again.");
  }

  const { error } = await admin
    .from("rooms")
    .update({ code })
    .eq("id", caller.room.id);

  if (error) return fail("server_error", "Couldn't save the new code. Try again.");

  return ok({ code });
}
