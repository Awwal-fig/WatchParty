import { permissionsOf, resolveCaller } from "@/lib/api/caller";
import { allow } from "@/lib/api/rateLimit";
import { fail, ok } from "@/lib/api/respond";
import { messageBody } from "@/lib/api/schemas";
import { PROTOCOL_VERSION } from "@/lib/livekit/messages";
import { broadcast } from "@/lib/livekit/server";
import { canChat } from "@/lib/permissions";
import { createAdminClient } from "@/lib/supabase/admin";

/** Chat and reactions — build spec §6. */

const HISTORY_LIMIT = 100;

/** GET — the last 100 messages, oldest first, for late joiners. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ room: string }> },
) {
  const { room: ref } = await params;
  const caller = await resolveCaller(ref);

  if (!caller) return fail("unauthorised", "Join the room first.");
  if (!caller.participant || caller.participant.removed) {
    return fail("not_found", "You're not in this room.");
  }

  // `Number(null)` is 0, and 0 is finite — so with no ?limit at all this
  // worked out to Math.max(1, 0) = 1, and every room loaded exactly one
  // message. Chat looked empty for everyone who had just arrived.
  const raw = new URL(request.url).searchParams.get("limit");
  const asked = raw === null || raw === "" ? Number.NaN : Number(raw);
  const limit =
    Number.isFinite(asked) && asked > 0
      ? Math.min(Math.trunc(asked), HISTORY_LIMIT)
      : HISTORY_LIMIT;

  const { data } = await createAdminClient()
    .from("messages")
    .select("id, participant_id, type, body, created_at, participants(display_name)")
    .eq("room_id", caller.room.id)
    .order("created_at", { ascending: false })
    .limit(limit);

  const messages = (data ?? [])
    .map((row) => {
      // Supabase types the embedded relation as an array.
      const related = row.participants as unknown;
      const author = Array.isArray(related)
        ? (related[0] as { display_name: string } | undefined)
        : (related as { display_name: string } | null);

      return {
        id: row.id,
        participantId: row.participant_id,
        name: author?.display_name ?? null,
        type: row.type,
        body: row.body,
        createdAt: row.created_at,
      };
    })
    .reverse();

  return ok({ messages });
}

/** POST — send a chat message or a reaction. */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ room: string }> },
) {
  const { room: ref } = await params;
  const caller = await resolveCaller(ref);

  if (!caller) return fail("unauthorised", "Join the room first.");
  if (!caller.participant) return fail("not_found", "You're not in this room.");
  if (caller.room.status === "ended") {
    return fail("ended", "This room doesn't exist anymore.");
  }

  const permissions = permissionsOf(caller.participant);
  if (!canChat(permissions)) {
    return fail(
      permissions.removed ? "removed" : "muted",
      permissions.removed
        ? "You can't rejoin this room."
        : "The host has muted you in this chat.",
    );
  }

  if (!(await allow(caller.userId, "chat"))) {
    return fail("rate_limited", "One message a second, please.");
  }

  const parsed = messageBody.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return fail("bad_request", parsed.error.issues[0]?.message ?? "Nothing to send.");
  }

  // Chat is stored and rendered as text, never HTML. Strip control
  // characters so a crafted message can't break the panel (spec §12).
  const body = parsed.data.body.replace(/[\u0000-\u001f\u007f]/g, "");
  if (!body) return fail("bad_request", "Nothing to send.");

  const admin = createAdminClient();

  const { data: saved, error } = await admin
    .from("messages")
    .insert({
      room_id: caller.room.id,
      participant_id: caller.participant.id,
      type: parsed.data.type,
      body,
    })
    .select("id, created_at")
    .single();

  if (error || !saved) {
    return fail("server_error", "Couldn't send that. Try again.");
  }

  // Whether the message actually reached the room, not just the table.
  // This was swallowed: a broadcast that failed still returned success,
  // so a message could be saved and silently never delivered to anyone.
  let delivered = true;
  let deliveryError: string | undefined;

  try {
    if (parsed.data.type === "chat") {
      await broadcast(caller.room.id, {
        v: PROTOCOL_VERSION,
        type: "chat",
        id: saved.id,
        participantId: caller.participant.id,
        name: caller.participant.display_name,
        body,
        createdAt: saved.created_at,
      });
    } else {
      await broadcast(caller.room.id, {
        v: PROTOCOL_VERSION,
        type: "reaction",
        participantId: caller.participant.id,
        emoji: body as "😂" | "😭" | "😱" | "❤️" | "🔥",
      });
    }
  } catch (cause) {
    // The message is saved, so late joiners still see it — but say so
    // rather than reporting a delivery that did not happen.
    delivered = false;
    deliveryError = cause instanceof Error ? cause.message : String(cause);
    console.error("[watchparty] couldn't broadcast the message", cause);
  }

  return ok({
    delivered,
    deliveryError,
    message: {
      id: saved.id,
      participantId: caller.participant.id,
      name: caller.participant.display_name,
      type: parsed.data.type,
      body,
      createdAt: saved.created_at,
    },
  });
}
