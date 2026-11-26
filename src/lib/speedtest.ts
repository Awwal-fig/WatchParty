/** Sharing quality presets (build spec §7): the top simulcast layer and max
 *  bitrate the host publishes at. */
export type Quality = "data_saver" | "standard" | "hd";

export type ConnectionResult = {
  status: "great" | "ok" | "slow";
  /** Measured upload, in Mbps. */
  uploadMbps: number;
  suggested: Quality;
};

export const QUALITY_COPY: Record<
  Quality,
  { title: string; description: string; value: string }
> = {
  data_saver: {
    title: "Data saver",
    description: "Lightest on data",
    value: "480p",
  },
  standard: {
    title: "Standard",
    description: "Smooth on most connections",
    value: "720p",
  },
  hd: {
    title: "HD",
    description: "Best picture, more data",
    value: "1080p",
  },
};

export const STATUS_COPY: Record<
  ConnectionResult["status"],
  { title: string; dot: string; detail: (mbps: number) => string }
> = {
  great: {
    title: "Great connection",
    dot: "#12b76a",
    detail: (mbps) =>
      `Upload speed ${mbps.toFixed(1)} Mbps. Everyone will see the movie in HD.`,
  },
  ok: {
    title: "Good enough",
    dot: "#ffb547",
    detail: (mbps) =>
      `Upload speed ${mbps.toFixed(1)} Mbps. Standard quality will stay smooth.`,
  },
  slow: {
    title: "Your connection is slow",
    dot: "#ff4d5e",
    detail: () =>
      "People may see a blurry or frozen picture. Try Wi-Fi, or share in Data saver.",
  },
};

export function classify(uploadMbps: number): ConnectionResult {
  if (uploadMbps >= 5) {
    return { status: "great", uploadMbps, suggested: "hd" };
  }
  if (uploadMbps >= 2) {
    return { status: "ok", uploadMbps, suggested: "standard" };
  }
  return { status: "slow", uploadMbps, suggested: "data_saver" };
}

/** Posts ~1.5 MB to /api/speedtest and times it, as build spec §7.2
 *  describes. The server reports how long it spent reading the body so we
 *  can take that off the round trip before working out upload Mbps.
 *
 *  Falls back to the Standard preset's speed if the check cannot run —
 *  better to let the host carry on and pick a quality by hand. */
const PAYLOAD_BYTES = 1_500_000;
const FALLBACK_MBPS = 3;

export async function measureUpload(): Promise<number> {
  try {
    const payload = new Uint8Array(PAYLOAD_BYTES);
    crypto.getRandomValues(payload.subarray(0, 65_536));

    const started = performance.now();
    const response = await fetch("/api/speedtest", {
      method: "POST",
      body: payload,
      headers: { "content-type": "application/octet-stream" },
    });

    const elapsedMs = performance.now() - started;
    if (!response.ok) return FALLBACK_MBPS;

    const result = (await response.json()) as {
      ok: boolean;
      receivedBytes?: number;
      serverMs?: number;
    };

    if (!result.ok || !result.receivedBytes) return FALLBACK_MBPS;

    const uploadMs = Math.max(1, elapsedMs - (result.serverMs ?? 0));
    return (result.receivedBytes * 8) / (uploadMs / 1000) / 1_000_000;
  } catch {
    return FALLBACK_MBPS;
  }
}
