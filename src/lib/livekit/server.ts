import "server-only";

import {
  AccessToken,
  DataPacket_Kind,
  RoomServiceClient,
  WebhookReceiver,
} from "livekit-server-sdk";
import { livekitIdentity, livekitRoomName } from "./identity";
import { type DataMessage, encodeMessage, LOSSY_TYPES } from "./messages";

/** Server-side LiveKit — build spec §4 (Media server), §6, §12.
 *
 *  Identities are p_<participantId> and rooms are wp_<roomId>, so a
 *  webhook or a data message can be traced back to a database row.
 *  The API secret never leaves this module. */

const TOKEN_TTL = "6h";

function config() {
  const apiKey = process.env.LIVEKIT_API_KEY;
  const apiSecret = process.env.LIVEKIT_API_SECRET;
  const url = process.env.NEXT_PUBLIC_LIVEKIT_URL;

  if (!apiKey || !apiSecret || !url) {
    throw new Error(
      "LiveKit is not configured: set LIVEKIT_API_KEY, LIVEKIT_API_SECRET and NEXT_PUBLIC_LIVEKIT_URL.",
    );
  }

  return { apiKey, apiSecret, url };
}

export { livekitIdentity, livekitRoomName, participantIdFromIdentity } from "./identity";

/** A join token.
 *
 *  Only the host may publish media or data. A viewer's token cannot
 *  publish anything, so a tampered viewer client can't pause the movie
 *  for everyone or inject chat — it can only call our API, which checks
 *  can_control() (build spec §12). */
export async function mintToken(options: {
  roomId: string;
  participantId: string;
  displayName: string;
  isHost: boolean;
  ready?: boolean;
}) {
  const { apiKey, apiSecret, url } = config();

  const token = new AccessToken(apiKey, apiSecret, {
    identity: livekitIdentity(options.participantId),
    name: options.displayName,
    ttl: TOKEN_TTL,
    // Carried on the participant so every other browser knows who the
    // host is, and who has pressed "I'm ready", without another call.
    attributes: {
      role: options.isHost ? "host" : "viewer",
      ready: options.ready ? "1" : "",
    },
  });

  token.addGrant({
    room: livekitRoomName(options.roomId),
    roomJoin: true,
    canSubscribe: true,
    canPublish: options.isHost,
    canPublishData: options.isHost,
  });

  return { token: await token.toJwt(), url };
}

function rooms() {
  const { apiKey, apiSecret, url } = config();
  // The service client speaks HTTP, not WebSocket.
  return new RoomServiceClient(
    url.replace(/^ws/, "http"),
    apiKey,
    apiSecret,
  );
}

/** Publishes a data message into a room.
 *
 *  `to` limits delivery to particular participant ids — that is how a
 *  control request reaches only the host, and room.removed reaches only
 *  the person being removed. */
export async function broadcast(
  roomId: string,
  message: DataMessage,
  to?: string[],
) {
  const kind = LOSSY_TYPES.has(message.type)
    ? DataPacket_Kind.LOSSY
    : DataPacket_Kind.RELIABLE;

  await rooms().sendData(livekitRoomName(roomId), encodeMessage(message), kind, {
    topic: message.type,
    ...(to ? { destinationIdentities: to.map(livekitIdentity) } : {}),
  });
}

/** Mirrors the lobby's ready flag onto the person's LiveKit attributes,
 *  so other browsers see it as an event rather than by polling. */
export async function setReadyAttribute(
  roomId: string,
  participantId: string,
  ready: boolean,
) {
  await rooms().updateParticipant(
    livekitRoomName(roomId),
    livekitIdentity(participantId),
    { attributes: { ready: ready ? "1" : "" } },
  );
}

/** Disconnects someone the host removed. */
export async function removeFromRoom(roomId: string, participantId: string) {
  await rooms().removeParticipant(
    livekitRoomName(roomId),
    livekitIdentity(participantId),
  );
}

/** Closes the SFU room when a WatchParty room ends. */
export async function deleteLivekitRoom(roomId: string) {
  await rooms().deleteRoom(livekitRoomName(roomId));
}

/** Verifies a webhook against the API secret; unsigned calls throw. */
export function webhookReceiver() {
  const { apiKey, apiSecret } = config();
  return new WebhookReceiver(apiKey, apiSecret);
}
