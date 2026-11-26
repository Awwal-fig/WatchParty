import "server-only";

import type { ParticipantPermissions } from "@/lib/permissions";
import { createAdminClient } from "@/lib/supabase/admin";
import { currentUserId } from "@/lib/supabase/server";

/** A room as the API routes need it. */
export type RoomRow = {
  id: string;
  code: string;
  name: string;
  type: "private" | "public";
  host_user_id: string;
  status: "lobby" | "live" | "paused" | "ended";
  control_mode: "everyone" | "host_only" | "selected";
  locked: boolean;
  movie_title: string | null;
  movie_duration_sec: number | null;
  quality: "data_saver" | "standard" | "hd";
  livekit_room_name: string;
  host_left_at: string | null;
  ended_at: string | null;
};

export type ParticipantRow = {
  id: string;
  room_id: string;
  user_id: string;
  display_name: string;
  role: "host" | "viewer";
  can_control: boolean;
  muted: boolean;
  removed: boolean;
  ready: boolean;
  left_at: string | null;
};

/** The permission shape `can_control()` and friends expect. */
export function permissionsOf(row: ParticipantRow): ParticipantPermissions {
  return {
    role: row.role,
    canControl: row.can_control,
    muted: row.muted,
    removed: row.removed,
  };
}

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The spec addresses rooms by code on the join screens and by id
 *  everywhere after, and both live at /api/rooms/[room]. A six-digit
 *  segment is a code; a uuid is an id. */
export async function findRoom(ref: string): Promise<RoomRow | null> {
  const admin = createAdminClient();

  if (UUID.test(ref)) {
    const { data } = await admin
      .from("rooms")
      .select("*")
      .eq("id", ref)
      .maybeSingle<RoomRow>();
    return data ?? null;
  }

  const digits = ref.replace(/\D/g, "");
  if (digits.length !== 6) return null;

  const { data } = await admin
    .from("rooms")
    .select("*")
    .eq("code", digits)
    .neq("status", "ended")
    .maybeSingle<RoomRow>();

  return data ?? null;
}

/** Resolves who is asking and their participant row in this room.
 *
 *  Reads the session with the request-scoped client (so it is the
 *  caller's own cookie that identifies them), then looks the rows up with
 *  the service-role client. Returns null for anyone without a session or
 *  without a row in the room — the routes turn that into 401 or 404. */
export async function resolveCaller(roomRef: string): Promise<
  | { userId: string; room: RoomRow; participant: ParticipantRow }
  | { userId: string; room: RoomRow; participant: null }
  | null
> {
  const userId = await currentUserId();
  if (!userId) return null;

  const room = await findRoom(roomRef);
  if (!room) return null;

  const { data: participant } = await createAdminClient()
    .from("participants")
    .select("*")
    .eq("room_id", room.id)
    .eq("user_id", userId)
    .maybeSingle<ParticipantRow>();

  return { userId, room, participant: participant ?? null };
}

/** How many people are in the room right now: not removed, not gone. */
export async function countActivePeople(roomId: string): Promise<number> {
  const { count } = await createAdminClient()
    .from("participants")
    .select("id", { count: "exact", head: true })
    .eq("room_id", roomId)
    .eq("removed", false)
    .is("left_at", null);

  return count ?? 0;
}

/** Rooms and chat both count as activity; the sweep uses this to decide
 *  when a room has gone quiet for 24 hours. Throttled to once a minute
 *  by the caller where it would otherwise run on every message. */
export async function touchRoom(roomId: string) {
  await createAdminClient()
    .from("rooms")
    .update({ last_activity_at: new Date().toISOString() })
    .eq("id", roomId);
}
