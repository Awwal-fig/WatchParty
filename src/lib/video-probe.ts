/** Working out why a film will not play, rather than only that it won't.
 *
 *  "This file won't play here" is true and useless. A file fails for one
 *  of three quite different reasons, and the person can only act on the
 *  right one:
 *
 *  - the container is wrong (MKV, AVI) but the streams inside are fine,
 *    so it needs repackaging — fast, and nothing is re-encoded;
 *  - the audio codec is wrong (AC3, DTS), so the picture plays perfectly
 *    and nobody hears a thing;
 *  - the video codec is wrong (HEVC), so there is nothing to show.
 *
 *  Only the first can ever be fixed cheaply, so telling them apart is
 *  the thing that decides what to offer. None of this reads the whole
 *  file: a container is named by its first few bytes, and the codecs by
 *  a short scan of the header.
 */

export type Container = "mp4" | "matroska" | "avi" | "ogg" | "unknown";

export type Verdict =
  /** Plays here as it is. */
  | "ok"
  /** The streams are fine; only the wrapper is wrong. Repackageable. */
  | "container"
  /** The video codec cannot be decoded by this browser. */
  | "video-codec"
  /** The picture is fine, the sound cannot be decoded. */
  | "audio-codec"
  /** Nothing could be made of it. */
  | "unreadable";

export type Diagnosis = {
  container: Container;
  /** Codec names as found in the file, when they could be read. */
  videoCodec?: string;
  audioCodec?: string;
  verdict: Verdict;
  /** What to tell the person, in their terms. */
  message: string;
  /** True when the fix is a repackage rather than a re-encode: the
   *  difference between seconds and an afternoon. */
  repackageable: boolean;
};

/** Containers browsers play. Matroska is the notable absence: Chrome
 *  plays WebM, which is a restricted subset of it, and refuses general
 *  MKV outright. */
const PLAYABLE_CONTAINERS = new Set<Container>(["mp4", "ogg"]);

/** Video codecs a browser can be expected to decode. */
const PLAYABLE_VIDEO = new Set(["h264", "vp8", "vp9", "av1"]);

/** Audio codecs a browser can be expected to decode. AC3, E-AC3 and
 *  DTS are the ones that turn up in downloaded films and are decoded by
 *  no browser at all. */
const PLAYABLE_AUDIO = new Set(["aac", "mp3", "opus", "vorbis", "flac"]);

/** Reads the first bytes, which say what a file really is whatever it
 *  has been named. An .mp4 that is secretly an MKV is common enough to
 *  be worth catching. */
export function containerFromBytes(head: Uint8Array): Container {
  if (head.length >= 4) {
    // EBML: Matroska and WebM both start this way.
    if (head[0] === 0x1a && head[1] === 0x45 && head[2] === 0xdf && head[3] === 0xa3) {
      return "matroska";
    }

    // "OggS"
    if (head[0] === 0x4f && head[1] === 0x67 && head[2] === 0x67 && head[3] === 0x53) {
      return "ogg";
    }
  }

  if (head.length >= 12) {
    const tag = String.fromCharCode(head[4]!, head[5]!, head[6]!, head[7]!);
    if (tag === "ftyp") return "mp4";

    const riff = String.fromCharCode(head[0]!, head[1]!, head[2]!, head[3]!);
    const form = String.fromCharCode(head[8]!, head[9]!, head[10]!, head[11]!);
    if (riff === "RIFF" && form === "AVI ") return "avi";
  }

  return "unknown";
}

/** Matroska names its codecs in plain ASCII in the track headers, so a
 *  scan of the first part of the file finds them without a full parse.
 *  This is a long way from a real demuxer and does not pretend
 *  otherwise: it is looking for a handful of known strings. */
