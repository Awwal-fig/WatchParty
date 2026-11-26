/** Who may pause, play and seek — build spec §5, Rules.
 *
 *  can_control(participant) is: role is host, OR
 *  (control_mode = 'everyone' AND can_control) OR
 *  (control_mode = 'selected' AND can_control).
 *  Under 'host_only' only the host passes.
 *
 *  This is the single copy. The server checks it before forwarding any
 *  control request, and the client uses it to grey the shared controls
 *  (screen 4.2b). They must never disagree. */

export type ControlMode = "everyone" | "host_only" | "selected";
export type Role = "host" | "viewer";

export type RoomPermissions = {
  controlMode: ControlMode;
  status: "lobby" | "live" | "paused" | "ended";
};

export type ParticipantPermissions = {
  role: Role;
  /** The host's per-person off switch; applies in every mode. */
  canControl: boolean;
  muted: boolean;
  removed: boolean;
};

export function canControl(
  room: Pick<RoomPermissions, "controlMode">,
  participant: ParticipantPermissions,
): boolean {
  if (participant.removed) return false;
  if (participant.role === "host") return true;

  switch (room.controlMode) {
    case "everyone":
    case "selected":
      return participant.canControl;
    case "host_only":
      return false;
  }
}

/** Who may send chat and reactions. */
export function canChat(participant: ParticipantPermissions): boolean {
  return !participant.removed && !participant.muted;
}

/** Who may act as the host: end the room, lock it, change permissions. */
export function isHost(participant: ParticipantPermissions): boolean {
  return participant.role === "host" && !participant.removed;
}

/** Private rooms hold ten people including the host (build spec §2). */
export const PRIVATE_ROOM_LIMIT = 10;

export type JoinRefusal = "ended" | "locked" | "full" | "removed";

/** The checks POST /api/rooms/[code]/join makes before creating or
 *  reusing a participant row. Returns the refusal, or undefined to let
 *  them in. */
export function refuseJoin(options: {
  status: RoomPermissions["status"];
  locked: boolean;
  activePeople: number;
  /** An existing participant row for this user, if there is one. */
  existing?: Pick<ParticipantPermissions, "removed">;
}): JoinRefusal | undefined {
  if (options.existing?.removed) return "removed";
  if (options.status === "ended") return "ended";
  // Someone already in the room may always come back.
  if (options.existing) return undefined;
  if (options.locked) return "locked";
  if (options.activePeople >= PRIVATE_ROOM_LIMIT) return "full";
  return undefined;
}
