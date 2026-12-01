"use client";

import {
  type RemoteTrack,
  type RemoteTrackPublication,
  type Room,
  RoomEvent,
  Track,
  VideoQuality,
} from "livekit-client";
import { useCallback, useEffect, useRef, useState } from "react";

/** The viewer side of the stream — build spec §7.3.
 *
 *  Viewers have no copy of the film: they subscribe to the host's screen
 *  share and hear the published audio. Adaptive stream picks the
 *  simulcast layer from the player's size and the connection.
 *
 *  Two things this has to get right, both of which used to be wrong:
 *
 *  1. The <video> is mounted by the player, which only exists once the
 *     room reaches the playing stage. Tracks are usually subscribed
 *     *before* that — the moment the viewer connects to a live room. So
 *     the elements are held in state and the attaching effect re-runs
 *     when one appears, rather than attaching once and giving up.
 *
 *  2. The desktop and mobile layouts are both mounted, one hidden by CSS,
 *     so there are two elements, not one. The picture is attached to
 *     every registered element; the sound goes to a single <audio> this
 *     hook owns, so nobody hears the film twice. */

export type ViewerStream = {
  /** Put this on the <video playsinline> that shows the film. */
  attachVideo: (element: HTMLVideoElement | null) => (() => void) | undefined;
  /** True once the host's video track is attached. */
  receiving: boolean;
  /** Browsers block sound until a gesture; show "Tap to turn on sound". */
  needsSoundTap: boolean;
  unlockSound: () => Promise<void>;
  /** Locks this viewer to the lowest layer, whatever their screen size. */
  setDataSaver: (on: boolean) => void;
  /** Silences the film for this person only. Nobody had any way to do
   *  this: the sound plays from an element the hook owns, so muting the
   *  page's <video> would have done nothing. */
  muted: boolean;
  setMuted: (muted: boolean) => void;
};

/** How far behind live a viewer is allowed to sit, in milliseconds.
 *
 *  A receiver builds up a cushion of frames so that a late packet does
 *  not show as a stutter, and left alone that cushion grows to a couple
 *  of seconds — which is what put the host two seconds ahead of the
 *  room. Asking for a smaller one brings everyone closer together; the
 *  cost is that a bad connection shows as a brief freeze rather than
 *  being hidden. Both the picture and the sound get the same target, or
 *  they would drift apart from each other. */
const PLAYOUT_TARGET_MS = 90;

type TunableReceiver = RTCRtpReceiver & {
  playoutDelayHint?: number;
  jitterBufferTarget?: number;
};

function keepCloseToLive(track: RemoteTrack) {
  const receiver = track.receiver as TunableReceiver | undefined;
  if (!receiver) return;

  // Two names for the same idea: the standard one and Chrome's older
  // one. Setting whichever exists is harmless.
  try {
    receiver.jitterBufferTarget = PLAYOUT_TARGET_MS;
  } catch {
    // Not supported here; the default cushion applies.
  }

  try {
    receiver.playoutDelayHint = PLAYOUT_TARGET_MS / 1000;
  } catch {
    // As above.
  }
}

/** On screen right now. The desktop and mobile layouts are both
 *  mounted with CSS hiding one, so at any moment some of the registered
 *  elements measure nothing at all; attaching the film to those is what
 *  left a phone in landscape looking at a blank player. */
function onScreen(element: HTMLVideoElement) {
  if (element.offsetParent === null) return false;
  const box = element.getBoundingClientRect();
  return box.width > 0 && box.height > 0;
}

function isMovieTrack(publication: RemoteTrackPublication) {
  return (
    publication.source === Track.Source.ScreenShare ||
    publication.source === Track.Source.ScreenShareAudio
  );
}

