import { permissionsOf, resolveCaller } from "@/lib/api/caller";
import { fail, ok } from "@/lib/api/respond";
import { participantPatchBody } from "@/lib/api/schemas";
import { PROTOCOL_VERSION } from "@/lib/livekit/messages";
import { broadcast, removeFromRoom } from "@/lib/livekit/server";
import { isHost } from "@/lib/permissions";
import { createAdminClient } from "@/lib/supabase/admin";

type Target = { id: string; role: "host" | "viewer" };

async function hostAndTarget(ref: string, pid: string) {
  const caller = await resolveCaller(ref);
  if (!caller) return { error: fail("unauthorised", "Join the room first.") };

  if (!caller.participant || !isHost(permissionsOf(caller.participant))) {
    return { error: fail("forbidden", "Only the host can do that.") };
  }

  const { data: target } = await createAdminClient()
    .from("participants")
    .select("id, role")
    .eq("room_id", caller.room.id)
    .eq("id", pid)
    .maybeSingle<Target>();

  if (!target) return { error: fail("not_found", "That person isn't in this room.") };
  if (target.role === "host") {
    return { error: fail("forbidden", "The host can't do that to themselves.") };
  }

  return { caller, target };
}

/** Broadcasts the room's current permission map — the silent update the
 *  spec asks for after a per-person change. */
async function announce(roomId: string, controlMode: string) {
  const { data: people } = await createAdminClient()
    .from("participants")
    .select("id, can_control, muted")
    .eq("room_id", roomId);

  const canControl: Record<string, boolean> = {};
  const muted: Record<string, boolean> = {};
  for (const person of people ?? []) {
    canControl[person.id] = person.can_control;
    muted[person.id] = person.muted;
  }

  await broadcast(roomId, {
    v: PROTOCOL_VERSION,
    type: "room.permissions_changed",
    controlMode: controlMode as "everyone" | "host_only" | "selected",
    canControl,
    muted,
  });
}

/** PATCH — mute someone, or turn their controls off (screens 5.4, 5.4b).
 *  No message is posted: the person only finds out when they try. */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ room: string; pid: string }> },
) {
  const { room: ref, pid } = await params;
  const found = await hostAndTarget(ref, pid);
  if ("error" in found) return found.error;

  const parsed = participantPatchBody.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) return fail("bad_request", "Nothing to change.");

  const patch: Record<string, boolean> = {};
  if (parsed.data.muted !== undefined) patch.muted = parsed.data.muted;
  if (parsed.data.canControl !== undefined) {
    patch.can_control = parsed.data.canControl;
  }

  const { error } = await createAdminClient()
    .from("participants")
    .update(patch)
    .eq("id", found.target.id);

  if (error) return fail("server_error", "Couldn't save that. Try again.");

  try {
    await announce(found.caller.room.id, found.caller.room.control_mode);
  } catch {
    // Saved either way.
  }

  return ok({ participantId: found.target.id, ...parsed.data });
}

/** DELETE — remove someone from the room (screen 5.4).
 *  They are told first, then disconnected, then barred from rejoining. */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ room: string; pid: string }> },
) {
  const { room: ref, pid } = await params;
  const found = await hostAndTarget(ref, pid);
  if ("error" in found) return found.error;

  const roomId = found.caller.room.id;

  // Tell them before cutting them off, so they see screen 6.3b rather
  // than a bare disconnect.
  try {
    await broadcast(roomId, { v: PROTOCOL_VERSION, type: "room.removed" }, [
      found.target.id,
    ]);
  } catch {
    // They may already be gone.
  }

  const { error } = await createAdminClient()
    .from("participants")
    .update({ removed: true, left_at: new Date().toISOString() })
    .eq("id", found.target.id);

  if (error) return fail("server_error", "Couldn't remove them. Try again.");

  try {
    await removeFromRoom(roomId, found.target.id);
  } catch {
    // The row is what stops them rejoining; the SFU will drop them.
  }

  return ok({ participantId: found.target.id, removed: true });
}
