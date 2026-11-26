import { permissionsOf, resolveCaller } from "@/lib/api/caller";
import { fail, ok } from "@/lib/api/respond";
import { permissionsBody } from "@/lib/api/schemas";
import { PROTOCOL_VERSION } from "@/lib/livekit/messages";
import { broadcast } from "@/lib/livekit/server";
import { isHost } from "@/lib/permissions";
import { createAdminClient } from "@/lib/supabase/admin";

/** PATCH /api/rooms/[room]/permissions — "Who can control" (screen 6.1b).
 *  Silent to viewers: no chat message, only the state change. */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ room: string }> },
) {
  const { room: ref } = await params;
  const caller = await resolveCaller(ref);

  if (!caller) return fail("unauthorised", "Join the room first.");
  if (!caller.participant || !isHost(permissionsOf(caller.participant))) {
    return fail("forbidden", "Only the host can change this.");
  }

  const parsed = permissionsBody.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail("bad_request", "Unknown control mode.");

  const { controlMode, selected } = parsed.data;
  const admin = createAdminClient();

  const { error } = await admin
    .from("rooms")
    .update({ control_mode: controlMode })
    .eq("id", caller.room.id);

  if (error) return fail("server_error", "Couldn't save that. Try again.");

  // Under "selected", the chosen people keep control and everyone else
  // loses it. The host's own flag is never touched: can_control() lets
  // them through regardless.
  if (controlMode === "selected") {
    const allowed = selected ?? [];

    await admin
      .from("participants")
      .update({ can_control: false })
      .eq("room_id", caller.room.id)
      .neq("role", "host");

    if (allowed.length > 0) {
      await admin
        .from("participants")
        .update({ can_control: true })
        .eq("room_id", caller.room.id)
        .in("id", allowed);
    }
  }

  const { data: people } = await admin
    .from("participants")
    .select("id, can_control, muted")
    .eq("room_id", caller.room.id);

  const canControl: Record<string, boolean> = {};
  const muted: Record<string, boolean> = {};
  for (const person of people ?? []) {
    canControl[person.id] = person.can_control;
    muted[person.id] = person.muted;
  }

  try {
    await broadcast(caller.room.id, {
      v: PROTOCOL_VERSION,
      type: "room.permissions_changed",
      controlMode,
      canControl,
      muted,
    });
  } catch {
    // Saved; clients pick it up on their next token refresh.
  }

  return ok({ controlMode });
}
