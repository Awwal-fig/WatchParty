"use client";

import { useRef, useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Switch } from "@/components/ui/Switch";
import type { ChatLine } from "./room-data";
import { SidePanel } from "./SidePanel";

/** 5.2 Chat panel — Figma 39:382 (panel 39:399). */
export type { ChatLine } from "./room-data";

export function LiveChatPanel({
  lines,
  overlayOn,
  onOverlayChange,
  onSend,
  onReact,
  onOpenPerson,
  muted = false,
  onClose,
}: {
  lines: ChatLine[];
  overlayOn: boolean;
  onOverlayChange: (on: boolean) => void;
  onSend: (body: string) => void;
  onReact: (emoji: string) => void;
  onOpenPerson?: (name: string) => void;
  /** "The host has muted you in this chat." */
  muted?: boolean;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState("");
  const [atBottom, setAtBottom] = useState(true);
  const listRef = useRef<HTMLDivElement>(null);

  const scrollToEnd = () => {
    const list = listRef.current;
    if (!list) return;
    list.scrollTo({ top: list.scrollHeight, behavior: "smooth" });
  };

  return (
    <SidePanel
      title="Live chat"
      onClose={onClose}
      footer={
        <div className="flex w-full shrink-0 flex-col gap-2.5 border-t border-border px-5 py-4">
          {muted ? (
            <p className="text-[13px] text-muted">
              The host has muted you in this chat.
            </p>
          ) : (
            <>
              <div className="flex items-start gap-3.5">
                {["😂", "😭", "😱", "❤️", "🔥"].map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    aria-label={`React ${emoji}`}
                    onClick={() => onReact(emoji)}
                    className="text-xl leading-none transition duration-[var(--t-press)] hover:-rotate-12 hover:scale-125 active:scale-90"
                  >
                    {emoji}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  const body = draft.trim();
                  if (!body) return;
                  onSend(body);
                  setDraft("");
                  scrollToEnd();
                }}
                className="flex w-full items-center gap-2 rounded-full border border-border bg-surface py-1.5 pl-4 pr-1.5"
              >
                <input
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder="Say something…"
                  aria-label="Say something"
                  maxLength={300}
                  className="min-w-0 flex-1 bg-transparent text-sm text-text placeholder:text-muted focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-full bg-[color:var(--color-bg-brand)] px-3.5 py-2 text-sm font-semibold text-[color:var(--color-text-on-brand)]"
                >
                  Send
                </button>
              </form>
            </>
          )}
        </div>
      }
    >
      <div className="flex w-full shrink-0 items-center justify-between px-5 pb-3">
        <span className="text-[13px] text-secondary">Show chat over the movie</span>
        <Switch
          size="sm"
          checked={overlayOn}
          onCheckedChange={onOverlayChange}
          label="Show chat over the movie"
        />
      </div>

      <div aria-hidden className="h-px w-full shrink-0 bg-border" />

      <div className="relative min-h-0 flex-1">
        <div
          ref={listRef}
          onScroll={(event) => {
            const el = event.currentTarget;
            setAtBottom(el.scrollHeight - el.scrollTop - el.clientHeight < 24);
          }}
          aria-live="polite"
          className="flex h-full flex-col gap-3.5 overflow-y-auto px-5 py-4"
        >
          {lines.map((line) =>
            line.kind === "system" ? (
              <p
                key={line.id}
                className="w-full text-center text-xs font-medium text-muted"
              >
                {line.text}
              </p>
            ) : (
              <div key={line.id} className="flex w-full items-start gap-2.5">
                <Avatar initials={line.initials} size="sm" className="h-8 w-8 text-xs" />
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <button
                    type="button"
                    onClick={() => onOpenPerson?.(line.name)}
                    className="w-fit text-[13px] font-bold text-[color:var(--color-amber-300)] hover:underline"
                  >
                    {line.name}
                  </button>
                  <p className="text-sm leading-5 text-text">{line.body}</p>
                </div>
              </div>
            ),
          )}
        </div>

        {atBottom ? null : (
          <button
            type="button"
            onClick={scrollToEnd}
            className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-[color:var(--color-bg-brand)] px-3 py-1.5 text-xs font-semibold text-[color:var(--color-text-on-brand)]"
          >
            New messages ↓
          </button>
        )}
      </div>
    </SidePanel>
  );
}
