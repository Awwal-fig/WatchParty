"use client";

import { ModalButton } from "@/components/ui/ModalButton";
import { cn } from "@/lib/cn";
import { MovieCard } from "./MovieCard";
import { PersonRow } from "./PersonRow";
import { type Person, readyCount } from "./room-data";

/** 3.4 Lobby (host) — Figma 39:90; 3.4b Lobby (viewer) — Figma 39:145;
 *  M3.4 Lobby (mobile) — Figma 48:941. */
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
}) {
  const small = size === "sm";
  const isHost = variant === "host";

  return (
    <section
      className={cn(
        "flex w-full flex-col bg-[image:var(--grad-modal)] text-white",
        small
          ? "gap-5 rounded-3xl px-5 py-6"
          : "max-w-[516px] gap-6 rounded-3xl py-[33px] pl-[25px] pr-6",
      )}
    >
      <header className={cn("flex w-full flex-col", small ? "gap-1" : "gap-1.5")}>
        <h1
          className={cn(
            "font-bold leading-tight text-white",
            small ? "text-[26px]" : "text-4xl",
          )}
        >
          {roomName}
        </h1>
        <p className="text-sm text-white/85">
          {isHost ? "You are hosting" : `Hosted by ${hostName}`} · {roomType}
        </p>
      </header>

      <MovieCard
        title={movie.title}
        meta={movie.meta}
        thumbnail={movie.thumbnail}
        size={small ? "sm" : "md"}
      />

      <div className={cn("flex w-full flex-col", small ? "gap-2" : "gap-2.5")}>
        <h2 className="text-sm font-semibold leading-5 text-text">
          People here ({people.length})
        </h2>
        <ul className={cn("flex w-full list-none flex-col", small ? "gap-2" : "gap-2.5")}>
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

      {isHost ? (
        <div className="flex w-full flex-col items-center gap-3">
          <p className="w-full text-center text-sm font-semibold text-white">
            {readyCount(people)} of {people.length} ready
          </p>
          <ModalButton onClick={onStart}>Start the Movie</ModalButton>
          <p className="w-full text-center text-xs text-white">
            Everyone sees the movie the moment you start.
          </p>
        </div>
      ) : (
        <div className={cn("flex w-full flex-col items-center", small ? "gap-5" : "gap-3")}>
          <ModalButton
            variant={isReady ? "ghost" : "primary"}
            onClick={onReady}
            disabled={isReady}
          >
            {isReady ? "You're ready ✓" : "I'm Ready"}
          </ModalButton>
          <p className="w-full text-center text-sm font-semibold text-white">
            Waiting for {hostName} to start the movie.
          </p>
          <p className="w-full text-center text-xs text-white">
            Turn your volume up and grab your snacks 🍿
          </p>
        </div>
      )}
    </section>
  );
}
