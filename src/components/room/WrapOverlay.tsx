"use client";

import { Button } from "@/components/ui/Button";
import { Confetti, Sticker } from "@/components/ui/fun";

/** 6.4 That's a wrap — Figma 40:736. Shown when the movie reaches the end. */
export function WrapOverlay({
  movieTitle,
  isHost,
  onWatchAnother,
  onEndRoom,
  onStayAndChat,
  onLeave,
}: {
  movieTitle: string;
  isHost: boolean;
  onWatchAnother: () => void;
  onEndRoom: () => void;
  onStayAndChat: () => void;
  onLeave: () => void;
}) {
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-4">
      <Confetti />
      <div className="flex w-full max-w-[560px] flex-col items-center gap-4 rounded-[28px] border border-[color:var(--color-border-default)] bg-[color:var(--color-bg-surface)] p-8 text-center">
      <Sticker tone="amber">The end</Sticker>
      <h2 className="text-m-display-md text-[color:var(--color-text-primary)] md:text-display-md">
        That&apos;s a wrap
      </h2>
      <p className="text-body-lg text-[color:var(--color-text-secondary)]">
        You watched {movieTitle} together.
      </p>

      <div className="pointer-events-auto mt-2 flex flex-wrap items-center justify-center gap-3">
        {isHost ? (
          <>
            <Button onClick={onWatchAnother}>Watch Another</Button>
            <Button variant="secondary" onClick={onEndRoom}>
              End Room
            </Button>
          </>
        ) : (
          <>
            <Button onClick={onStayAndChat}>Stay and Chat</Button>
            <Button variant="secondary" onClick={onLeave}>
              Leave Room
            </Button>
          </>
        )}
      </div>
      </div>
    </div>
  );
}
