"use client";

import type { FFmpeg } from "@ffmpeg/ffmpeg";
import { browserSupport } from "@/lib/video-probe";

/** The library is loaded at runtime rather than bundled.
 *
 *  Its ESM build creates its worker with `new Worker(new URL(variable))`,
 *  which Turbopack tries to resolve at build time and cannot, so the
 *  build fails outright. The UMD build hands over the same class on a
 *  global and brings its own worker. Both it and the 31 MB core are
 *  served from our own origin, so nothing here reaches a CDN and the
 *  film stays as private as the rest of the app promises.
 *
 *  The import above is types only and disappears at compile time. */
type FFmpegGlobal = { FFmpeg: new () => FFmpeg };

const LIB_URL = "/ffmpeg/ffmpeg.js";

let script: Promise<FFmpegGlobal> | undefined;

function library(): Promise<FFmpegGlobal> {
  script ??= new Promise<FFmpegGlobal>((resolve, reject) => {
    const existing = (window as unknown as { FFmpegWASM?: FFmpegGlobal })
      .FFmpegWASM;
    if (existing) {
      resolve(existing);
      return;
    }

    const tag = document.createElement("script");
    tag.src = LIB_URL;
    tag.onload = () => {
      const loaded = (window as unknown as { FFmpegWASM?: FFmpegGlobal })
        .FFmpegWASM;
      if (loaded) resolve(loaded);
      else reject(new Error("ffmpeg loaded but exported nothing"));
    };
    tag.onerror = () => reject(new Error("couldn't load the repackager"));
    document.head.appendChild(tag);
  });

  return script.catch((cause) => {
    script = undefined;
    throw cause;
  });
}

/** Rewriting a film's container in the browser, without re-encoding it.
 *
 *  An MKV holding H.264 and AAC contains the same compressed streams an
 *  MP4 would. Copying them into a new wrapper is not a conversion in
 *  any meaningful sense: no frame is decoded, nothing is re-compressed,
 *  and the result is bit-for-bit the same film. It is bounded by how
 *  fast the disk can read, not by the processor.
 *
 *  It runs on ffmpeg compiled to WebAssembly, which brings one hard
 *  limit worth being honest about: it is a 32-bit build, so everything
 *  it holds must fit inside roughly 2 GB of address space. The input is
 *  streamed off the disk and costs almost nothing, but the finished
 *  file has to come back through that memory in one piece. Past a
 *  certain size this cannot work, and the right answer is to say so
 *  before starting rather than to fail an hour in.
 */

/** Where the build step put the core. Served from our own origin. */
const CORE_URL = "/ffmpeg/ffmpeg-core.js";
const WASM_URL = "/ffmpeg/ffmpeg-core.wasm";

/** The ceiling compiled into the core, read out of the binary rather
 *  than assumed: its memory section declares a maximum of 32768 pages,
 *  which is 2048 MB. Asking to grow past it does not slow down, it
 *  fails, and the conversion dies wherever it had got to. */
export const CORE_MEMORY_BYTES = 2048 * 1024 * 1024;

/** Past this we refuse rather than try.
 *
 *  Everything has to fit inside the ceiling above at once: ffmpeg's own
 *  code and working buffers, and the whole finished MP4, which is
 *  built in memory before it can be read out. The input does not
 *  count — it is mounted straight off the disk and streamed — so this
 *  is really a limit on the output, with the input standing in for it,
 *  because the output's size is not known until it exists.
 *
 *  Output runs a little under input, since the extra audio tracks and
 *  the subtitles are dropped: a 404 MB film measured here came out at
 *  324 MB. But a film with one audio track and no subtitles comes out
 *  the same size it went in, so the headroom left here is for ffmpeg,
 *  not for optimism. */
export const MAX_REPACKAGE_BYTES = 1_700_000_000;

/** Above this, a conversion that fails has almost certainly run out of
 *  memory rather than hit anything else, and is worth saying so about.
 *  Pattern-matching the error text would be the alternative, and a
 *  WebAssembly build reports exhaustion in several different ways
 *  depending on which allocation lost. */
const LIKELY_MEMORY_BYTES = 1_000_000_000;

/** Above this it will work but take a noticeable while, which is worth
 *  warning about before someone commits to waiting. */
