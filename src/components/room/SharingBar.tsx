"use client";

import { cn } from "@/lib/cn";

/** Figma: Sharing bar 39:316 (screen 4.7).
 *  Shown to the host for as long as the stream is live. */
export type ConnectionHealth = "good" | "okay" | "weak";

const HEALTH: Record<ConnectionHealth, { label: string; dot: string }> = {
  good: { label: "Connection: Good", dot: "#12b76a" },
  okay: { label: "Connection: Okay", dot: "#ffb547" },
  weak: { label: "Connection: Weak", dot: "#ff4d5e" },
};

export function SharingBar({
  movieTitle,
  watchers,
  quality,
  health = "good",
  onStop,
}: {
  movieTitle: string;
  watchers: number;
  quality: string;
  health?: ConnectionHealth;
  onStop: () => void;
}) {
  const connection = HEALTH[health];

  return (
    <div className="flex items-center gap-4 rounded-full border border-[color:var(--color-panel-line)] bg-[color:var(--color-panel)] py-2 pl-5 pr-2">
      <span
        aria-hidden
        className="h-2.5 w-2.5 shrink-0 rounded-full bg-[color:var(--color-live)]"
      />
      <p className="whitespace-nowrap text-sm font-semibold text-white">
        You&apos;re sharing {movieTitle} with {watchers}{" "}
        {watchers === 1 ? "person" : "people"}
      </p>

      <span aria-hidden className="h-5 w-px bg-[color:var(--color-bg-surface)]/30" />

      <p className="flex items-center gap-1.5 whitespace-nowrap text-[13px] font-medium text-white">
        <span
          aria-hidden
          className="h-2 w-2 rounded-full"
          style={{ backgroundColor: connection.dot }}
        />
        {connection.label}
      </p>

      <span className="whitespace-nowrap rounded-full bg-[color:var(--color-bg-surface)]/16 px-2.5 py-[3px] text-xs font-semibold text-white">
        Sharing quality: {quality}
      </span>

      <button
        type="button"
        onClick={onStop}
        className={cn(
          "whitespace-nowrap rounded-full bg-[color:var(--color-error)] px-4 py-2",
          "text-sm font-semibold text-white transition hover:brightness-110",
        )}
      >
        Stop Sharing
      </button>
    </div>
  );
}
