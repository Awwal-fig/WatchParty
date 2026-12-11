import { describe, expect, it } from "vitest";
import {
  CORE_MEMORY_BYTES,
  MAX_REPACKAGE_BYTES,
  pickAudioTrack,
} from "@/lib/convert/repackage";

/** What every browser decodes, and nothing Dolby. */
const supports = (codec: string) =>
  ["aac", "mp3", "opus", "vorbis", "flac"].includes(codec);

describe("choosing which sound to carry over", () => {
  it("takes the first track when it is one the browser can decode", () => {
    const picked = pickAudioTrack(
      [
        { index: 1, codec: "aac", language: "hin" },
        { index: 2, codec: "eac3", language: "eng" },
      ],
      supports,
    );

    expect(picked?.index).toBe(1);
  });

  it("skips a Dolby track in front of a playable one", () => {
    // The ordering that produced a film nobody could hear.
    const picked = pickAudioTrack(
      [
        { index: 1, codec: "eac3", language: "eng" },
        { index: 2, codec: "aac", language: "hin" },
      ],
      supports,
    );

    expect(picked?.index).toBe(2);
    expect(picked?.codec).toBe("aac");
  });

  it("skips several unplayable tracks to reach a good one", () => {
    const picked = pickAudioTrack(
      [
        { index: 1, codec: "truehd" },
        { index: 2, codec: "dts" },
        { index: 3, codec: "ac3" },
        { index: 4, codec: "flac" },
      ],
      supports,
    );

    expect(picked?.index).toBe(4);
  });

  it("picks nothing when no track can be decoded", () => {
    // The file is refused earlier for this, so the copy falls back to
    // ffmpeg's own choice rather than being handed an index.
    const picked = pickAudioTrack(
      [
        { index: 1, codec: "ac3" },
        { index: 2, codec: "dts" },
      ],
      supports,
    );

    expect(picked).toBeUndefined();
  });

  it("picks nothing from a film with no sound at all", () => {
    expect(pickAudioTrack([], supports)).toBeUndefined();
  });
});

describe("the size limit", () => {
  it("leaves the core room to work in", () => {
    // Everything lives inside the core's ceiling at once: ffmpeg
    // itself, and the whole finished file. A limit set at the ceiling
    // would convert for minutes and then die of exhaustion.
    expect(MAX_REPACKAGE_BYTES).toBeLessThan(CORE_MEMORY_BYTES);
    expect(CORE_MEMORY_BYTES - MAX_REPACKAGE_BYTES).toBeGreaterThan(
      250 * 1024 * 1024,
    );
  });
});
