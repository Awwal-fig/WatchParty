/** Puts ffmpeg's WebAssembly core where the browser can fetch it.
 *
 *  It is ~31 MB, so it is copied out of node_modules at build time
 *  rather than committed: the repository stays small, and the files
 *  are served from our own origin rather than a CDN — one less
 *  third party in the path, and no cross-origin surprises when the
 *  worker fetches them.
 */
import { createRequire } from "node:module";
import { copyFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const to = join(process.cwd(), "public", "ffmpeg");
await mkdir(to, { recursive: true });

// The WebAssembly core.
const core = dirname(require.resolve("@ffmpeg/core"));

// The library itself, as its UMD build.
//
// The ESM build is imported for its types only. Bundling it does not
// work: it creates its worker with `new Worker(new URL(variable))`,
// which Turbopack tries to resolve at build time and cannot. The UMD
// build hands the same class over on `window.FFmpegWASM` and brings
// its own worker, so it is loaded at runtime from our own origin and
// the bundler never sees it.
// Resolved from the ESM entry point, because the package's "exports"
// map does not expose package.json or the UMD files by name.
const lib = join(dirname(require.resolve("@ffmpeg/ffmpeg")), "..", "umd");

const files = [
  [core, "ffmpeg-core.js"],
  [core, "ffmpeg-core.wasm"],
  [lib, "ffmpeg.js"],
  [lib, "814.ffmpeg.js"],
];

for (const [from, name] of files) {
  await copyFile(join(from, name), join(to, name));
  console.log(`ffmpeg: ${name} -> public/ffmpeg/`);
}
