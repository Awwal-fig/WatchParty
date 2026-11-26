import { resolveCaller } from "@/lib/api/caller";
import { fail, ok } from "@/lib/api/respond";
import { setReadyAttribute } from "@/lib/livekit/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { z } from "zod";

const body = z.object({ ready: z.boolean() });

/** POST /api/rooms/[room]/ready — "I'm ready" in the lobby (screen 3.4b).
 *
 *  Saved on the participant row, and mirrored onto the person's LiveKit
 *  attributes so every other browser sees the tick appear without
 *  another round trip. Viewers cannot set their own attributes — their
 *  token has no publish rights — so it has to come from here. */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ room: string }> },
) {
  const { room: ref } = await params;
  const caller = await resolveCaller(ref);

  if (!caller) return fail("unauthorised", "Join the room first.");
  if (!caller.participant || caller.participant.removed) {
    return fail("not_found", "You're not in this room.");
  }
  if (caller.room.status === "ended") {
    return fail("ended", "This room doesn't exist anymore.");
  }

  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail("bad_request", "Say ready or not ready.");

  const { error } = await createAdminClient()
    .from("participants")
    .update({ ready: parsed.data.ready })
    .eq("id", caller.participant.id);

  if (error) return fail("server_error", "Couldn't save that. Try again.");

  try {
    await setReadyAttribute(
      caller.room.id,
      caller.participant.id,
      parsed.data.ready,
    );
  } catch {
    // Saved either way; the lobby refreshes when they reconnect.
  }

  return ok({ ready: parsed.data.ready });
}
