"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import * as Icon from "@/components/ui/icons";
import { Logo } from "@/components/ui/Logo";
import { cn } from "@/lib/cn";

const item =
  "group flex min-h-[44px] w-full cursor-pointer items-center gap-[var(--space-12)] rounded-[var(--radius-full)] px-[var(--space-16)] text-label-lg transition-colors duration-[var(--t-hover)] ease-[var(--ease)] hover:bg-[color:var(--color-bg-surface)] hover:text-[color:var(--color-text-primary)]";
const on =
  "bg-[color:var(--color-bg-surface)] text-[color:var(--color-text-primary)]";
const wiggle =
  "inline-block text-[20px] transition-transform duration-[var(--t-hover)] group-hover:-rotate-12 group-hover:scale-110";

/** The frame around every page outside a room: a rail on a laptop, a
 *  floating bar on a phone. Without handlers, the two actions link home
 *  and open there. */
export function AppShell({
  current,
  onCreate,
  onJoin,
  children,
}: {
  current?: "home" | "help";
  onCreate?: () => void;
  onJoin?: () => void;
  children: ReactNode;
}) {
  const action = (
    handler: (() => void) | undefined,
    href: string,
    className: string,
    body: ReactNode,
  ) =>
    handler ? (
      <button type="button" onClick={handler} className={className}>
        {body}
      </button>
    ) : (
      <Link href={href} className={className}>
        {body}
      </Link>
    );

  const dockItem =
    "flex min-h-[48px] cursor-pointer items-center justify-center rounded-[var(--radius-full)] px-[var(--space-16)] text-label-lg";

  return (
    <div className="min-h-viewport bg-canvas lg:grid lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="hidden lg:block">
        <nav
          aria-label="Main"
          className="sticky top-0 flex h-dvh flex-col gap-[var(--space-4)] px-[var(--space-12)] py-[var(--space-20)] text-[color:var(--color-text-tertiary)]"
        >
          <div className="mb-[var(--space-16)] px-[var(--space-16)]">
            <Logo />
          </div>
          <Link
            href="/"
            aria-current={current === "home" ? "page" : undefined}
            className={cn(item, current === "home" && on)}
          >
            <span className={wiggle}><Icon.Home /></span>
            Home
          </Link>
          {action(onJoin, "/?join", item, <><span className={wiggle}><Icon.Enter /></span>Join with a code</>)}
          <Link
            href="/help"
            aria-current={current === "help" ? "page" : undefined}
            className={cn(item, current === "help" && on)}
          >
            <span className={wiggle}><Icon.Question /></span>
            Help
          </Link>
          <div className="mt-[var(--space-16)]">
            {onCreate ? (
              <Button size="lg" fullWidth onClick={onCreate}>
                <Icon.Plus /> Create a room
              </Button>
            ) : (
              action(undefined, "/?create", cn(dockItem, "w-full bg-[color:var(--color-bg-brand)] text-[color:var(--color-text-on-brand)]"), "Create a room")
            )}
          </div>
        </nav>
      </aside>

      <div className="mx-auto w-full max-w-[1208px] px-4 pb-[128px] pt-[var(--space-16)] sm:px-6 lg:pb-[var(--space-48)] lg:pt-[var(--space-32)]">
        <div className="mb-[var(--space-16)] lg:hidden">
          <Logo />
        </div>
        {children}
      </div>

      <nav
        aria-label="Main"
        className="fixed inset-x-[var(--space-12)] bottom-[max(var(--space-12),env(safe-area-inset-bottom))] z-20 mx-auto flex max-w-[480px] items-center justify-between gap-[var(--space-4)] rounded-[var(--radius-full)] border border-[color:var(--color-border-default)] bg-[color:var(--color-bg-surface)] p-[var(--space-6)] lg:hidden"
      >
        <Link
          href={current === "help" ? "/" : "/help"}
          aria-label={current === "help" ? "Home" : "Help"}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-[22px] text-[color:var(--color-text-secondary)]"
        >
          {current === "help" ? <Icon.Home /> : <Icon.Question />}
        </Link>
        {action(onJoin, "/?join", cn(dockItem, "text-[color:var(--color-text-brand)]"), "Join with a code")}
        {action(onCreate, "/?create", cn(dockItem, "bg-[color:var(--color-bg-brand)] text-[color:var(--color-text-on-brand)]"), "Create a room")}
      </nav>
    </div>
  );
}
