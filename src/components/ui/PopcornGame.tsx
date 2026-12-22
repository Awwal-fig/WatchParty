"use client";

import { type CSSProperties, useRef, useState } from "react";
import { SoundOff, SoundOn } from "./icons";
import { Confetti, Sticker } from "./fun";

type Kernel = { id: number; x: number; spin: number };

const RANKS = [
  { at: 0, label: "Tap the bucket" },
  { at: 1, label: "Warming up" },
  { at: 10, label: "Butter fingers" },
  { at: 25, label: "Snack captain" },
  { at: 50, label: "Popcorn legend" },
];

/** Something to do with your hands while the room fills up. Local only:
 *  nothing is sent to anyone. */
export function PopcornGame() {
  const [count, setCount] = useState(0);
  const [kernels, setKernels] = useState<Kernel[]>([]);
  const [sound, setSound] = useState(true);
  const next = useRef(0);
  const audio = useRef<AudioContext | null>(null);

  const pop = () => {
    const ctx = (audio.current ??= new AudioContext());
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(320 + Math.random() * 420, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(90, ctx.currentTime + 0.09);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.1);
  };

  const tap = () => {
    if (sound) pop();
    const id = next.current++;
    setCount((n) => n + 1);
    setKernels((k) => [
      ...k.slice(-20),
      {
        id,
        x: Math.round(Math.random() * 200 - 100),
        spin: Math.round(Math.random() * 720 - 360),
      },
    ]);
    window.setTimeout(
      () => setKernels((k) => k.filter((one) => one.id !== id)),
      900,
    );
  };

  const rank = [...RANKS].reverse().find((r) => count >= r.at)!.label;

  return (
    <div className="relative flex flex-col items-center gap-[var(--space-12)] py-[var(--space-16)] text-center">
      {count > 0 && count % 25 === 0 ? <Confetti key={count} /> : null}

      <button
        type="button"
        aria-label={sound ? "Mute the popping" : "Turn on the popping"}
        aria-pressed={!sound}
        onClick={() => setSound((on) => !on)}
        className="absolute right-[var(--space-8)] top-[var(--space-8)] flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-[color:var(--color-bg-subtle)] text-[20px] text-[color:var(--color-text-primary)]"
      >
        {sound ? <SoundOn /> : <SoundOff />}
      </button>

      <Sticker tone="amber">{rank}</Sticker>

      <div className="relative mt-[var(--space-32)]">
        {kernels.map((k) => (
          <span
            key={k.id}
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-0 -ml-4 animate-[kernel_900ms_ease-out_forwards] text-[32px] motion-reduce:hidden"
            style={
              { "--x": `${k.x}px`, "--spin": `${k.spin}deg` } as CSSProperties
            }
          >
            {"\u{1F37F}"}
          </span>
        ))}
        <button
          type="button"
          aria-label="Pop some popcorn"
          onClick={tap}
          className="relative flex h-28 w-28 cursor-pointer items-center justify-center rounded-full bg-[color:var(--color-bg-subtle)] text-[64px] transition duration-[var(--t-press)] hover:rotate-6 hover:scale-105 active:-rotate-6 active:scale-90"
        >
          {"\u{1F37F}"}
        </button>
      </div>

      <p
        aria-live="polite"
        className="font-numeric text-h2 tabular-nums text-[color:var(--color-text-primary)]"
      >
        {count} popped
      </p>
    </div>
  );
}
