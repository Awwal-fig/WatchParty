import Link from "next/link";
import { Logo } from "@/components/ui/Logo";

/** Only pages that exist. "How it works", "Privacy" and "Terms" were
 *  all linked here and all returned 404 — Next even prefetched them on
 *  every page load. Add the link back with the page. */
const LINKS = [{ href: "/help", label: "Help" }] as const;

/** Figma: Site/Footer 44:803 and Site/Footer Mobile 50:1617. */
export function SiteFooter() {
  return (
    <footer className="w-full border-t border-border">
      {/* Desktop: brand on the left, links on the right. */}
      <div className="hidden items-center justify-between px-20 py-8 md:flex">
        <div className="flex items-center gap-4">
          <Logo />
          <p className="text-sm text-muted">© 2026 WatchParty</p>
        </div>
        <nav aria-label="Footer" className="flex items-start gap-7">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-secondary transition-colors hover:text-white"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>

      {/* Mobile: stacked. */}
      <div className="flex flex-col items-start gap-4 px-5 pb-12 pt-7 md:hidden">
        <Logo size="sm" />
        <nav aria-label="Footer" className="flex flex-wrap items-start gap-5">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-secondary transition-colors hover:text-white"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <p className="text-[13px] text-muted">© 2026 WatchParty</p>
      </div>
    </footer>
  );
}
