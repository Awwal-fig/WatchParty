import { cn } from "@/lib/cn";

/** 4.4 Waiting for host — Figma 40:251.
 *  A card over the still picture while the host buffers or drops. */
export function WaitingForHost({ hostName }: { hostName: string }) {
  return (
    <div
      role="status"
      className="flex w-[520px] max-w-[calc(100vw-48px)] flex-col items-center gap-3 rounded-[20px] border border-white/15 bg-[rgba(11,11,18,0.72)] px-10 py-8 text-center backdrop-blur-[10px]"
    >
      <Spinner />
      <p className="text-2xl font-bold text-white">
        Waiting for {hostName}&apos;s connection…
      </p>
      <p className="text-sm text-white/80">The movie will carry on from here.</p>
    </div>
  );
}

/** The weak-but-not-lost case: a small banner instead of the card. */
export function WeakConnectionBanner({ hostName }: { hostName: string }) {
  return (
    <p className="flex items-center gap-2 rounded-full border border-[color:var(--color-glass-border)] bg-[color:var(--color-glass)] px-4 py-2.5 text-sm text-white backdrop-blur-[6px]">
      <span
        aria-hidden
        className="h-2 w-2 shrink-0 rounded-full bg-[color:var(--color-warning)]"
      />
      <span className="font-medium">
        {hostName}&apos;s connection is weak, so the picture is lower quality for
        now.
      </span>
    </p>
  );
}

function Spinner({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "block h-11 w-11 animate-spin rounded-full",
        "[background:conic-gradient(from_0deg,transparent_0deg,#8b6cff_140deg,#ff5c93_300deg,transparent_360deg)]",
        "[mask:radial-gradient(farthest-side,transparent_calc(100%-4px),#000_calc(100%-3px))]",
        "motion-reduce:animate-none",
        className,
      )}
    />
  );
}
