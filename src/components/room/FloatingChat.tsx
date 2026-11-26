"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";

/** Figma: Chat/Message 36:47 — floating live-chat message over the video.
 *  Motion (build spec §11): slide up 8px and fade in over 200ms, stay 6s,
 *  fade out over 400ms, at most 5 on screen. */
export type FloatingMessage = { id: string; name: string; body: string };

const MAX_ON_SCREEN = 5;

/** The newest lines of the room's chat, floating over the film.
 *  There is no state and there are no timers: the parent passes the live
 *  chat, this caps how many show at once, and each one fades itself out
 *  with the `chat-life` animation. */
export function useFloatingChat(seed: FloatingMessage[] = []) {
  return { messages: seed.slice(-MAX_ON_SCREEN) };
}

export function FloatingMessages({
  messages,
  className,
}: {
  messages: FloatingMessage[];
  className?: string;
}) {
  return (
    <ul
      aria-live="polite"
      className={cn("flex list-none flex-col items-start gap-2", className)}
    >
      {messages.map((message) => (
        <li
          key={message.id}
          className="flex animate-[chat-life_6600ms_ease-out_forwards] items-center gap-1.5 rounded-2xl bg-[rgba(11,11,18,0.55)] px-3 py-[7px] text-sm backdrop-blur-[5px]"
        >
          <span className="font-bold text-[color:var(--color-rose-light)]">
            {message.name}
          </span>
          <span className="text-text">{message.body}</span>
        </li>
      ))}
    </ul>
  );
}

export const REACTIONS = ["😂", "😭", "😱", "❤️", "🔥"];

export function ChatBar({
  onSend,
  onReact,
}: {
  onSend: (body: string) => void;
  onReact: (emoji: string) => void;
}) {
  const [draft, setDraft] = useState("");

  return (
    <div className="flex items-center gap-3">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const body = draft.trim();
          if (!body) return;
          onSend(body);
          setDraft("");
        }}
      >
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Say something…"
          aria-label="Say something"
          maxLength={300}
          className="h-10 w-[280px] rounded-full border border-[color:var(--color-glass-border)] bg-[color:var(--color-glass)] px-4 text-sm text-white backdrop-blur-[6px] placeholder:text-white/70"
        />
      </form>
      <div className="flex items-center gap-1.5 rounded-full border border-[color:var(--color-glass-border)] bg-[color:var(--color-glass)] px-3 py-2 backdrop-blur-[6px]">
        {REACTIONS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            aria-label={`React ${emoji}`}
            onClick={() => onReact(emoji)}
            className="text-lg leading-none transition hover:scale-125"
          >
            {emoji}
          </button>
        ))}
      </div>
    </div>
  );
}
