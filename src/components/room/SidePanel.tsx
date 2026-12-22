import type { ReactNode } from "react";

/** The right-hand panel over the player, shared by Live chat (39:399) and
 *  People & settings (40:473): 380 × 720, surface-raised, radius 20. */
export function SidePanel({
  title,
  onClose,
  children,
  footer,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <aside
      aria-label={title}
      className="pointer-events-auto flex h-[720px] max-h-[calc(100dvh-112px)] w-[380px] max-w-[calc(100vw-32px)] flex-col overflow-hidden rounded-[28px] border border-[color:var(--color-border-default)] bg-[color:var(--color-bg-surface)]"
    >
      <header className="flex w-full shrink-0 items-center justify-between px-5 py-4">
        <h2 className="text-xl font-bold text-white">{title}</h2>
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-[color:var(--color-bg-subtle)] transition hover:bg-[color:var(--color-bg-muted)] active:scale-95"
        >
          <span aria-hidden className="text-xl leading-none text-white">×</span>
        </button>
      </header>

      {children}

      {footer}
    </aside>
  );
}
