/** The realtime contract — build spec §7.4.
 *
 *  Every data message is JSON of the shape { v: 1, type, ...payload }, sent
 *  on the reliable channel unless marked lossy. Both ends validate with
 *  these schemas and drop anything that does not parse. */

import { z } from "zod";

export const PROTOCOL_VERSION = 1;

/** The only reactions the server accepts (spec §7.4). */
export const REACTIONS = ["😂", "😭", "😱", "❤️", "🔥"] as const;

const base = z.object({ v: z.literal(PROTOCOL_VERSION) });

/** Host → everyone, lossy. Every 2s and on every change. */
export const playbackState = base.extend({
  type: z.literal("playback.state"),
  status: z.enum(["playing", "paused", "buffering", "ended"]),
  positionSec: z.number().min(0),
  durationSec: z.number().min(0),
  at: z.number().int(),
});

/** Server → host only. The host applies it, then publishes a new state. */
export const controlRequest = base.extend({
  type: z.literal("control.request"),
  action: z.enum(["play", "pause", "seek"]),
  positionSec: z.number().min(0).optional(),
  fromParticipantId: z.uuid(),
  fromName: z.string().min(1).max(20),
});

/** Host → everyone. Drives the "Tolu paused" toast. */
export const controlApplied = base.extend({
  type: z.literal("control.applied"),
  action: z.enum(["play", "pause", "seek"]),
  byName: z.string().min(1).max(20),
  positionSec: z.number().min(0).optional(),
});

/** Server → everyone. */
export const chatMessage = base.extend({
  type: z.literal("chat"),
  id: z.uuid(),
  participantId: z.uuid(),
  name: z.string().min(1).max(20),
  body: z.string().min(1).max(300),
  createdAt: z.string(),
});

/** Server → everyone, lossy. */
export const reactionMessage = base.extend({
  type: z.literal("reaction"),
  participantId: z.uuid(),
  emoji: z.enum(REACTIONS),
});

/** Server → everyone. "Kemi joined", "Tolu left". */
export const systemMessage = base.extend({
  type: z.literal("system"),
  key: z.string().min(1).max(40),
  params: z.record(z.string(), z.string()).default({}),
});

export const roomCountdown = base.extend({
  type: z.literal("room.countdown"),
  startsAt: z.number().int(),
});

export const roomPermissionsChanged = base.extend({
  type: z.literal("room.permissions_changed"),
  controlMode: z.enum(["everyone", "host_only", "selected"]),
  canControl: z.record(z.uuid(), z.boolean()),
  muted: z.record(z.uuid(), z.boolean()),
});

export const roomHostLeft = base.extend({
  type: z.literal("room.host_left"),
  deadline: z.number().int(),
});

export const roomHostBack = base.extend({ type: z.literal("room.host_back") });

export const roomRemoved = base.extend({ type: z.literal("room.removed") });

export const roomEnded = base.extend({
  type: z.literal("room.ended"),
  reason: z.enum(["host_ended", "host_gone", "inactive"]),
});

export const dataMessage = z.discriminatedUnion("type", [
  playbackState,
  controlRequest,
  controlApplied,
  chatMessage,
  reactionMessage,
  systemMessage,
  roomCountdown,
  roomPermissionsChanged,
  roomHostLeft,
  roomHostBack,
  roomRemoved,
  roomEnded,
]);

export type DataMessage = z.infer<typeof dataMessage>;

/** Messages sent on the lossy channel; everything else is reliable.
 *
 *  Reactions used to be here. Lossy means the packet may simply be
 *  dropped, which is the right trade for playback state (another one
 *  follows in two seconds) and the wrong one for a reaction, where the
 *  single packet is the whole event — tap an emoji on a phone with a
 *  patchy connection and nobody ever sees it. */
export const LOSSY_TYPES = new Set<DataMessage["type"]>(["playback.state"]);

const encoder = new TextEncoder();
const decoder = new TextDecoder();

/** Returns a plainly-owned buffer: LiveKit's publishData will not take a
 *  view that might sit on a SharedArrayBuffer. */
export function encodeMessage(message: DataMessage): Uint8Array<ArrayBuffer> {
  const encoded = encoder.encode(JSON.stringify(message));
  const bytes = new Uint8Array(new ArrayBuffer(encoded.byteLength));
  bytes.set(encoded);
  return bytes;
}

/** Parses an incoming payload, returning undefined for anything we do not
 *  recognise — a tampered client must not be able to crash a viewer. */
export function decodeMessage(payload: Uint8Array): DataMessage | undefined {
  try {
    const parsed = dataMessage.safeParse(JSON.parse(decoder.decode(payload)));
    if (parsed.success) return parsed.data;

    // A message that arrives and is dropped for failing validation is
    // indistinguishable from one that never arrived, which makes for a
    // miserable afternoon. Say so.
    console.warn("[watchparty] dropped an unrecognised message", parsed.error.issues);
    return undefined;
  } catch (cause) {
    console.warn("[watchparty] dropped an unreadable message", cause);
    return undefined;
  }
}
