import { describe, expect, it } from "vitest";
import {
  codecsFromHeader,
  containerFromBytes,
  diagnose as diagnoseWith,
  labelFor,
  type Efficient,
  type Support,
} from "@/lib/video-probe";

/** A browser that decodes the usual web codecs and nothing exotic —
 *  what a desktop Chrome without hardware HEVC looks like. */
const typical: Support = (codec) =>
  ["h264", "vp8", "vp9", "av1", "aac", "mp3", "opus", "vorbis", "flac"].includes(
    codec,
  );

/** A phone whose chip decodes HEVC, which most modern ones do. */
const withHevc: Support = (codec) => codec === "hevc" || typical(codec);

/** A machine with a hardware decoder for everything, which is what
 *  every test that is not about hardware decoding assumes. */
const allInHardware: Efficient = () => true;

/** A Mac without an AV1 decoder: it plays AV1 in software, which is
 *  fine to watch and fatal to host. */
const noAv1Hardware: Efficient = (codec) => codec !== "av1";

function diagnose(
  container: Parameters<typeof diagnoseWith>[0],
  codecs: Parameters<typeof diagnoseWith>[1],
  supports: Support = typical,
  efficient: Efficient = allInHardware,
) {
  return diagnoseWith(container, codecs, supports, efficient);
}

/** Builds a header with the given magic bytes, then some ASCII payload
 *  to stand in for the track descriptions the real files carry. */
function header(magic: number[], text = ""): Uint8Array {
  const encoder = new TextEncoder();
  const body = encoder.encode(text);
  const bytes = new Uint8Array(magic.length + body.length);
  bytes.set(magic, 0);
  bytes.set(body, magic.length);
  return bytes;
}

const EBML = [0x1a, 0x45, 0xdf, 0xa3];
const OGG = [0x4f, 0x67, 0x67, 0x53];

/** "....ftyp" — the four size bytes come first in a real file. */
function mp4Header(text = ""): Uint8Array {
  return header([0, 0, 0, 0x20, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d], text);
}

/** "RIFF" + size + "AVI " */
function aviHeader(): Uint8Array {
  return header([
    0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x41, 0x56, 0x49, 0x20,
  ]);
}

describe("containerFromBytes", () => {
  it("knows Matroska by its EBML marker", () => {
    expect(containerFromBytes(header(EBML))).toBe("matroska");
  });

  it("knows MP4 by its ftyp box", () => {
    expect(containerFromBytes(mp4Header())).toBe("mp4");
  });

  it("knows AVI by RIFF and the AVI form", () => {
    expect(containerFromBytes(aviHeader())).toBe("avi");
  });

  it("knows Ogg", () => {
    expect(containerFromBytes(header(OGG))).toBe("ogg");
  });

  it("does not guess at something it has never seen", () => {
    expect(containerFromBytes(header([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]))).toBe(
      "unknown",
    );
  });

  it("is not fooled by a RIFF file that is not AVI, such as a WAV", () => {
    const wav = header([
      0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x41, 0x56, 0x45,
    ]);
    expect(containerFromBytes(wav)).toBe("unknown");
  });

  it("reads the bytes, not the file name: an MKV called .mp4 is an MKV", () => {
    expect(containerFromBytes(header(EBML, "Avengers.mp4"))).toBe("matroska");
  });

  it("does not fall over on a file too short to identify", () => {
    expect(containerFromBytes(new Uint8Array([0x1a, 0x45]))).toBe("unknown");
  });
});

describe("codecsFromHeader", () => {
  it("finds H.264 and AAC in a Matroska header", () => {
    const head = header(EBML, "..V_MPEG4/ISO/AVC..A_AAC..");
    expect(codecsFromHeader("matroska", head)).toEqual({
      video: "h264",
      audio: "aac",
    });
  });

  it("finds HEVC and DTS in a Matroska header", () => {
    const head = header(EBML, "..V_MPEGH/ISO/HEVC..A_DTS..");
    expect(codecsFromHeader("matroska", head)).toEqual({
      video: "hevc",
      audio: "dts",
    });
  });

  it("finds AC3 in an MP4, which is the silent-film case", () => {
    expect(codecsFromHeader("mp4", mp4Header("..avc1....ac-3.."))).toEqual({
      video: "h264",
      audio: "ac3",
    });
  });

  it("reads MP4 and Matroska with their own tables, not each other's", () => {
    // Matroska codec names must not be picked up from an MP4 scan.
    expect(codecsFromHeader("mp4", mp4Header("..A_AC3.."))).toEqual({});
  });

  it("returns nothing for a container it cannot read", () => {
    expect(codecsFromHeader("avi", aviHeader())).toEqual({});
  });

  it("reports only what it finds, leaving the rest undefined", () => {
    expect(codecsFromHeader("mp4", mp4Header("..avc1.."))).toEqual({
      video: "h264",
    });
  });
});

