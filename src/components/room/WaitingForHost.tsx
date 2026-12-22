import { cn } from "@/lib/cn";

/** 4.4 Waiting for host — Figma 40:251.
 *  A card over the still picture while the host buffers or drops. */
export function WaitingForHost({ hostName }: { hostName: string }) {
  return (
    <div
      role="status"
      className="flex w-[520px] max-w-[calc(100vw-48px)] flex-col items-center gap-3 rounded-[28px] border border-[color:var(--color-border-default)] bg-[color:var(--color-bg-surface)] px-10 py-8 text-center"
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
    <p className="flex items-center gap-2 rounded-full border border-[color:var(--color-panel-line)] bg-[color:var(--color-panel)] px-4 py-2.5 text-sm text-white">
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
        "block h-11 w-11 animate-spin rounded-full border-4 border-[color:var(--color-bg-muted)] border-t-[color:var(--color-amber-300)] motion-reduce:animate-none",
        className,
      )}
    />
  );
}
