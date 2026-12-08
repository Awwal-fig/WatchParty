"use client";

import {
  AudioPresets,
  type LocalTrackPublication,
  type Room,
  Track,
  VideoPreset,
} from "livekit-client";
import type { Quality } from "@/lib/speedtest";
import { markShareStep } from "./breadcrumbs";

/** The host captures and publishes — build spec §7.1.
 *
 *  The movie never leaves the laptop as a file. The browser plays it in a
 *  hidden <video>, captures that element's output, and publishes the
 *  frames and sound to LiveKit. */

/** The ladder from §7.1.6, at 16:9 — the shipped VideoPresets have no
 *  widescreen 480p, and a 4:3 layer would letterbox the film. */
const LAYER_360 = new VideoPreset(640, 360, 500_000, 30);
const LAYER_480 = new VideoPreset(854, 480, 700_000, 30);
const LAYER_540 = new VideoPreset(960, 540, 1_200_000, 30);
const LAYER_720 = new VideoPreset(1280, 720, 2_000_000, 30);
const LAYER_1080 = new VideoPreset(1920, 1080, 3_500_000, 30);

/** Quality presets cap the top simulcast layer and the bitrate.
 *
 *  These are deliberately modest. Encoding a feature film live is the
 *  heaviest thing this app asks of a laptop, and asking for too much
 *  does not degrade — it kills the browser tab outright ("Aw, Snap!").
 *  One extra simulcast layer is one more full encoder running on the
 *  same machine that is also decoding the film, so each quality gets
 *  two layers at most: one the host chose, one for whoever is on a
 *  weak connection. */
const PRESETS: Record<Quality, { maxBitrate: number; layers: VideoPreset[] }> = {
  data_saver: { maxBitrate: 700_000, layers: [LAYER_480] },
  standard: { maxBitrate: 2_000_000, layers: [LAYER_360, LAYER_720] },
  hd: { maxBitrate: 3_500_000, layers: [LAYER_540, LAYER_1080] },
};

/** The top resolution we will ever encode, matching the quality the
 *  host chose. A 4K file re-encoded live at its own size is a good way
 *  to lose the tab. */
const MAX_HEIGHT: Record<Quality, number> = {
  data_saver: 480,
  standard: 720,
  hd: 1080,
};

type CaptureableVideo = HTMLVideoElement & {
  captureStream?: (frameRate?: number) => MediaStream;
  mozCaptureStream?: (frameRate?: number) => MediaStream;
};

/** Can this browser capture a <video> at all? Chrome and Edge can;
 *  Firefox uses the moz- prefix; Safari cannot (screen 3.3). */
export function canCapture(video?: HTMLVideoElement) {
  const element = (video ?? document.createElement("video")) as CaptureableVideo;
  return (
    typeof element.captureStream === "function" ||
    typeof element.mozCaptureStream === "function"
  );
}

export class CaptureUnsupportedError extends Error {}
export class NoVideoTrackError extends Error {}

/** Takes the live output of the playing element. Audio tracks only
 *  appear once playback has started, so call this after the first play
 *  (§7.1.3). */
export function captureFrom(video: HTMLVideoElement): MediaStream {
  const element = video as CaptureableVideo;
  const capture = element.captureStream ?? element.mozCaptureStream;

  if (!capture) {
    throw new CaptureUnsupportedError(
      "This browser can't share movies. Use the latest Chrome or Edge to host.",
    );
  }

  // Capped at 30fps. A 60fps file captured at its own rate doubles the
  // encoder's work for something nobody watching a film will notice.
  return capture.call(element, 30);
}

/** Brings the captured frames down to the size the host asked for,
 *  before the encoder ever sees them. Scaling here is cheap; encoding a
 *  4K film live is not, and that is what takes the tab down. */
async function limitSize(track: MediaStreamTrack, quality: Quality) {
  const height = track.getSettings().height;
  const cap = MAX_HEIGHT[quality];

  if (!height || height <= cap) return;

  try {
    await track.applyConstraints({ height: { ideal: cap } });
  } catch (cause) {
    // Not every browser will scale a captured track; the encoder's own
    // bitrate cap still applies.
    console.warn("[watchparty] couldn't scale the capture", cause);
  }
}

export type PublishedMovie = {
  stream: MediaStream;
  video: LocalTrackPublication;
  audio?: LocalTrackPublication;
  /** True when the film is going out with no sound at all, because the
   *  browser could not decode this file's audio. AC3 and DTS are the
   *  usual culprits: both are common in downloaded films and neither
   *  can be decoded by any browser. The picture plays perfectly, which
   *  is what makes it so confusing when nobody can hear anything. */
  silent: boolean;
};

