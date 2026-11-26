"use client";

import type { ApiError } from "./respond";

/** Calling our own API from the browser — build spec §6.
 *
 *  Every route answers { ok: true, ... } or { ok: false, error }. This
 *  turns both into a tagged result so screens can switch on the error
 *  code and show the copy the designs specify. */

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: ApiError; message: string };

async function call<T>(
  path: string,
  init?: RequestInit,
): Promise<ApiResult<T>> {
  try {
    const response = await fetch(path, {
      ...init,
      headers: {
        ...(init?.body ? { "content-type": "application/json" } : {}),
        ...init?.headers,
      },
    });

    const body = (await response.json().catch(() => null)) as
      | ({ ok: true } & T)
      | { ok: false; error: { code: ApiError; message: string } }
      | null;

    if (!body) {
      return { ok: false, code: "server_error", message: "Something went wrong." };
    }

    if (body.ok) {
      const { ok, ...data } = body;
      void ok;
      return { ok: true, data: data as T };
    }

    return { ok: false, code: body.error.code, message: body.error.message };
  } catch {
    // No network: screen 6.6 handles this at the page level.
    return {
      ok: false,
      code: "server_error",
      message: "Couldn't reach WatchParty. Check your connection.",
    };
  }
}

export type CreatedRoom = {
  room: { id: string; code: string; name: string };
  participantId: string;
};

export function createRoom(input: { name: string; displayName: string }) {
  return call<CreatedRoom>("/api/rooms", {
    method: "POST",
    body: JSON.stringify({ ...input, type: "private" }),
  });
}

export type RoomPreview = {
  exists: boolean;
  name?: string;
  hostName?: string | null;
  peopleCount?: number;
  full?: boolean;
  locked?: boolean;
  status?: "lobby" | "live" | "paused" | "ended";
};

export function previewRoom(code: string) {
  return call<RoomPreview>(`/api/rooms/${code}`);
}

export type JoinedRoom = {
  roomId: string;
  participantId: string;
  role: "host" | "viewer";
};

export function joinRoom(code: string, displayName: string) {
  return call<JoinedRoom>(`/api/rooms/${code}/join`, {
    method: "POST",
    body: JSON.stringify({ displayName }),
  });
}