describe("diagnose", () => {
  it("passes a plain MP4 with H.264 and AAC", () => {
    const result = diagnose("mp4", { video: "h264", audio: "aac" });
    expect(result.verdict).toBe("ok");
  });

  it("calls an MKV of H.264 and AAC repackageable", () => {
    const result = diagnose("matroska", { video: "h264", audio: "aac" });
    expect(result.verdict).toBe("container");
    expect(result.repackageable).toBe(true);
    expect(result.message).toContain("repackaging");
  });

  it("refuses HEVC where the device cannot decode it", () => {
    for (const container of ["mp4", "matroska"] as const) {
      const result = diagnose(container, { video: "hevc", audio: "aac" });
      expect(result.verdict).toBe("video-codec");
      expect(result.repackageable).toBe(false);
    }
  });

  it("accepts HEVC where the device can decode it", () => {
    // A phone with a hardware HEVC decoder plays this perfectly, and
    // the app used to turn it away with a confident explanation of a
    // limitation that was not there.
    const result = diagnose("mp4", { video: "hevc", audio: "aac" }, withHevc);
    expect(result.verdict).toBe("ok");
  });

  it("repackages an HEVC MKV where the device can decode HEVC", () => {
    // Only the wrapper is in the way, so copying the streams into an
    // MP4 is enough — no re-encoding.
    const result = diagnose(
      "matroska",
      { video: "hevc", audio: "aac" },
      withHevc,
    );
    expect(result.verdict).toBe("container");
    expect(result.repackageable).toBe(true);
  });

  it("catches the silent film: good picture, undecodable sound", () => {
    const result = diagnose("mp4", { video: "h264", audio: "ac3" });
    expect(result.verdict).toBe("audio-codec");
    expect(result.message).toContain("silence");
  });

  it("treats DTS the same as AC3", () => {
    expect(diagnose("mp4", { video: "h264", audio: "dts" }).verdict).toBe(
      "audio-codec",
    );
  });

  it("reports the video problem first when both are wrong", () => {
    const result = diagnose("matroska", { video: "hevc", audio: "ac3" });
    expect(result.verdict).toBe("video-codec");
  });

  it("still catches bad audio on a device that handles the picture", () => {
    const result = diagnose("mp4", { video: "hevc", audio: "ac3" }, withHevc);
    expect(result.verdict).toBe("audio-codec");
  });

  it("still refuses an unreadable container when it found no codecs", () => {
    const result = diagnose("avi", {});
    expect(result.verdict).toBe("container");
    expect(result.repackageable).toBe(false);
  });

  it("does not claim a file is fine just because it read no codecs", () => {
    // An MP4 whose moov sits at the end: nothing found, nothing wrong
    // that we know of, so it is allowed through to the real test.
    expect(diagnose("mp4", {}).verdict).toBe("ok");
  });

  it("names codecs in words people recognise", () => {
    expect(labelFor("ac3")).toBe("AC3 (Dolby Digital)");
    expect(labelFor("hevc")).toBe("HEVC (H.265)");
    expect(labelFor(undefined)).toBe("an unknown codec");
  });
});

describe("a film that plays but cannot be hosted", () => {
  it("refuses AV1 on a machine that decodes it in software", () => {
    const result = diagnose(
      "mp4",
      { video: "av1", audio: "aac" },
      typical,
      noAv1Hardware,
    );

    expect(result.verdict).toBe("software-video");
    expect(result.message).toContain("AV1");
  });

  it("never offers to repackage one, because the MP4 would crash too", () => {
    const result = diagnose(
      "matroska",
      { video: "av1", audio: "aac" },
      typical,
      noAv1Hardware,
    );

    expect(result.verdict).toBe("software-video");
    expect(result.repackageable).toBe(false);
  });

  it("still allows AV1 where the chip decodes it", () => {
    const result = diagnose(
      "mp4",
      { video: "av1", audio: "aac" },
      typical,
      allInHardware,
    );

    expect(result.verdict).toBe("ok");
  });

  it("leaves a codec it cannot decode at all on the harder verdict", () => {
    const result = diagnose(
      "mp4",
      { video: "hevc", audio: "aac" },
      typical,
      noAv1Hardware,
    );

    expect(result.verdict).toBe("video-codec");
  });
});