export const SLOW_REPACKAGE_BYTES = 600_000_000;

export class TooLargeToRepackageError extends Error {
  constructor(readonly sizeBytes: number) {
    super("This film is too large to repackage in the browser.");
    this.name = "TooLargeToRepackageError";
  }
}

/** It began, ran, and ran out of room.
 *
 *  Worth its own error because it arrives after a long wait, and the
 *  person needs to hear that the size was the problem rather than the
 *  film — otherwise the obvious next move is to try it again. */
export class OutOfRoomError extends Error {
  constructor(readonly sizeBytes: number) {
    super("The browser ran out of memory repackaging this film.");
    this.name = "OutOfRoomError";
  }
}

export type RepackageProgress = {
  /** 0 to 1, as far as ffmpeg knows. */
  ratio: number;
};

/** Where the finished film is parked. A folder of our own inside the
 *  origin's private filesystem, so clearing it cannot touch anything
 *  the person put there themselves. */
const SCRATCH_DIR = "converted";

async function scratch() {
  const root = await navigator.storage.getDirectory();
  return root.getDirectoryHandle(SCRATCH_DIR, { create: true });
}

/** Throws away anything a previous conversion left behind.
 *
 *  The private filesystem outlives the tab, so without this every film
 *  anyone ever converted would sit on their disk forever. */
export async function clearConverted() {
  try {
    const root = await navigator.storage.getDirectory();
    await root.removeEntry(SCRATCH_DIR, { recursive: true });
  } catch {
    // Nothing there, or no private filesystem. Either way, nothing to do.
  }
}

/** Puts the finished bytes on disk and hands back a File that reads
 *  from there.
 *
 *  This is the difference between a converted film and a chosen one,
 *  and it is the whole reason the tab was dying. A File that came from
 *  a file picker is a window onto something on the disk: holding it
 *  costs nothing. A File built from bytes in memory — which is what a
 *  conversion produces — is those bytes, still in memory, for as long
 *  as anything can reach it. So at the moment the host pressed Start,
 *  the browser was asked to find room to decode and encode a film it
 *  was simultaneously holding a second, complete copy of. On a feature
 *  film that is well over a gigabyte of pure overhead, and Chrome does
 *  not degrade under it: it kills the tab.
 *
 *  Writing it out and reading it back makes a converted film cost
 *  exactly what a chosen one costs. */
async function parkOnDisk(
  bytes: Uint8Array,
  name: string,
): Promise<File | undefined> {
  if (typeof navigator.storage?.getDirectory !== "function") return undefined;

  try {
    const dir = await scratch();
    const handle = await dir.getFileHandle(name, { create: true });
    const writer = await handle.createWritable();

    // Written in pieces so the write itself does not need a second
    // copy of the whole film anywhere.
    const CHUNK = 8 * 1024 * 1024;
    for (let at = 0; at < bytes.length; at += CHUNK) {
      const slice = bytes.subarray(at, Math.min(at + CHUNK, bytes.length));
      await writer.write(slice as unknown as ArrayBufferView<ArrayBuffer>);
    }
    await writer.close();

    // Read straight back: this File is a window onto the file just
    // written, not a copy of it. It carries the name it was stored
    // under, which is why the film's own name is used above.
    return await handle.getFile();
  } catch (cause) {
    console.warn("[watchparty] couldn't park the converted film on disk", cause);
    return undefined;
  }
}

let loading: Promise<FFmpeg> | undefined;

/** Loaded fresh for each conversion, and thrown away afterwards.
 *
 *  Keeping the instance alive looked like an easy saving — the core is
 *  31 MB and refetching it seemed wasteful. It is not a saving: the
 *  whole converted film sits in that worker's WebAssembly heap, and
 *  `deleteFile` does not give the memory back, because an Emscripten
 *  heap never shrinks. So the film was still held, in full, at the
 *  moment the host pressed Start and the browser needed room to decode
 *  and encode it — and the tab died.
 *
 *  Terminating the worker is the only thing that really releases it.
 *  The 31 MB comes from the browser's cache on the next run. */
