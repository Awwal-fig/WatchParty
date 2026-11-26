import { allow, callerIp } from "@/lib/api/rateLimit";
import { fail, ok } from "@/lib/api/respond";
import { joinRoomBody, roomCode } from "@/lib/api/schemas";
import { refuseJoin } from "@/lib/permissions";
import { createAdminClient } from "@/lib/supabase/admin";
import { currentUserId } from "@/lib/supabase/server";

const REFUSALS = {
  ended: "This room doesn't exist anymore.",
  locked: "The host has locked this room.",
  full: "This room is full.",
  removed: "You can't rejoin this room.",
} as const;

/** POST /api/rooms/[code]/join — create or reuse a participant row.
 *  Screens 2.3 and 2.4 (build spec §6, §9.2). */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ room: string }> },
) {
  const userId = await currentUserId();
  if (!userId) {
    return fail("unauthorised", "Sign in before joining a room.");
  }

  if (!(await allow(callerIp(request), "join"))) {
    return fail("rate_limited", "Too many tries. Wait a minute and try again.");
  }

  const { room: raw } = await params;
  const parsedCode = roomCode.safeParse(raw);
  if (!parsedCode.success) {
    return fail("bad_request", "Room codes are six digits.");
  }

  const parsed = joinRoomBody.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return fail("bad_request", parsed.error.issues[0]?.message ?? "Add your name.");
  }

  const displayName = parsed.data.displayName;
  const admin = createAdminClient();

  const { data: room } = await admin
    .from("rooms")
    .select("id, status, locked")
    .eq("code", parsedCode.data)
    .neq("status", "ended")
    .maybeSingle();

  if (!room) {
    return fail("not_found", "That code doesn't match any room. Check it and try again.");
  }

  const { data: people } = await admin
    .from("participants")
    .select("id, user_id, display_name, removed, left_at")
    .eq("room_id", room.id);

  const rows = people ?? [];
  const existing = rows.find((person) => person.user_id === userId);
  const active = rows.filter(
    (person) => !person.removed && person.left_at === null,
  );

  const refusal = refuseJoin({
    status: room.status,
    locked: room.locked,
    activePeople: active.length,
    existing: existing ? { removed: existing.removed } : undefined,
  });

  if (refusal) {
    return fail(refusal, REFUSALS[refusal]);
  }

  // Names are unique per room, case-insensitively, among people who have
  // not been removed. The database enforces this too; checking here lets
  // us answer with the designed message instead of a constraint error.
  const wanted = displayName.toLowerCase();
  const clash = rows.some(
    (person) =>
      !person.removed &&
      person.user_id !== userId &&
      person.display_name.trim().toLowerCase() === wanted,
  );

  if (clash) {
    return fail(
      "name_taken",
      "Someone in this room already has that name. Try another.",
    );
  }

  if (existing) {
    const { data: updated, error } = await admin
      .from("participants")
      .update({ display_name: displayName, left_at: null })
      .eq("id", existing.id)
      .select("id, role")
      .single();

    if (error || !updated) {
      return fail("server_error", "Couldn't join the room. Try again.");
    }

    await admin
      .from("rooms")
      .update({ last_activity_at: new Date().toISOString() })
      .eq("id", room.id);

    return ok({ roomId: room.id, participantId: updated.id, role: updated.role });
  }

  const { data: created, error } = await admin
    .from("participants")
    .insert({
      room_id: room.id,
      user_id: userId,
      display_name: displayName,
      role: "viewer",
    })
    .select("id, role")
    .single();

  if (error || !created) {
    // The unique index is the real guard against two people taking the
    // same name at the same moment.
    if (error?.code === "23505") {
      return fail(
        "name_taken",
        "Someone in this room already has that name. Try another.",
      );
    }
    return fail("server_error", "Couldn't join the room. Try again.");
  }

  await admin
    .from("rooms")
    .update({ last_activity_at: new Date().toISOString() })
    .eq("id", room.id);

  return ok({ roomId: room.id, participantId: created.id, role: created.role });
}
