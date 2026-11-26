import { permissionsOf, resolveCaller } from "@/lib/api/caller";
import { fail, ok } from "@/lib/api/respond";
import { lockBody } from "@/lib/api/schemas";
import { isHost } from "@/lib/permissions";
import { createAdminClient } from "@/lib/supabase/admin";

/** PATCH /api/rooms/[room]/lock — stop new people joining (screen 6.1).
 *  People already in the room stay. */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ room: string }> },
) {
  const { room: ref } = await params;
  const caller = await resolveCaller(ref);

  if (!caller) return fail("unauthorised", "Join the room first.");
  if (!caller.participant || !isHost(permissionsOf(caller.participant))) {
    return fail("forbidden", "Only the host can lock the room.");
  }

  const parsed = lockBody.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail("bad_request", "Say locked or unlocked.");

  const { error } = await createAdminClient()
    .from("rooms")
    .update({ locked: parsed.data.locked })
    .eq("id", caller.room.id);

  if (error) return fail("server_error", "Couldn't save that. Try again.");

  return ok({ locked: parsed.data.locked });
}
