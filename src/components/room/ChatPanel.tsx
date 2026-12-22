"use client";

import { Avatar } from "@/components/ui/Avatar";

/** Presentational chat for the mobile room frames (M4.1 48:1007).
 *  Messages become live in build-order step 9; this renders the shape and
 *  the example conversation from the design. */
export type ChatEntry =
  | { kind: "system"; id: string; text: string }
  | { kind: "message"; id: string; name: string; initials: string; body: string };

export function ChatPanel({ entries }: { entries: ChatEntry[] }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 py-3">
      <p className="text-xs font-semibold text-muted">Live chat</p>
      <ul
        aria-live="polite"
        className="flex list-none flex-col gap-3"
      >
        {entries.map((entry) =>
          entry.kind === "system" ? (
            <li key={entry.id} className="text-center text-xs text-muted">
              {entry.text}
            </li>
          ) : (
            <li key={entry.id} className="flex items-start gap-2.5">
              <Avatar initials={entry.initials} size="sm" />
              <div className="flex min-w-0 flex-col">
                <span className="text-sm font-semibold text-[color:var(--color-amber-300)]">
                  {entry.name}
                </span>
                <span className="text-sm text-text">{entry.body}</span>
              </div>
            </li>
          ),
        )}
      </ul>
    </div>
  );
}

import { Send } from "@/components/ui/icons";

const REACTIONS = ["😂", "😭", "😱", "❤️", "🔥"];

export function ChatComposer({
  onSend,
  onReact,
}: {
  onSend?: (body: string) => void;
  onReact?: (emoji: string) => void;
} = {}) {
  return (
    <div className="flex flex-col gap-2 border-t border-border px-4 pb-[max(env(safe-area-inset-bottom),12px)] pt-3">
      <div className="flex items-center justify-between">
        {REACTIONS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            aria-label={`React ${emoji}`}
            onClick={() => onReact?.(emoji)}
            className="flex h-11 w-11 items-center justify-center rounded-full text-2xl transition duration-[var(--t-press)] hover:bg-[color:var(--color-bg-subtle)] active:scale-90"
          >
            {emoji}
          </button>
        ))}
      </div>
      <form
        className="flex items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          const field = event.currentTarget.elements.namedItem(
            "body",
          ) as HTMLInputElement | null;
          if (!field?.value.trim()) return;
          onSend?.(field.value);
          field.value = "";
        }}
      >
        <input
          name="body"
          placeholder="Say something…"
          maxLength={300}
          autoComplete="off"
          aria-label="Say something"
          className="h-11 min-w-0 flex-1 rounded-full bg-surface-raised px-4 text-sm text-text placeholder:text-muted"
        />
        <button
          type="submit"
          aria-label="Send"
          className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[color:var(--color-bg-brand)] text-[color:var(--color-text-on-brand)] transition-colors duration-[var(--t-hover)] ease-[var(--ease)] hover:bg-[color:var(--color-bg-brand-hover)]"
        >
          <Send className="text-[1.125rem]" />
        </button>
      </form>
    </div>
  );
}
