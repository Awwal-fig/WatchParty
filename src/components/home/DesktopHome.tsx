"use client";

import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";
import { FeatureChips } from "./FeatureChips";
import { NowShowingPill } from "./NowShowingPill";
import { SceneBackdrop } from "./SceneBackdrop";
import { SceneIndicator } from "./SceneIndicator";
import { HOME_COPY, SCENES } from "./scenes";

/** 1.0 Home — Figma 43:812 (Popcorn), 43:851 (Cinema), 43:890 (Poster wall).
 *  Frame 1280 × 832. */
export function DesktopHome({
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
    <div className="relative hidden min-h-[832px] w-full overflow-hidden bg-bg md:block">
      {SCENES.map((s, index) => (
        <SceneBackdrop
          key={s.id}
          image={s.image}
          shade={s.shade}
          blur={s.blur}
          priority={index === 0}
          active={index === scene}
          glowClassName="left-[90px] top-5 h-[620px] w-[1100px]"
        />
      ))}

      {/* 3D space — decorative props that sit behind the headline. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <span className="absolute left-[106px] top-[79px] block rotate-[20.67deg] text-[150px] leading-[1.3] drop-shadow-[0_10px_24px_rgba(0,0,0,0.45)]">
          🥤
        </span>
        <span className="absolute left-[1035px] top-[222px] block -rotate-[20.77deg] text-[128px] leading-[1.3] drop-shadow-[0_10px_24px_rgba(0,0,0,0.45)]">
          🍿
        </span>
      </div>

      <header className="absolute inset-x-0 top-7 z-10 flex items-start justify-between px-12">
        <Logo className="mt-2" />
        <nav
          aria-label="Main"
          className="flex items-center gap-7 rounded-full border border-white/18 bg-[color:var(--color-glass)] py-1.5 pl-6 pr-1.5 backdrop-blur-[8px]"
        >
          <Link
            href="/help"
            className="font-semibold text-white/85 transition-colors hover:text-white"
          >
            {HOME_COPY.help}
          </Link>
          <button
            type="button"
            onClick={onJoin}
            className="rounded-full border border-white/25 bg-[rgba(11,11,18,0.5)] px-[18px] py-2.5 text-[15px] font-semibold text-white backdrop-blur-[8px] transition-colors hover:bg-[rgba(11,11,18,0.75)]"
          >
            {HOME_COPY.joinWithCode}
          </button>
        </nav>
      </header>

      <main className="relative z-[1] flex min-h-[832px] flex-col items-center px-16 pb-10 pt-[124px]">
        <h1 className="flex flex-col items-center gap-2 text-center">
          <span className="flex items-center gap-4">
            <span className="text-gradient-headline font-display text-[96px] leading-[1.15] tracking-[-2.88px] drop-shadow-[0_6px_24px_rgba(0,0,0,0.55)]">
              {HOME_COPY.headlineRowOne}
            </span>
            <NowShowingPill />
            <span className="text-gradient-headline font-display text-[96px] leading-[1.15] tracking-[-2.88px] drop-shadow-[0_6px_24px_rgba(0,0,0,0.55)]">
              {HOME_COPY.headlineRowTwo}
            </span>
          </span>
          <span className="text-gradient-headline font-display max-w-[771px] text-[96px] leading-[0.963] tracking-[-2.88px] drop-shadow-[0_6px_24px_rgba(0,0,0,0.55)]">
            {HOME_COPY.headlineRest}
          </span>
        </h1>

        <p className="mt-[22px] max-w-[660px] text-center text-xl font-medium leading-[30px] text-white/90 drop-shadow-[0_2px_12px_rgba(0,0,0,0.6)]">
          {HOME_COPY.sub}
        </p>

        <div className="mt-8 flex items-center gap-4">
          <Button onClick={onCreate}>{HOME_COPY.createRoom}</Button>
          <Button onClick={onJoin} variant="secondary">
            {HOME_COPY.joinWithCode}
          </Button>
        </div>

        <FeatureChips className="mt-[27px]" />

        <SceneIndicator
          active={scene}
          onSelect={onSceneChange}
          className="mt-auto pt-12"
        />
      </main>
    </div>
  );
}