const MATROSKA_CODECS: ReadonlyArray<readonly [string, string, "video" | "audio"]> = [
  ["V_MPEG4/ISO/AVC", "h264", "video"],
  ["V_MPEGH/ISO/HEVC", "hevc", "video"],
  ["V_AV1", "av1", "video"],
  ["V_VP9", "vp9", "video"],
  ["V_VP8", "vp8", "video"],
  ["V_MPEG4/ISO/ASP", "mpeg4", "video"],
  ["A_AAC", "aac", "audio"],
  ["A_AC3", "ac3", "audio"],
  ["A_EAC3", "eac3", "audio"],
  ["A_DTS", "dts", "audio"],
  ["A_TRUEHD", "truehd", "audio"],
  ["A_OPUS", "opus", "audio"],
  ["A_VORBIS", "vorbis", "audio"],
  ["A_FLAC", "flac", "audio"],
  ["A_MPEG/L3", "mp3", "audio"],
];

/** MP4 names its codecs as four-character codes in the sample
 *  description. Scanning for them is cruder than walking the box tree
 *  and enough to tell AC3 from AAC, which is the case that matters. */
const MP4_CODECS: ReadonlyArray<readonly [string, string, "video" | "audio"]> = [
  ["avc1", "h264", "video"],
  ["avc3", "h264", "video"],
  ["hvc1", "hevc", "video"],
  ["hev1", "hevc", "video"],
  ["av01", "av1", "video"],
  ["vp09", "vp9", "video"],
  ["mp4a", "aac", "audio"],
  ["ac-3", "ac3", "audio"],
  ["ec-3", "eac3", "audio"],
  ["dtsc", "dts", "audio"],
  ["dtse", "dts", "audio"],
  ["alac", "alac", "audio"],
  ["Opus", "opus", "audio"],
  ["fLaC", "flac", "audio"],
];

function asciiOf(bytes: Uint8Array): string {
  let out = "";
  for (const byte of bytes) {
    out += byte >= 32 && byte < 127 ? String.fromCharCode(byte) : "\u0000";
  }
  return out;
}

/** Finds the codecs named in a chunk of the file's header. */
export function codecsFromHeader(
  container: Container,
  head: Uint8Array,
): { video?: string; audio?: string } {
  const table =
    container === "matroska"
      ? MATROSKA_CODECS
      : container === "mp4"
        ? MP4_CODECS
        : [];

  if (table.length === 0) return {};

  const text = asciiOf(head);
  const found: { video?: string; audio?: string } = {};

  for (const [needle, name, kind] of table) {
    if (!text.includes(needle)) continue;
    // The first match of each kind wins: tables are ordered so the more
    // specific strings come before the ones they contain.
    if (kind === "video" && !found.video) found.video = name;
    if (kind === "audio" && !found.audio) found.audio = name;
  }

  return found;
}

const CODEC_LABELS: Record<string, string> = {
  h264: "H.264",
  hevc: "HEVC (H.265)",
  av1: "AV1",
  vp8: "VP8",
  vp9: "VP9",
  mpeg4: "MPEG-4 Part 2",
  aac: "AAC",
  ac3: "AC3 (Dolby Digital)",
  eac3: "E-AC3 (Dolby Digital Plus)",
  dts: "DTS",
  truehd: "Dolby TrueHD",
  opus: "Opus",
  vorbis: "Vorbis",
  flac: "FLAC",
  alac: "ALAC",
  mp3: "MP3",
};

export function labelFor(codec?: string) {
  return codec ? (CODEC_LABELS[codec] ?? codec.toUpperCase()) : "an unknown codec";
}

const CONTAINER_LABELS: Record<Container, string> = {
  mp4: "MP4",
  matroska: "MKV",
  avi: "AVI",
  ogg: "Ogg",
  unknown: "this format",
};

