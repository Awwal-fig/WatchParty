"use client";

import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/cn";

/** The marketing-page nav (Figma 45:818): the current page's link takes the
 *  Twilight Glow gradient. */
export function SiteNav({ current }: { current?: "how-it-works" | "help" }) {
  return (
    <header className="flex w-full items-center justify-between px-5 pt-3 md:px-12 md:pt-9">
      <Link href="/" aria-label="WatchParty home" className="md:hidden">
        <span className="font-display text-[21.84px] text-text">📺WatchParty</span>
      </Link>
      <Link href="/" aria-label="WatchParty home" className="hidden md:block">
        <span className="font-display text-[28px] text-text">📺WatchParty</span>
      </Link>

      {/* Desktop: the full pill. */}
      <nav
        aria-label="Main"
        className="hidden items-center gap-7 rounded-full border border-white/18 bg-[color:var(--color-glass)] py-1.5 pl-6 pr-1.5 md:flex"
      >
        <NavLink href="/help" active={current === "help"}>
          Help
        </NavLink>
        <Link
          href="/?join"
          className="rounded-full border border-white/25 bg-[rgba(11,11,18,0.5)] px-[18px] py-2.5 text-[15px] font-semibold text-white transition-colors hover:bg-[rgba(11,11,18,0.75)]"
        >
          Join with a code
        </Link>
      </nav>

      {/* Mobile: the menu button from the home frames. */}
      <Link
        href="/?join"
        aria-label="Join with a code"
        className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-[color:var(--color-glass)] md:hidden"
      >
        <Image src="/home/menu.svg" alt="" width={20} height={20} />
      </Link>
    </header>
  );
}

function NavLink({
  href,
  active,
  children,
}: {
  href: string;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "font-semibold transition-colors",
        active
          ? "bg-[image:var(--grad-twilight-glow)] bg-clip-text text-transparent"
          : "text-white/85 hover:text-white",
      )}
    >
      {children}
    </Link>
  );
}
