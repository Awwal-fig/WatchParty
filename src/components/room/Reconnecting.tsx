"use client";

import { ModalButton } from "@/components/ui/ModalButton";

/** 4.6 Reconnecting — Figma 40:369. The banner sits under the top bar;
 *  "You're back in sync" replaces it on success, and after 60 seconds the
 *  banner becomes "Still can't connect" with a Try again. */
export function ReconnectingBanner() {
  return (
    <div
      role="status"
      className="flex items-start gap-2.5 rounded-2xl border border-[color:var(--color-border-default)] bg-[color:var(--color-bg-surface)] px-4 py-3"
    >
      <span
        aria-hidden
        className="mt-1.5 h-2 w-2 shrink-0 animate-pulse rounded-full bg-[color:var(--color-warning)] motion-reduce:animate-none"
      />
      <div className="flex flex-col">
        <p className="text-sm font-bold text-white">Reconnecting…</p>
        <p className="text-[13px] text-white/85">
          We&apos;ll put you back on the live movie.
        </p>
      </div>
    </div>
  );
}

export function BackInSyncToast() {
  return (
    <p
      role="status"
      className="rounded-full bg-[color:var(--color-success)] px-4 py-2 text-sm font-semibold text-[color:var(--color-text-inverse)]"
    >
      You&apos;re back in sync
    </p>
  );
}

export function StillCantConnect({ onRetry }: { onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="flex w-[420px] max-w-[calc(100vw-48px)] flex-col items-center gap-3 rounded-[28px] border border-[color:var(--color-border-default)] bg-[color:var(--color-bg-surface)] px-8 py-6 text-center"
    >
      <p className="text-xl font-bold text-white">Still can&apos;t connect</p>
      <p className="text-sm text-white/85">
        Check your data or Wi-Fi, then try again.
      </p>
      <ModalButton onClick={onRetry}>Try Again</ModalButton>
    </div>
  );
}
