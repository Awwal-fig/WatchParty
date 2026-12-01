"use client";

import Image from "next/image";
import { Button } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";
import { FeatureChips } from "./FeatureChips";
import { NowShowingPill } from "./NowShowingPill";
import { SceneBackdrop } from "./SceneBackdrop";
import { SceneIndicator } from "./SceneIndicator";
import { HOME_COPY, MOBILE_SHADE, SCENES } from "./scenes";

/** M1.0 Home (Mobile) — Figma 46:840. Frame 390 × 844.
 *  The status bar (46:827) and home indicator (46:838) are mockup chrome and
 *  are not built; safe-area insets stand in for them. */
export function MobileHome({
  scene,
  onSceneChange,
  onCreate,
  onJoin,
}: {
  scene: number;
  onSceneChange: (index: number) => void;
  onCreate: () => void;
  onJoin: () => void;
}) {
  return (
    <div className="relative min-h-viewport w-full overflow-hidden bg-bg md:hidden">
      {SCENES.map((s, index) => (
        <SceneBackdrop
          key={s.id}
          image={s.image}
          /* The mobile frame uses its own, slightly heavier shade. */
          shade={index === 0 ? MOBILE_SHADE : s.shade}
          blur={s.blur}
          priority={index === 0}
          active={index === scene}
          glowClassName="-left-[65px] top-[60px] h-[560px] w-[520px]"
        />
      ))}

      {/* Decorative props. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <span className="absolute -left-[3px] top-[71px] block rotate-[18deg] text-[56px] leading-none drop-shadow-[0_8px_20px_rgba(0,0,0,0.45)]">
          🥤
        </span>
        <span className="absolute left-[300px] top-[48px] block -rotate-[18deg] text-[56px] leading-none drop-shadow-[0_8px_20px_rgba(0,0,0,0.45)]">
          🍿
        </span>
      </div>

      <div className="relative z-[1] flex min-h-viewport flex-col px-5 pb-[calc(env(safe-area-inset-bottom)+22px)] pt-[max(env(safe-area-inset-top),12px)]">
        <header className="flex items-center justify-between">
          <Logo size="sm" />
          <button
            type="button"
            aria-label="Open menu"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-[color:var(--color-glass)]"
          >
            <Image src="/home/menu.svg" alt="" width={20} height={20} />
          </button>
        </header>

        <h1 className="mt-[100px] flex flex-col items-center gap-1.5 text-center">
          <span className="flex items-center gap-2.5">
            <span className="text-gradient-headline font-display text-[40px] leading-[1.18] drop-shadow-[0_5px_18px_rgba(0,0,0,0.55)]">
              {HOME_COPY.headlineRowOne}
            </span>
            <NowShowingPill size="mobile" />
          </span>
          <span className="text-gradient-headline font-display text-[40px] leading-[1.18] drop-shadow-[0_5px_18px_rgba(0,0,0,0.55)]">
            {HOME_COPY.headlineMobileRest}
          </span>
        </h1>

        <p className="mx-auto mt-[22px] max-w-[330px] text-center text-base font-medium leading-6 text-white/90 drop-shadow-[0_2px_10px_rgba(0,0,0,0.6)]">
          {HOME_COPY.subMobile}
        </p>

        <div className="mt-7 flex flex-col gap-3">
          <Button onClick={onCreate} fullWidth>
            {HOME_COPY.createRoom}
          </Button>
          <Button onClick={onJoin} variant="secondary" fullWidth>
            {HOME_COPY.joinWithCode}
          </Button>
        </div>

        <FeatureChips size="mobile" className="mt-5" />

        <SceneIndicator
          active={scene}
          onSelect={onSceneChange}
          className="mx-auto mt-auto pt-8"
        />
      </div>
    </div>
  );
}
