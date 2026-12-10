"use client";

import type { FFmpeg } from "@ffmpeg/ffmpeg";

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

/** Past this, the output will not fit in the WebAssembly heap. Chosen
 *  below the theoretical 2 GB because the heap holds more than just
 *  the file, and failing at 95% is worse than refusing at the start. */
export const MAX_REPACKAGE_BYTES = 1_400_000_000;

/** Above this it will work but take a noticeable while, which is worth
 *  warning about before someone commits to waiting. */
export const SLOW_REPACKAGE_BYTES = 600_000_000;

export class TooLargeToRepackageError extends Error {
  constructor(readonly sizeBytes: number) {
    super("This film is too large to repackage in the browser.");
    this.name = "TooLargeToRepackageError";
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

    const code = await ffmpeg.exec([
      "-i",
      `${mountPoint}/${file.name}`,
      // Copy every stream rather than re-encode it. This is the line
      // that makes the whole thing fast and lossless.
      "-c",
      "copy",
      // Subtitle tracks have no place in MP4 and stop the copy dead.
      "-sn",
      // Keep the first video and audio track only: a film with six
      // dubs would otherwise carry all of them.
      "-map",
      "0:v:0",
      "-map",
      "0:a:0?",
      output,
    ]);

    if (code !== 0) {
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