async function core(): Promise<FFmpeg> {
  loading ??= (async () => {
    const { FFmpeg } = await library();
    const ffmpeg = new FFmpeg();
    await ffmpeg.load({ coreURL: CORE_URL, wasmURL: WASM_URL });
    return ffmpeg;
  })();

  try {
    return await loading;
  } catch (cause) {
    // A failed load must not poison every later attempt.
    loading = undefined;
    throw cause;
  }
}

/** An audio track, as ffmpeg itself describes it. */
type AudioTrack = { index: number; codec: string; language?: string };

/** ffmpeg prints one of these per stream when it opens a file:
 *
 *      Stream #0:1(hin): Audio: aac (LC), 48000 Hz, stereo, fltp (default)
 *      Stream #0:2(eng): Audio: eac3, 48000 Hz, 5.1(side), fltp, 192 kb/s
 *
 *  The number is the absolute stream index, which is what makes it
 *  worth parsing: mapping `0:2` needs no counting and cannot drift the
 *  way `0:a:1` does when a file's streams are ordered unusually. */
const AUDIO_LINE = /Stream #0:(\d+)(?:\(([^)]*)\))?: Audio: ([a-zA-Z0-9_]+)/;

/** What ffmpeg calls a codec, in the names the probe uses. They agree
 *  almost everywhere; this is here for the places they might not. */
const FFMPEG_NAMES: Record<string, string> = {
  aac: "aac",
  mp3: "mp3",
  ac3: "ac3",
  eac3: "eac3",
  dts: "dts",
  truehd: "truehd",
  opus: "opus",
  vorbis: "vorbis",
  flac: "flac",
  alac: "alac",
};

/** Asks ffmpeg what audio the file holds.
 *
 *  Given no output file ffmpeg prints what it found and exits with an
 *  error. That error is the point: it reads the header, says what is
 *  inside and stops, which costs almost nothing on a mounted file. */
async function audioTracks(ffmpeg: FFmpeg, input: string): Promise<AudioTrack[]> {
  const lines: string[] = [];
  const listen = ({ message }: { message: string }) => lines.push(message);

  ffmpeg.on("log", listen);
  try {
    await ffmpeg.exec(["-i", input]);
  } catch {
    // Exiting non-zero here is expected, and so is a core that refuses
    // the call outright: either way we fall back to ffmpeg's own pick.
  } finally {
    ffmpeg.off("log", listen);
  }

  const found: AudioTrack[] = [];
  for (const line of lines) {
    const match = AUDIO_LINE.exec(line);
    if (!match) continue;
    found.push({
      index: Number(match[1]),
      language: match[2],
      codec: match[3]!.toLowerCase(),
    });
  }
  return found;
}

/** Which audio track to carry over.
 *
 *  It used to be whichever came first, which is wrong on a great many
 *  downloaded films. A release with an English Dolby track and a
 *  second track in another language is ordinary, and so is the reverse
 *  ordering — and no browser decodes AC3, E-AC3, DTS or TrueHD. Taking
 *  the first track blindly therefore produced, perhaps one time in
 *  several, a film that repackaged without complaint, played perfectly
 *  and was silent for everybody in the room. Silence is the worst way
 *  for this to fail: nothing errors, so the host is left guessing.
 *
 *  So the first track this device can actually decode wins. Codec
 *  before language, because a track nobody can hear is no track at
 *  all. */
export function pickAudioTrack(
  tracks: AudioTrack[],
  supports: (codec: string) => boolean = browserSupport(),
): AudioTrack | undefined {
  return tracks.find((track) => supports(FFMPEG_NAMES[track.codec] ?? track.codec));
}

/** True when this browser can run the repackager at all. */
export function canRepackage(): boolean {
  return typeof WebAssembly === "object" && typeof Worker === "function";
}

/** Rewrites `file` as an MP4, copying the streams untouched.
 *
 *  Returns a new File the rest of the app can treat exactly like one
 *  the person chose themselves. */