export function useViewerStream(room: Room | null): ViewerStream {
  const [elements, setElements] = useState<HTMLVideoElement[]>([]);
  const [receiving, setReceiving] = useState(false);
  const [needsSoundTap, setNeedsSoundTap] = useState(false);
  const [muted, setMuted] = useState(false);
  // Turning the phone changes which element is the visible one, and
  // nothing else would tell us to look again.
  const [layoutTick, setLayoutTick] = useState(0);
  // Refs, not state: these are written to, and a value held in state is
  // not ours to modify.
  const speakerRef = useRef<HTMLVideoElement | null>(null);
  const mutedRef = useRef(false);

  /** A callback ref that returns its own cleanup (React 19), so an
   *  element leaving the page removes exactly itself — the old version
   *  took a bare null and wiped whichever element happened to be last. */
  const attachVideo = useCallback((element: HTMLVideoElement | null) => {
    if (!element) return undefined;

    setElements((current) =>
      current.includes(element) ? current : [...current, element],
    );

    return () => {
      setElements((current) => current.filter((item) => item !== element));
    };
  }, []);

  useEffect(() => {
    const look = () => setLayoutTick((tick) => tick + 1);
    window.addEventListener("resize", look);
    window.addEventListener("orientationchange", look);
    return () => {
      window.removeEventListener("resize", look);
      window.removeEventListener("orientationchange", look);
    };
  }, []);

  useEffect(() => {
    if (!room) return;

    // The film's sound plays from one element the hook owns, never from
    // the video elements, which may be two.
    // A <video>, not an <audio>, and laid out rather than hidden.
    //
    // Two WebKit habits meet here. Safari plays a MediaStream reliably
    // through a video element and unreliably through an audio one, and
    // iOS refuses to play media from an element with `display: none`.
    // So the sound comes out of a one-pixel transparent video that is
    // genuinely on the page. `playsinline` keeps iOS from trying to
    // open it full screen.
    const speaker = document.createElement("video");
    speaker.autoplay = true;
    speaker.setAttribute("playsinline", "");
    speaker.setAttribute("aria-hidden", "true");
    speaker.style.position = "fixed";
    speaker.style.left = "0";
    speaker.style.top = "0";
    speaker.style.width = "1px";
    speaker.style.height = "1px";
    speaker.style.opacity = "0";
    speaker.style.pointerEvents = "none";
    document.body.appendChild(speaker);
    speaker.muted = mutedRef.current;
    speakerRef.current = speaker;

    // Safari will not always start it on its own, even muted.
    void speaker.play().catch(() => {
      // Blocked until a gesture; the "tap to turn on sound" button
      // covers that, via room.startAudio().
    });

    const videoTracks = new Set<RemoteTrack>();
    const audioTracks = new Set<RemoteTrack>();

    const attach = (track: RemoteTrack) => {
      keepCloseToLive(track);

      if (track.kind === Track.Kind.Video) {
        // Whichever layout is actually showing. If none has been laid
        // out yet, fall back to all of them rather than none.
        const showing = elements.filter(onScreen);
        const targets = showing.length > 0 ? showing : elements;
        if (targets.length === 0) return;

        // The elements carry the picture only; they are marked muted
        // where they are written, so the film is never heard twice.
        for (const element of targets) track.attach(element);
        videoTracks.add(track);
        setReceiving(true);
        return;
      }

      track.attach(speaker);
      audioTracks.add(track);
    };

    const detach = (track: RemoteTrack) => {
      track.detach();
      videoTracks.delete(track);
      audioTracks.delete(track);
      if (track.kind === Track.Kind.Video) setReceiving(false);
    };

    const onSubscribed = (track: RemoteTrack, publication: RemoteTrackPublication) => {
      if (isMovieTrack(publication)) attach(track);
    };

    const onUnsubscribed = (track: RemoteTrack) => detach(track);
    const onAudioStatus = () => setNeedsSoundTap(!room.canPlaybackAudio);

    room
      .on(RoomEvent.TrackSubscribed, onSubscribed)
      .on(RoomEvent.TrackUnsubscribed, onUnsubscribed)
      .on(RoomEvent.AudioPlaybackStatusChanged, onAudioStatus);

    // Anything already subscribed before this ran — the usual case for
    // someone joining a room where the film is already playing.
    for (const person of room.remoteParticipants.values()) {
      for (const publication of person.trackPublications.values()) {
        if (publication.track && isMovieTrack(publication)) {
          attach(publication.track);
        }
      }
    }
    onAudioStatus();

    return () => {
      room
        .off(RoomEvent.TrackSubscribed, onSubscribed)
        .off(RoomEvent.TrackUnsubscribed, onUnsubscribed)
        .off(RoomEvent.AudioPlaybackStatusChanged, onAudioStatus);

      for (const track of videoTracks) {
        for (const element of elements) track.detach(element);
      }
      for (const track of audioTracks) track.detach(speaker);

      speaker.remove();
      speakerRef.current = null;
    };
  }, [room, elements, layoutTick]);

  // Kept in step with the element the sound actually comes out of.
  useEffect(() => {
    mutedRef.current = muted;
    const speaker = speakerRef.current;
    if (speaker) speaker.muted = muted;
  }, [muted]);

  const unlockSound = useCallback(async () => {
    if (!room) return;
    try {
      await room.startAudio();
      setNeedsSoundTap(false);
    } catch {
      // They can tap again.
    }
  }, [room]);

  const setDataSaver = useCallback(
    (on: boolean) => {
      if (!room) return;
      for (const person of room.remoteParticipants.values()) {
        for (const publication of person.trackPublications.values()) {
          if (publication.source !== Track.Source.ScreenShare) continue;
          if (on) publication.setVideoQuality(VideoQuality.LOW);
          else publication.setVideoQuality(VideoQuality.HIGH);
        }
      }
    },
    [room],
  );

  return {
    attachVideo,
    receiving,
    needsSoundTap,
    unlockSound,
    setDataSaver,
    muted,
    setMuted,
  };
}
