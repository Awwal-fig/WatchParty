import { fail, ok } from "@/lib/api/respond";
import { PROTOCOL_VERSION } from "@/lib/livekit/messages";
import {
  broadcast,
  participantIdFromIdentity,
  webhookReceiver,
} from "@/lib/livekit/server";
import { createAdminClient } from "@/lib/supabase/admin";

/** POST /api/livekit/webhook — build spec §6.
 *
 *  Unsigned calls are rejected: the receiver verifies the Authorization
 *  header against the API secret, so nobody can fake a "the host left"
 *  and close someone's room. */
const HOST_DEADLINE_MS = 5 * 60 * 1000;

function roomIdFrom(livekitRoom: string | undefined) {
  return livekitRoom?.startsWith("wp_") ? livekitRoom.slice(3) : null;
}

export async function POST(request: Request) {
  const body = await request.text();
  const authorization = request.headers.get("Authorization") ?? undefined;

  let event;
  try {
    event = await webhookReceiver().receive(body, authorization);
  } catch {
    return fail("unauthorised", "Unsigned webhook.");
  }

  const roomId = roomIdFrom(event.room?.name);
  const participantId = event.participant?.identity
    ? participantIdFromIdentity(event.participant.identity)
    : null;

  if (!roomId) return ok({ ignored: true });

  const admin = createAdminClient();

  if (event.event === "participant_joined" && participantId) {
    await admin
      .from("participants")
      .update({ left_at: null })
      .eq("id", participantId);

    const { data: person } = await admin
      .from("participants")
      .select("role")
      .eq("id", participantId)
      .maybeSingle<{ role: "host" | "viewer" }>();

    // The host came back inside the five minutes: cancel the deadline.
    if (person?.role === "host") {
      await admin
        .from("rooms")
        .update({ host_left_at: null })
        .eq("id", roomId);

      try {
        await broadcast(roomId, { v: PROTOCOL_VERSION, type: "room.host_back" });
      } catch {
        // Viewers also notice when the stream resumes.
      }
    }

    return ok({ handled: event.event });
  }

  if (event.event === "participant_left" && participantId) {
    const leftAt = new Date();

    await admin
      .from("participants")
      .update({ left_at: leftAt.toISOString() })
      .eq("id", participantId);

    const { data: person } = await admin
      .from("participants")
      .select("role")
      .eq("id", participantId)
      .maybeSingle<{ role: "host" | "viewer" }>();

    // Without the host there is no stream, so the room is on a clock
    // (screen 4.5). The cron sweep ends it if they don't come back.
    if (person?.role === "host") {
      await admin
        .from("rooms")
        .update({ host_left_at: leftAt.toISOString() })
        .eq("id", roomId);

      try {
        await broadcast(roomId, {
          v: PROTOCOL_VERSION,
          type: "room.host_left",
          deadline: leftAt.getTime() + HOST_DEADLINE_MS,
        });
      } catch {
        // Nothing more to do; the sweep still ends the room.
      }
    }

    return ok({ handled: event.event });
  }

  return ok({ ignored: true });
}
