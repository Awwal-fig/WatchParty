import { fail, ok } from "@/lib/api/respond";

/** POST /api/speedtest — screen 3.2's connection check (build spec §7.2).
 *
 *  The client posts about 1.5 MB and times the round trip; we report how
 *  much arrived and how long we spent reading it, so the client can work
 *  out upload Mbps without counting our own processing. */
const MAX_BYTES = 2 * 1024 * 1024;

export async function POST(request: Request) {
  const started = performance.now();

  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BYTES) {
    return fail("bad_request", "That's more than the speed test accepts.");
  }

  let receivedBytes = 0;
  const reader = request.body?.getReader();

  if (reader) {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      receivedBytes += value?.byteLength ?? 0;

      if (receivedBytes > MAX_BYTES) {
        await reader.cancel();
        return fail("bad_request", "That's more than the speed test accepts.");
      }
    }
  }

  return ok({
    receivedBytes,
    serverMs: Math.round(performance.now() - started),
  });
}
