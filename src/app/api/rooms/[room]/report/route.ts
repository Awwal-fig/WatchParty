import { resolveCaller } from "@/lib/api/caller";
import { fail, ok } from "@/lib/api/respond";
import { reportBody } from "@/lib/api/schemas";
import { createAdminClient } from "@/lib/supabase/admin";

/** POST /api/rooms/[room]/report — report someone (screen 5.5).
 *
 *  Keeps a copy of the reported person's last 20 messages, because the
 *  chat itself is deleted when the room ends (build spec §12). */
const KEPT_MESSAGES = 20;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ room: string }> },
) {
  const { room: ref } = await params;
  const caller = await resolveCaller(ref);

  if (!caller) return fail("unauthorised", "Join the room first.");
  if (!caller.participant) return fail("not_found", "You're not in this room.");

  const parsed = reportBody.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail("bad_request", "Pick a reason.");

  const { reportedId, reason, details } = parsed.data;
  if (reportedId === caller.participant.id) {
    return fail("bad_request", "You can't report yourself.");
  }

  const admin = createAdminClient();

  const { data: reported } = await admin
    .from("participants")
    .select("id")
    .eq("room_id", caller.room.id)
    .eq("id", reportedId)
    .maybeSingle<{ id: string }>();

  if (!reported) {
    return fail("not_found", "That person isn't in this room.");
  }

  const { data: recent } = await admin
    .from("messages")
    .select("body, type, created_at")
    .eq("room_id", caller.room.id)
    .eq("participant_id", reportedId)
    .order("created_at", { ascending: false })
    .limit(KEPT_MESSAGES);

  const { error } = await admin.from("reports").insert({
    room_id: caller.room.id,
    reporter_participant_id: caller.participant.id,
    reported_participant_id: reportedId,
    reason,
    details: details ?? null,
    last_messages: (recent ?? []).reverse(),
  });

  if (error) return fail("server_error", "Couldn't send the report. Try again.");

  return ok({ sent: true });
}
