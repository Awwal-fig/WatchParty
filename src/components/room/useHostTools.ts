"use client";

import { useCallback, useState } from "react";
import type { ControlMode } from "./PeoplePanel";

/** The host's controls over the room — build spec §6.
 *
 *  Every one of these existed as a switch that set some local state and
 *  showed a toast saying it had worked. Nothing reached the server, so
 *  locking a room, muting someone, taking playback control away or
 *  making a new code all did precisely nothing to anybody else. The
 *  routes were all there; they were simply never called. */

export type HostTools = {
  locked: boolean;
  controlMode: ControlMode;
  /** Participant ids allowed to control playback, when the mode is
   *  "selected". */
  allowed: string[];
  /** The room code, which changes when the host asks for a new one. */
  code: string;
  busy: boolean;
  error?: string;

  setLocked: (locked: boolean) => Promise<void>;
  newCode: () => Promise<string | undefined>;
  setControlMode: (mode: ControlMode) => Promise<void>;
  setAllowed: (ids: string[]) => Promise<void>;
  setMuted: (participantId: string, muted: boolean) => Promise<void>;
  remove: (participantId: string) => Promise<void>;
};

type Failure = { ok: false; error: { message: string } };

export function useHostTools(
  roomRef: string,
  initial: { locked?: boolean; code: string },
): HostTools {
  // The server's value until the host changes it here. A plain
  // useState would freeze whatever was known on the very first render
  // — which is nothing, because the room details are still being
  // fetched — and the switch would show "unlocked" for a locked room.
  const [lockedOverride, setLockedState] = useState<boolean>();
  const locked = lockedOverride ?? initial.locked ?? false;
  const [controlMode, setControlModeState] = useState<ControlMode>("everyone");
  const [allowed, setAllowedState] = useState<string[]>([]);
  const [code, setCode] = useState(initial.code);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  /** Runs a call, and puts the switch back if the server refuses —
   *  better than a control that looks changed and is not. */
  const send = useCallback(
    async (
      path: string,
      init: RequestInit,
      undo?: () => void,
    ): Promise<unknown | undefined> => {
      setBusy(true);
      setError(undefined);

      try {
        const response = await fetch(`/api/rooms/${roomRef}${path}`, {
          headers: { "content-type": "application/json" },
          ...init,
        });
        const body = (await response.json()) as { ok: true } | Failure;

        if (!body.ok) {
          undo?.();
          setError(body.error.message);
          return undefined;
        }

        return body;
      } catch {
        undo?.();
        setError("That didn't reach the room. Check your connection.");
        return undefined;
      } finally {
        setBusy(false);
      }
    },
    [roomRef],
  );

  const setLocked = useCallback(
    async (next: boolean) => {
      const previous = lockedOverride;
      setLockedState(next);
      await send(
        "/lock",
        { method: "PATCH", body: JSON.stringify({ locked: next }) },
        () => setLockedState(previous),
      );
    },
    [lockedOverride, send],
  );

  const newCode = useCallback(async () => {
    const body = (await send("/new-code", { method: "POST" })) as
      | { ok: true; code?: string }
      | undefined;

    if (body?.code) {
      setCode(body.code);
      return body.code;
    }
    return undefined;
  }, [send]);

  const pushPermissions = useCallback(
    async (mode: ControlMode, selected: string[], undo: () => void) => {
      await send(
        "/permissions",
        {
          method: "PATCH",
          body: JSON.stringify({
            controlMode: mode,
            ...(mode === "selected" ? { selected } : {}),
          }),
        },
        undo,
      );
    },
    [send],
  );

  const setControlMode = useCallback(
    async (mode: ControlMode) => {
      const previous = controlMode;
      setControlModeState(mode);
      await pushPermissions(mode, allowed, () => setControlModeState(previous));
    },
    [controlMode, allowed, pushPermissions],
  );

  const setAllowed = useCallback(
    async (ids: string[]) => {
      const previous = allowed;
      setAllowedState(ids);
      await pushPermissions(controlMode, ids, () => setAllowedState(previous));
    },
    [allowed, controlMode, pushPermissions],
  );

  const setMuted = useCallback(
    async (participantId: string, muted: boolean) => {
      await send(`/participants/${participantId}`, {
        method: "PATCH",
        body: JSON.stringify({ muted }),
      });
    },
    [send],
  );

  const remove = useCallback(
    async (participantId: string) => {
      await send(`/participants/${participantId}`, { method: "DELETE" });
    },
    [send],
  );

  return {
    locked,
    controlMode,
    allowed,
    code,
    busy,
    error,
    setLocked,
    newCode,
    setControlMode,
    setAllowed,
    setMuted,
    remove,
  };
}
