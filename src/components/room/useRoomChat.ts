"use client";

import { type Room, RoomEvent } from "livekit-client";
import { useCallback, useEffect, useState } from "react";
import { decodeMessage } from "@/lib/livekit/messages";
import { initialsFor, type ChatLine } from "./room-data";

/** The room's real conversation — build spec §6, §7.4.
 *
 *  History comes from the messages table so a late joiner sees what was
 *  said before they arrived; everything after that arrives as a LiveKit
 *  data message, which the server sends once it has stored it. Nothing
 *  here is seeded with examples: an empty room shows an empty chat. */

export type RoomChat = {
  lines: ChatLine[];
  /** The most recent handful, for the floating chat over the player. */
  floating: { id: string; name: string; body: string }[];
  send: (body: string) => Promise<void>;
  /** Sends a reaction so everyone else sees it, not just you. */
  react: (emoji: string) => Promise<void>;
  sending: boolean;
  error?: string;
};

type HistoryRow = {
  id: string;
  participantId: string;
  name: string | null;
  type: "chat" | "reaction";
  body: string;
  createdAt: string;
};

const FLOATING_LIMIT = 4;

function toLine(row: {
  id: string;
  name: string | null;
  body: string;
}): ChatLine {
  const name = row.name?.trim() || "Someone";
  return {
    kind: "message",
    id: row.id,
    name,
    initials: initialsFor(name),
    body: row.body,
  };
}

export function useRoomChat(code: string, room: Room | null): RoomChat {
  const [lines, setLines] = useState<ChatLine[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string>();

  const append = useCallback((line: ChatLine) => {
    setLines((current) =>
      // The sender also receives their own message back from the server,
      // so an id that is already here is not added twice.
      current.some((item) => item.id === line.id) ? current : [...current, line],
    );
  }, []);

  // What was said before this browser arrived.
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const response = await fetch(`/api/rooms/${code}/messages`);
        const body = (await response.json()) as
          | { ok: true; messages: HistoryRow[] }
          | { ok: false };

        if (cancelled || !body.ok) return;

        const history = body.messages
          .filter((row) => row.type === "chat")
          .map((row) => toLine(row));

        // Merged, not replaced. History is a network round trip, and
        // anything said while it was in flight had already arrived and
        // was being thrown away the moment it landed.
        setLines((current) => {
          const known = new Set(history.map((line) => line.id));
          return [...history, ...current.filter((line) => !known.has(line.id))];
        });
      } catch {
        // An empty chat is the right fallback; live messages still arrive.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [code]);

  // Everything said from now on.
  useEffect(() => {
    if (!room) return;

    const onData = (payload: Uint8Array) => {
      const message = decodeMessage(payload);
      if (!message) return;

      if (message.type === "chat") {
        append(toLine({ id: message.id, name: message.name, body: message.body }));
        return;
      }

      if (message.type === "system") {
        append({
          kind: "system",
          id: `${message.key}-${Date.now()}`,
          text: systemText(message.key, message.params),
        });
      }
    };

    room.on(RoomEvent.DataReceived, onData);
    return () => {
      room.off(RoomEvent.DataReceived, onData);
    };
  }, [room, append]);

  const send = useCallback(
    async (body: string) => {
      const text = body.trim();
      if (!text) return;

      setSending(true);
      setError(undefined);

      try {
        const response = await fetch(`/api/rooms/${code}/messages`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ type: "chat", body: text }),
        });

        const result = (await response.json()) as
          | { ok: true; message: HistoryRow; delivered?: boolean }
          | { ok: false; error: { message: string } };

        if (!result.ok) {
          setError(result.error.message);
          return;
        }

        // Saved but not broadcast: everyone else sees it only if they
        // reload. Better to say so than to let them talk to nobody.
        if (result.delivered === false) {
          setError("Sent, but the room didn't receive it. Check your connection.");
        }

        // Shown at once rather than waiting for the broadcast to come
        // back round; `append` drops the duplicate when it does.
        append(toLine(result.message));
      } catch {
        setError("Couldn't send that. Try again.");
      } finally {
        setSending(false);
      }
    },
    [code, append],
  );

  const react = useCallback(
    async (emoji: string) => {
      try {
        await fetch(`/api/rooms/${code}/messages`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ type: "reaction", body: emoji }),
        });
      } catch {
        // A reaction that doesn't arrive is not worth a message.
      }
    },
    [code],
  );

  const floating = lines
    .filter((line): line is Extract<ChatLine, { kind: "message" }> =>
      line.kind === "message",
    )
    .slice(-FLOATING_LIMIT)
    .map((line) => ({ id: line.id, name: line.name, body: line.body }));

  return { lines, floating, send, react, sending, error };
}

/** The server sends a key and parameters, not English, so the wording
 *  lives here (spec §7.4). */
function systemText(key: string, params: Record<string, string>) {
  const who = params.name ?? "Someone";

  switch (key) {
    case "joined":
      return `${who} joined`;
    case "left":
      return `${who} left`;
    case "started":
      return `${who} started the movie`;
    case "paused":
      return `${who} paused`;
    case "played":
      return `${who} played`;
    default:
      return who;
  }
}
