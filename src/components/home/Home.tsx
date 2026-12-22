"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Sticker } from "@/components/ui/fun";
import { PopcornGame } from "@/components/ui/PopcornGame";
import { AppShell } from "@/components/site/AppShell";
import { cn } from "@/lib/cn";
import { Billboard } from "./Billboard";
import { HOME_COPY } from "./home-copy";
import { Tile } from "./Tile";

const { tiles } = HOME_COPY;

function Still({
  src,
  className,
  children,
}: {
  src: string;
  className: string;
  children?: ReactNode;
}) {
  return (
    <span className={cn("relative block", className)}>
      <Image
        src={src}
        alt=""
        fill
        sizes="(min-width: 1280px) 360px, (min-width: 640px) 45vw, 92vw"
        className="object-cover transition-transform duration-[400ms] ease-[var(--ease)] group-hover:scale-[1.04] motion-reduce:transform-none motion-reduce:transition-none"
      />
      {children}
    </span>
  );
}

/** The home page: one big picture, then a wall of tiles. Colour, type and buttons are Paddi's.
 */
export function Home({
  onCreate,
  onJoin,
}: {
  onCreate: () => void;
  onJoin: () => void;
}) {
  return (
    <AppShell current="home" onCreate={onCreate} onJoin={onJoin}>
        <main>
          <header className="mb-[var(--space-32)] flex flex-col gap-[var(--space-24)] xl:flex-row xl:items-end xl:justify-between">
            <div>
              <Sticker className="mb-[var(--space-16)]">{HOME_COPY.sticker}</Sticker>
              <h1 className="max-w-[16ch] text-m-display-md text-[color:var(--color-text-primary)] sm:text-display-lg">
                {HOME_COPY.headline}
              </h1>
              <p className="mt-[var(--space-12)] max-w-[54ch] text-body-lg text-[color:var(--color-text-tertiary)]">
                {HOME_COPY.standfirst}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-[var(--space-12)]">
              <Button size="lg" onClick={onCreate}>
                {HOME_COPY.createRoom}
              </Button>
              <Button size="lg" variant="secondary" onClick={onJoin}>
                {HOME_COPY.joinWithCode}
              </Button>
            </div>
          </header>

          <Billboard />

          <div className="mt-[var(--space-16)] gap-[var(--space-16)] sm:columns-2 xl:columns-3">
            <Tile
              {...tiles.create}
              onClick={onCreate}
              media={<Still src="/film/burrow.jpg" className="aspect-[4/5]" />}
            />
            <Tile
              {...tiles.chat}
              media={
                <Still src="/film/bunny.jpg" className="aspect-[4/3]">
                  <span className="absolute bottom-[var(--space-12)] left-[var(--space-12)] rounded-[var(--radius-md)] bg-[color:var(--scrim-deep)] px-[var(--space-12)] py-[var(--space-6)] text-body-sm text-white">
                    <strong className="mr-[var(--space-8)] font-semibold">
                      {tiles.chat.message.name}
                    </strong>
                    {tiles.chat.message.body}
                  </span>
                </Still>
              }
            />
            <Tile
              {...tiles.join}
              onClick={onJoin}
              media={
                <span className="flex aspect-[16/11] items-center justify-center gap-[var(--space-8)] px-[var(--space-16)]">
                  {["4", "8", "2", "", "", ""].map((d, i) => (
                    <span
                      key={i}
                      aria-hidden
                      className={cn(
                        "font-numeric flex aspect-[3/4] w-full max-w-[44px] items-center justify-center rounded-[var(--radius-md)] border text-h2 text-[color:var(--color-text-primary)]",
                        i === 3
                          ? "border-2 border-[color:var(--color-border-focus)]"
                          : "border-[color:var(--color-border-default)] bg-[color:var(--color-bg-surface)]",
                      )}
                    >
                      {d}
                    </span>
                  ))}
                </span>
              }
            />
            <Tile
              {...tiles.reactions}
              media={
                <Still src="/film/glide.jpg" className="aspect-square">
                  <span
                    aria-hidden
                    className="absolute inset-x-0 bottom-[var(--space-12)] mx-auto flex w-fit gap-[var(--space-16)] rounded-[var(--radius-full)] bg-[color:var(--scrim-deep)] px-[var(--space-20)] py-[var(--space-8)] text-h2"
                  >
                    {HOME_COPY.billboard.reactions.map((r) => (
                      <span key={r}>{r}</span>
                    ))}
                  </span>
                </Still>
              }
            />
            <section
              aria-label="Popcorn game"
              className="mb-[var(--space-16)] block break-inside-avoid rounded-[20px] border border-[color:var(--color-border-subtle)] bg-[color:var(--color-bg-surface)] p-[var(--space-8)]"
            >
              <PopcornGame />
            </section>
            <Tile
              {...tiles.sound}
              media={<Still src="/film/forest.jpg" className="aspect-[4/3]" />}
            />
            <Tile
              {...tiles.sync}
              media={<Still src="/film/meadow.jpg" className="aspect-[4/3]" />}
            />
          </div>

          <section className="mt-[var(--space-64)]">
            <h2 className="text-m-h1 text-[color:var(--color-text-primary)] sm:text-h1">
              {HOME_COPY.needTitle}
            </h2>
            <div className="mt-[var(--space-24)] grid gap-[var(--space-16)] md:grid-cols-2">
              {HOME_COPY.need.map((col) => (
                <div
                  key={col.who}
                  className="rounded-[20px] border border-[color:var(--color-border-subtle)] bg-[color:var(--color-bg-surface)] p-[var(--space-24)]"
                >
                  <h3 className="text-h3 text-[color:var(--color-text-primary)]">
                    {col.who}
                  </h3>
                  <ul className="mt-[var(--space-12)] flex flex-col gap-[var(--space-8)] text-body-md text-[color:var(--color-text-secondary)]">
                    {col.points.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        </main>

        <footer className="mt-[var(--space-48)] max-w-[68ch] text-body-sm text-[color:var(--color-text-tertiary)]">
          <p>{HOME_COPY.footer}</p>
          <p className="mt-[var(--space-8)]">{HOME_COPY.credit}</p>
        </footer>
    </AppShell>
  );
}
