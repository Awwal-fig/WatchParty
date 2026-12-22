"use client";

import { useState } from "react";
import { Confetti, Sticker } from "@/components/ui/fun";
import { PopcornGame } from "@/components/ui/PopcornGame";
import { REACTIONS } from "./FloatingChat";
import { ModalButton } from "@/components/ui/ModalButton";
import { cn } from "@/lib/cn";
import { MovieCard } from "./MovieCard";
import { PersonRow } from "./PersonRow";
import { type Person, readyCount } from "./room-data";

/** The lobby: the film on one side, the people on the other. On a phone
 *  they stack. */
export function LobbyCard({
  variant,
  roomName,
  hostName,
  roomType,
  movie,
  people,
  youId,
  isReady = false,
  size = "md",
  onStart,
  onReady,
  onReact,
}: {
  variant: "host" | "viewer";
  roomName: string;
  hostName: string;
  roomType: string;
  movie: { title: string; meta: string; thumbnail?: string };
  people: Person[];
  youId?: string;
  isReady?: boolean;
  size?: "md" | "sm";
  onStart?: () => void;
  onReady?: () => void;
  onReact?: (emoji: string) => void;
}) {
  const small = size === "sm";
  const isHost = variant === "host";
  // Celebrate the click, not a page that loads already ready.
  const [cheer, setCheer] = useState(false);
  const ready = readyCount(people);

  const panel =
    "rounded-[28px] border border-[color:var(--color-border-subtle)] bg-[color:var(--color-bg-surface)]";

  return (
    <section
      className={cn(
        "grid w-full items-start gap-[var(--space-16)] text-left text-[color:var(--color-text-primary)]",
        small ? "grid-cols-1" : "max-w-[960px] grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]",
      )}
    >
      {cheer ? <Confetti /> : null}

      <div className={cn(panel, "flex flex-col gap-[var(--space-20)] p-[var(--space-24)]")}>
        <header className="flex flex-col gap-[var(--space-8)]">
          <Sticker tone={isHost ? "amber" : "green"}>
            {isHost ? "You are hosting" : `Hosted by ${hostName}`}
          </Sticker>
          <h1 className={small ? "text-m-h1" : "text-display-sm"}>{roomName}</h1>
          <p className="text-body-sm text-[color:var(--color-text-tertiary)]">
            {roomType}
          </p>
        </header>

        <MovieCard
          title={movie.title}
          meta={movie.meta}
          thumbnail={movie.thumbnail}
          size={small ? "sm" : "md"}
        />

        <div className="mt-auto flex flex-col items-center gap-[var(--space-12)] text-center">
          {isHost ? (
            <>
              <ModalButton onClick={onStart}>Start the movie</ModalButton>
              <p className="text-body-sm text-[color:var(--color-text-tertiary)]">
                Everyone sees it the moment you start.
              </p>
            </>
          ) : (
            <>
              <ModalButton
                variant={isReady ? "ghost" : "primary"}
                onClick={() => {
                  setCheer(true);
                  onReady?.();
                }}
                disabled={isReady}
              >
                {isReady ? "You're ready \u{1F37F}" : "I'm ready"}
              </ModalButton>
              <p className="text-body-sm text-[color:var(--color-text-secondary)]">
                Waiting for {hostName} to press play. Turn your volume up and
                grab your snacks.
              </p>
            </>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-[var(--space-16)]">
      <div className={cn(panel, "flex flex-col gap-[var(--space-12)] p-[var(--space-20)]")}>
        <div className="flex items-center justify-between gap-[var(--space-8)]">
          <h2 className="text-h3">People here ({people.length})</h2>
          <Sticker tone="sky">
            {ready} of {people.length} ready
          </Sticker>
        </div>
        <ul className="flex w-full list-none flex-col gap-[var(--space-8)]">
          {people.map((person) => (
            <PersonRow
              key={person.id}
              person={person}
              isYou={person.id === youId}
              size={small ? "sm" : "md"}
            />
          ))}
        </ul>
      </div>

      <div className={cn(panel, "p-[var(--space-16)]")}>
        {onReact ? (
          <>
            <p className="text-center text-label-md text-[color:var(--color-text-secondary)]">
              Say hi while you wait
            </p>
            <div className="mt-[var(--space-8)] flex justify-center gap-[var(--space-8)]">
              {REACTIONS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  aria-label={`React ${emoji}`}
                  onClick={() => onReact(emoji)}
                  className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-[color:var(--color-bg-subtle)] text-h2 transition duration-[var(--t-press)] hover:-rotate-12 hover:scale-110 active:scale-90"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </>
        ) : null}
        <PopcornGame />
      </div>
      </div>
    </section>
  );
}
