import { fail, ok } from "@/lib/api/respond";
import { resolveCaller } from "@/lib/api/caller";
import { mintToken } from "@/lib/livekit/server";

/** POST /api/rooms/[id]/token — a join token for this person.
 *  Host tokens may publish; viewer tokens may only subscribe. */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ room: string }> },
) {
  const { room: ref } = await params;
  const caller = await resolveCaller(ref);

  if (!caller) return fail("unauthorised", "Join the room first.");
  if (!caller.participant) return fail("not_found", "You're not in this room.");
  if (caller.participant.removed) {
    return fail("removed", "You can't rejoin this room.");
  }
  if (caller.room.status === "ended") {
    return fail("ended", "This room doesn't exist anymore.");
  }

  try {
    const { token, url } = await mintToken({
      roomId: caller.room.id,
      participantId: caller.participant.id,
      displayName: caller.participant.display_name,
      isHost: caller.participant.role === "host",
      ready: caller.participant.ready,
    });

    return ok({ token, url });
  } catch {
    return fail("server_error", "Couldn't connect you to the room. Try again.");
  }
}
