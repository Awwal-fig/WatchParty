"use client";

import { Button } from "@/components/ui/Button";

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
    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-4 px-10 text-center">
      <h2 className="text-gradient-headline font-display text-[64px] leading-[1.1] drop-shadow-[0_6px_24px_rgba(0,0,0,0.55)] md:text-[72px]">
        That&apos;s a wrap
      </h2>
      <p className="text-xl font-medium text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.6)]">
        <span aria-hidden>🎬</span> You watched {movieTitle} together.
      </p>

      <div className="pointer-events-auto mt-2 flex items-center gap-4">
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
  );
}
