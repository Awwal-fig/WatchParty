import Image from "next/image";
import Link from "next/link";

/** Figma: Mobile/Room top bar 47:970. */
export function MobileRoomTopBar({
  title,
  subtitle,
  onPeople,
}: {
  title: string;
  subtitle: string;
  onPeople?: () => void;
}) {
  return (
    <div className="flex h-14 w-full items-center gap-2.5 pl-3 pr-4">
      <Link href="/" aria-label="Leave the room" className="shrink-0">
        <Image src="/ui/back.svg" alt="" width={26} height={26} />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-px">
        <p className="truncate text-base font-bold text-white">{title}</p>
        <p className="truncate text-xs text-secondary">{subtitle}</p>
      </div>
      <button
        type="button"
        onClick={onPeople}
        aria-label="People"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-bg-surface)]/10 transition hover:bg-[color:var(--color-bg-surface)]/20"
      >
        <Image src="/ui/people.svg" alt="" width={20} height={20} />
      </button>
    </div>
  );
}