export async function repackageToMp4(
  file: File,
  onProgress?: (progress: RepackageProgress) => void,
  signal?: AbortSignal,
): Promise<File> {
  if (file.size > MAX_REPACKAGE_BYTES) {
    throw new TooLargeToRepackageError(file.size);
  }

  const ffmpeg = await core();

  const report = ({ progress }: { progress: number }) => {
    onProgress?.({ ratio: Math.min(1, Math.max(0, progress)) });
  };
  ffmpeg.on("progress", report);

  // A directory the file is mounted into rather than copied into.
  // WORKERFS reads straight from the File on disk, so a two-hour film
  // costs nothing to make available — which is the whole reason this
  // is possible in a browser tab at all.
  const mountPoint = "/mnt";
  const output = "repackaged.mp4";
  let mounted = false;
  let finished = false;

  // The name the film keeps afterwards. Slashes would be read as
  // folders by the private filesystem, so they go.
  const name =
    file.name.replace(/\.[^.]+$/, "").replace(/[/\\]/g, "-") + ".mp4";

  // Last conversion's film, if the tab never got around to it.
  await clearConverted();

  try {
    signal?.throwIfAborted();

    await ffmpeg.createDir(mountPoint).catch(() => {
      // Already there from a previous run.
    });
    await ffmpeg.mount(
      // The enum is a plain string at runtime; the type lives in a
      // subpath export that does not resolve under this tsconfig.
      "WORKERFS" as never,
      { files: [file] },
      mountPoint,
    );
    mounted = true;

    signal?.throwIfAborted();

    const input = `${mountPoint}/${file.name}`;

    // Which sound to carry over. Asked before the copy begins, because
    // the answer decides what the copy is told to map.
    const chosen = pickAudioTrack(await audioTracks(ffmpeg, input));

    signal?.throwIfAborted();

    let code: number;
    try {
      code = await ffmpeg.exec([
        "-i",
        input,
        // Copy every stream rather than re-encode it. This is the line
        // that makes the whole thing fast and lossless.
        "-c",
        "copy",
        // Subtitle tracks have no place in MP4 and stop the copy dead.
        "-sn",
        // Keep one video and one audio track: a film with six dubs would
        // otherwise carry all of them.
        "-map",
        "0:v:0",
        // The track picked above, by absolute index. Where ffmpeg told us
        // nothing — an older core, a file it could not open twice — this
        // falls back to its own first choice, which is what this did
        // before and is right more often than not.
        ...(chosen ? ["-map", `0:${chosen.index}`] : ["-map", "0:a:0?"]),
        output,
      ]);
    } catch (cause) {
      // Exhaustion can abort the whole module rather than return, in
      // which case there is no exit code to look at.
      if (file.size > LIKELY_MEMORY_BYTES) throw new OutOfRoomError(file.size);
      throw cause;
    }

    if (code !== 0) {
      if (file.size > LIKELY_MEMORY_BYTES) throw new OutOfRoomError(file.size);
      throw new Error(`ffmpeg exited with ${code}`);
    }

    signal?.throwIfAborted();

    const data = await ffmpeg.readFile(output);
    const bytes = typeof data === "string" ? new TextEncoder().encode(data) : data;

    // Let the worker go before anything else happens.
    //
    // Reading the film out left two complete copies alive at once: the
    // worker's WebAssembly heap still holds one, and `deleteFile` does
    // not give it back, because an Emscripten heap never shrinks.
    // Dedicated workers run inside the page's own process, so those
    // two copies are two copies in the same place — and the second one
    // buys nothing, because the bytes are already in hand.
    finished = true;
    ffmpeg.off("progress", report);
    if (mounted) await ffmpeg.unmount(mountPoint).catch(() => {});
    retire(ffmpeg);

    const parked = await parkOnDisk(bytes, name);
    if (parked) return parked;

    // No private filesystem. Keeping it in memory is what the tab may
    // not survive on a long film, but refusing outright would be worse
    // on a short one, and this is the only browser left that would.
    return new File([bytes as BlobPart], name, { type: "video/mp4" });
  } finally {
    if (!finished) {
      ffmpeg.off("progress", report);
      if (mounted) await ffmpeg.unmount(mountPoint).catch(() => {});
      retire(ffmpeg);
    }
  }
}

/** Hands the whole worker back, heap and all. Nothing smaller frees
 *  the film, and it has to be gone before the host starts sharing. */
function retire(ffmpeg: FFmpeg) {
  loading = undefined;
  try {
    ffmpeg.terminate();
  } catch {
    // Already gone.
  }
}
