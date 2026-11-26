/** Details of the host's chosen file (build spec §5: movie_title,
 *  movie_duration_sec, movie_size_bytes). The file itself never leaves the
 *  laptop — only the live stream is shared. */
export type ChosenMovie = {
  title: string;
  durationSec: number;
  sizeBytes: number;
  format: string;
  /** A frame grabbed from the file, used as the card thumbnail. */
  thumbnail?: string;
  url: string;
};

export function formatDuration(seconds: number) {
  if (!Number.isFinite(seconds) || seconds <= 0) return "—";
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.round((seconds % 3600) / 60);
  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
}

export function formatSize(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "—";
  const gb = bytes / 1_000_000_000;
  if (gb >= 1) return `${gb.toFixed(1)} GB`;
  return `${Math.round(bytes / 1_000_000)} MB`;
}

export function fileFormat(file: File) {
  const fromName = file.name.split(".").pop();
  if (fromName && fromName.length <= 5) return fromName.toUpperCase();
  return (file.type.split("/").pop() ?? "video").toUpperCase();
}

/** Containers no browser will play, whatever is inside them.
 *
 *  MKV is the one that matters: it is what most downloaded films come
 *  in, and Chrome has never supported Matroska. Handed one, Chrome does
 *  not always report an error — it can announce dimensions and then die
 *  trying to decode, taking the tab with it. So the container is
 *  checked by name before the file is opened at all. */
const UNPLAYABLE = new Set([
  "mkv",
  "avi",
  "wmv",
  "flv",
  "mpg",
  "mpeg",
  "vob",
  "ts",
  "m2ts",
  "mts",
  "divx",
  "xvid",
  "rmvb",
  "rm",
  "asf",
  "3gp",
]);

/** Containers a browser can be expected to play. */
const PLAYABLE = new Set(["mp4", "m4v", "mov", "webm"]);

function extensionOf(file: File) {
  return file.name.split(".").pop()?.toLowerCase() ?? "";
}

/** A quick verdict before anything heavy happens. */
export function browserCanPlay(file: File): boolean {
  const extension = extensionOf(file);
  if (UNPLAYABLE.has(extension)) return false;
  if (PLAYABLE.has(extension)) return true;

  // An unfamiliar extension: ask the browser about the type, if the
  // operating system gave us one. "" means it cannot play it.
  if (file.type) return document.createElement("video").canPlayType(file.type) !== "";
  return false;
}

/** How long to wait for a file to describe itself before giving up. A
 *  file Chrome cannot demux may simply never answer. */
const INSPECT_TIMEOUT_MS = 20_000;

/** Loads the file in a detached <video> to check it plays here, then grabs a
 *  frame for the card. Rejects when there is no playable video track —
 *  screen 3.3. */
export function inspectMovie(file: File): Promise<ChosenMovie> {
  return new Promise((resolve, reject) => {
    if (!browserCanPlay(file)) {
      reject(new Error("container"));
      return;
    }

    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.preload = "metadata";
    video.muted = true;
    video.src = url;

    let settled = false;

    const fail = (reason: string) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      video.removeAttribute("src");
      video.load();
      URL.revokeObjectURL(url);
      reject(new Error(reason));
    };

    const done = (movie: ChosenMovie) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(movie);
    };

    // A file the browser cannot make sense of can sit there silently,
    // firing neither loadedmetadata nor error, leaving the picker
    // spinning for ever.
    const timer = window.setTimeout(() => fail("timeout"), INSPECT_TIMEOUT_MS);

    video.onerror = () => fail("decode");

    video.onloadedmetadata = () => {
      if (!video.videoWidth || !video.videoHeight) {
        fail("no-video-track");
        return;
      }

      const base: ChosenMovie = {
        title: file.name,
        durationSec: video.duration,
        sizeBytes: file.size,
        format: fileFormat(file),
        url,
      };

      // Grab a frame a little way in, so we don't land on a black opening.
      const seekTo = Math.min(5, Math.max(0, video.duration / 4));
      video.onseeked = () => {
        try {
          const canvas = document.createElement("canvas");
          canvas.width = 224;
          canvas.height = Math.round((224 * video.videoHeight) / video.videoWidth);
          canvas
            .getContext("2d")
            ?.drawImage(video, 0, 0, canvas.width, canvas.height);
          done({ ...base, thumbnail: canvas.toDataURL("image/jpeg", 0.7) });
        } catch {
          // A protected file taints the canvas; the card simply has no frame.
          done(base);
        }
      };
      video.currentTime = seekTo;
    };
  });
}

/** Player clock, as the designs show it: 0:52:10 / 1:58:00. */
export function formatClock(seconds: number) {
  const whole = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  const secs = whole % 60;
  return `${hours}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}
