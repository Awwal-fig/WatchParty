"use client";

import { useEffect, useRef, useState } from "react";
import { FloatingReactions, useReactions } from "@/components/room/FloatingReactions";
import { Pause, Play } from "@/components/ui/icons";
import { HOME_COPY } from "./home-copy";

const { billboard } = HOME_COPY;

/** A room in progress, on a real film.
 *
 *  The footage is a ten second loop of Big Buck Bunny (CC BY 3.0,
 *  credited in the footer). Everything laid over it is something a real
 *  room shows. It starts paused for anyone who asks for reduced motion,
 *  and anyone can stop it.
 */
export function Billboard() {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const { floating, bundle, react } = useReactions();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    video.current?.play().catch(() => {});
  }, []);

  const toggle = () => {
    const v = video.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  };

  return (
    <figure className="m-0 rounded-[20px] border border-[color:var(--color-border-subtle)] bg-[color:var(--color-bg-surface)] p-[var(--space-8)]">
      <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-lg)] bg-black sm:aspect-[21/9]">
        <video
          ref={video}
          className="h-full w-full object-cover"
          src="/film/loop.mp4"
          poster="/film/gang.jpg"
          width={960}
          height={540}
          muted
          loop
          playsInline
          preload="metadata"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          aria-label="A scene from Big Buck Bunny playing in a watch party"
        />

        <span className="absolute left-[var(--space-12)] top-[var(--space-12)] flex items-center gap-[var(--space-8)] rounded-[var(--radius-full)] bg-[color:var(--scrim-deep)] px-[var(--space-12)] py-[var(--space-6)] text-label-sm text-white">
          <span
            aria-hidden
            className="h-1.5 w-1.5 rounded-full bg-[color:var(--color-bg-danger)]"
          />
          {billboard.watching}
        </span>

        <FloatingReactions
          floating={floating}
          bundle={bundle}
          className="bottom-[72px] right-[var(--space-16)] top-[var(--space-16)]"
        />

        <div className="absolute bottom-[68px] left-[var(--space-12)] flex flex-col items-start gap-[var(--space-6)]">
          {billboard.chat.map((m) => (
            <p
              key={m.name}
              className="rounded-[var(--radius-md)] bg-[color:var(--scrim-deep)] px-[var(--space-12)] py-[var(--space-6)] text-body-sm text-white"
            >
              <strong className="mr-[var(--space-8)] font-semibold">
                {m.name}
              </strong>
              {m.body}
            </p>
          ))}
        </div>

        <div className="absolute inset-x-[var(--space-12)] bottom-[var(--space-12)] flex items-center gap-[var(--space-12)] rounded-[var(--radius-md)] bg-[color:var(--scrim-deep)] pr-[var(--space-12)] text-white">
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? "Pause the preview" : "Play the preview"}
            className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-md)] text-[20px]"
          >
            {playing ? <Pause /> : <Play />}
          </button>
          <span aria-hidden className="h-1 flex-1 overflow-hidden rounded-full bg-white/30">
            <span
              className="block h-full bg-[color:var(--color-bg-brand-hover)]"
              style={{ width: `${billboard.progress}%` }}
            />
          </span>
          <span className="font-numeric text-code tabular-nums">
            {billboard.elapsed} / {billboard.runtime}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-[var(--space-8)] pt-[var(--space-12)] sm:justify-end">
        <span className="mr-[var(--space-4)] text-label-md text-[color:var(--color-text-secondary)]">
          {HOME_COPY.tryReaction}
        </span>
        {billboard.reactions.map((emoji) => (
          <button
            key={emoji}
            type="button"
            aria-label={`React ${emoji}`}
            onClick={() => react(emoji)}
            className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-[color:var(--color-bg-subtle)] text-h2 transition duration-[var(--t-press)] hover:-rotate-12 hover:scale-110 active:scale-90"
          >
            {emoji}
          </button>
        ))}
      </div>

      <figcaption className="flex items-center gap-[var(--space-12)] px-[var(--space-8)] pb-[var(--space-4)] pt-[var(--space-12)]">
        <span aria-hidden className="flex">
          {billboard.people.map((p) => (
            <span
              key={p}
              className="-ml-2 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[color:var(--color-bg-surface)] bg-[color:var(--color-bg-muted)] text-label-sm text-[color:var(--color-text-primary)] first:ml-0"
            >
              {p[0]}
            </span>
          ))}
        </span>
        <span className="text-label-md text-[color:var(--color-text-primary)]">
          {billboard.roomName}
        </span>
      </figcaption>
    </figure>
  );
}
