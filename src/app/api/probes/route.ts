import { z } from "zod";
import { allow, callerIp } from "@/lib/api/rateLimit";
import { ok } from "@/lib/api/respond";
import { createAdminClient } from "@/lib/supabase/admin";

/** POST /api/probes — records what kind of film someone just tried.
 *
 *  This exists to answer one question with data instead of opinion:
 *  what proportion of real films only need repackaging, and what
 *  proportion need a conversion server? The first is free and can be
 *  done in the browser; the second costs money and changes what the
 *  product promises. Guessing at that split is how you build the
 *  expensive one first.
 *
 *  It stores the probe's verdict and nothing else. No file name, no
 *  room, no participant, nothing from inside the file. */

const body = z.object({
  container: z.enum(["mp4", "matroska", "avi", "ogg", "unknown"]),
  verdict: z.enum(["ok", "container", "video-codec", "audio-codec", "unreadable"]),
  videoCodec: z.string().max(20).optional(),
  audioCodec: z.string().max(20).optional(),
  repackageable: z.boolean(),
  /** Already rounded by the client; rounded again here so a crafted
   *  request cannot smuggle an exact size through. */
  sizeBucketMb: z.number().int().min(0).max(1_000_000).optional(),
});

const BUCKET_MB = 500;

export async function POST(request: Request) {
  // Counted per IP, like the other unauthenticated route. A silent
  // refusal: this is measurement, and the person gets nothing from it
  // either way, so there is no error worth showing them.
  if (!(await allow(callerIp(request), "codeLookup"))) {
    return ok({ recorded: false });
  }

  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return ok({ recorded: false });

  const { sizeBucketMb, ...rest } = parsed.data;

  try {
    const { error } = await createAdminClient()
      .from("file_probes")
      .insert({
        container: rest.container,
        verdict: rest.verdict,
        video_codec: rest.videoCodec ?? null,
        audio_codec: rest.audioCodec ?? null,
        repackageable: rest.repackageable,
        size_bucket_mb:
          sizeBucketMb === undefined
            ? null
            : Math.round(sizeBucketMb / BUCKET_MB) * BUCKET_MB,
      });

    // The client reports failures rather than throwing, so without this
    // the route would cheerfully say it had recorded something it had
    // not — which is exactly the sort of lie that makes a measurement
    // worse than having none.
    if (error) {
      console.error("[watchparty] couldn't record the probe", error.message);
      return ok({ recorded: false });
    }
  } catch (cause) {
    // Measurement must never be the reason someone cannot pick a film.
    console.error("[watchparty] couldn't record the probe", cause);
    return ok({ recorded: false });
  }

  return ok({ recorded: true });
}