/** Publishes the captured film to the room.
 *
 *  Video goes out as a screen share with simulcast so each viewer gets a
 *  layer their connection can carry; `contentHint = "motion"` and
 *  maintain-framerate tell the encoder this is a film, not a slide deck,
 *  so it sheds resolution rather than frames.
 *
 *  Audio is published as music, not speech: stereo, ~128 kbps, with the
 *  call-centre processing turned off so a soundtrack isn't treated as
 *  background noise (§7.1.5). */
export async function publishMovie(
  room: Room,
  video: HTMLVideoElement,
  quality: Quality,
): Promise<PublishedMovie> {
  const stream = captureFrom(video);
  markShareStep("captured");

  const videoTrack = stream.getVideoTracks()[0];

  if (!videoTrack) {
    throw new NoVideoTrackError("This file won't play here.");
  }

  videoTrack.contentHint = "motion";
  await limitSize(videoTrack, quality);
  markShareStep("sized");

  const preset = PRESETS[quality];
  const top = preset.layers[preset.layers.length - 1]!;

  // H.264, one encoder, nothing else.
  //
  // The codec is chosen for the people watching, not for the host.
  // Every Apple device decodes H.264 in hardware; VP8 on an iPhone is
  // decoded in software, which means heat, battery and dropped frames
  // on exactly the device most people will be watching on. It is also
  // the one codec every browser that can run this app understands.
  // Encoding it is cheaper too — a Mac does it in VideoToolbox rather
  // than on the CPU — which lightens the load that was killing the
  // host's tab in the first place.
  //
  // This began as VP9 with a VP8 backup codec and a three-rung
  // simulcast ladder at 1080p. A backup codec encodes the whole film a
  // second time in parallel, and every simulcast rung is another live
  // encoder, so pressing start asked a laptop to run up to six video
  // encoders while also decoding the film. Chrome does not slow down
  // under that — the renderer is killed and the host gets "Aw, Snap!".
  //
  // Simulcast is a genuine loss: everyone now receives the same rung,
  // so a viewer on a weak connection cannot be dropped to a smaller
  // one. That is a trade worth making, because the alternative on the
  // table was a host whose browser died every time they pressed start.
  // It can be reintroduced one rung at a time once we know a real
  // laptop survives the single-encoder path.
  const videoPublication = await room.localParticipant.publishTrack(videoTrack, {
    source: Track.Source.ScreenShare,
    videoCodec: "h264",
    simulcast: false,
    videoEncoding: {
      maxBitrate: preset.maxBitrate,
      maxFramerate: Math.min(30, top.encoding.maxFramerate ?? 30),
    },
    degradationPreference: "maintain-framerate",
  });

  markShareStep("video-published");

  const audioTrack = stream.getAudioTracks()[0];
  let audioPublication: LocalTrackPublication | undefined;

  if (audioTrack) {
    // Music, not a voice call. These constraints are a no-op on some
    // browsers, so failing to apply them must not stop the stream.
    try {
      await audioTrack.applyConstraints({
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      });
    } catch {
      // Carry on with whatever the browser gives us.
    }

    // A film with picture and no sound is a bad evening. A film that
    // never starts because the sound could not be published the way we
    // asked is a worse one, so this never takes the whole thing down.
    try {
      audioPublication = await room.localParticipant.publishTrack(audioTrack, {
        source: Track.Source.ScreenShareAudio,
        audioPreset: AudioPresets.musicHighQualityStereo,
        dtx: false,
        red: true,
        forceStereo: true,
      });
    } catch (cause) {
      console.warn("[watchparty] music audio refused, falling back", cause);

      try {
        audioPublication = await room.localParticipant.publishTrack(audioTrack, {
          source: Track.Source.ScreenShareAudio,
        });
      } catch (plainCause) {
        console.error("[watchparty] could not publish the sound", plainCause);
      }
    }
  }

  markShareStep("audio-published");

  return {
    stream,
    video: videoPublication,
    audio: audioPublication,
    silent: !audioPublication,
  };
}

/** Stops sharing: unpublishes both tracks and releases the capture. */
export async function unpublishMovie(room: Room, published: PublishedMovie) {
  for (const track of published.stream.getTracks()) {
    try {
      await room.localParticipant.unpublishTrack(track);
    } catch {
      // Already gone.
    }
    track.stop();
  }
}
