/** LiveKit identities are p_<participantId> and rooms wp_<roomId>, so a
 *  message or webhook can be traced back to a database row. Shared by the
 *  browser and the server. */

export function livekitRoomName(roomId: string) {
  return `wp_${roomId}`;
}

export function livekitIdentity(participantId: string) {
  return `p_${participantId}`;
}

export function participantIdFromIdentity(identity: string) {
  return identity.startsWith("p_") ? identity.slice(2) : null;
}