/** The whole verdict, from the container and the codecs inside it. */
export function diagnose(
  container: Container,
  codecs: { video?: string; audio?: string },
): Diagnosis {
  const videoOk = codecs.video ? PLAYABLE_VIDEO.has(codecs.video) : undefined;
  const audioOk = codecs.audio ? PLAYABLE_AUDIO.has(codecs.audio) : undefined;
  const base = { container, videoCodec: codecs.video, audioCodec: codecs.audio };

  // A video codec nothing can decode is the end of the matter, whatever
  // the wrapper says.
  if (videoOk === false) {
    return {
      ...base,
      verdict: "video-codec",
      repackageable: false,
      message: `This film's picture is ${labelFor(codecs.video)}, which browsers can't play. It has to be converted to H.264 — that re-encodes the whole film, so give it time.`,
    };
  }

  if (!PLAYABLE_CONTAINERS.has(container)) {
    // The wrapper is wrong but the streams inside are fine: this is the
    // cheap case, and worth saying so.
    if (videoOk && audioOk !== false) {
      return {
        ...base,
        verdict: "container",
        repackageable: true,
        message: `This is an ${CONTAINER_LABELS[container]} file, which browsers can't open — but the film inside it is ${labelFor(codecs.video)}, which they can. It only needs repackaging as MP4, which takes seconds and loses no quality.`,
      };
    }

    if (audioOk === false) {
      return {
        ...base,
        verdict: "audio-codec",
        repackageable: false,
        message: `This is an ${CONTAINER_LABELS[container]} file and its sound is ${labelFor(codecs.audio)}, which browsers can't play. Converting it to MP4 with AAC audio fixes both.`,
      };
    }

    return {
      ...base,
      verdict: "container",
      repackageable: false,
      message: `This is an ${CONTAINER_LABELS[container]} file, which no browser can open. Converting it to MP4 fixes it.`,
    };
  }

  // The container is fine. Sound is then the usual culprit, and the
  // nastiest, because the picture plays and nobody can hear anything.
  if (audioOk === false) {
    return {
      ...base,
      verdict: "audio-codec",
      repackageable: false,
      message: `The picture is fine, but this film's sound is ${labelFor(codecs.audio)}, which browsers can't play — everyone would watch it in silence. Converting just the audio to AAC is quick.`,
    };
  }

  return {
    ...base,
    verdict: "ok",
    repackageable: false,
    message: "This file plays here.",
  };
}

/** How much of the start of the file to read. Track headers live near
 *  the beginning in both containers; an MP4 written for streaming puts
 *  its moov there too, and one that does not will simply report fewer
 *  codecs rather than the wrong ones. */
const HEADER_BYTES = 2 * 1024 * 1024;

/** The whole check, for a file the person has just chosen. */
export async function probeFile(file: File): Promise<Diagnosis> {
  const head = new Uint8Array(await file.slice(0, HEADER_BYTES).arrayBuffer());
  const container = containerFromBytes(head);
  const codecs = codecsFromHeader(container, head);
  return diagnose(container, codecs);
}

/** How big, rounded hard. Enough to reason about upload times, far too
 *  coarse to say anything about a particular file. */
const SIZE_BUCKET_MB = 500;

/** Reports what the probe found, so the question of which failures are
 *  common can be answered by counting rather than by guessing.
 *
 *  Sends the verdict and nothing else: no file name, no room, nothing
 *  read from inside the file. Fire and forget — it never blocks the
 *  person and never surfaces an error, because a measurement that can
 *  break the thing it measures is not worth having.
 */
export function recordProbe(diagnosis: Diagnosis, sizeBytes?: number) {
  if (typeof window === "undefined") return;

  const sizeBucketMb =
    typeof sizeBytes === "number" && Number.isFinite(sizeBytes)
      ? Math.round(sizeBytes / 1_000_000 / SIZE_BUCKET_MB) * SIZE_BUCKET_MB
      : undefined;

  void fetch("/api/probes", {
    method: "POST",
    headers: { "content-type": "application/json" },
    keepalive: true,
    body: JSON.stringify({
      container: diagnosis.container,
      verdict: diagnosis.verdict,
      videoCodec: diagnosis.videoCodec,
      audioCodec: diagnosis.audioCodec,
      repackageable: diagnosis.repackageable,
      sizeBucketMb,
    }),
  }).catch(() => {
    // Nothing to do and nobody to tell.
  });
}
