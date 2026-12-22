import Image from "next/image";
import { Logo } from "@/components/ui/Logo";

/** Figma: Player/Top bar 36:82 — logo, room name, viewer count,
 *  People button. */
export function PlayerTopBar({
  roomName,
  watching,
  onPeople,
}: {
  roomName: string;
  watching: string;
  onPeople?: () => void;
}) {
  return (
    <div className="flex h-12 w-full items-center justify-between">
      <div className="flex items-center gap-4">
        <Logo />
        <span aria-hidden className="h-6 w-px bg-[color:var(--color-bg-surface)]/30" />
        <p className="text-base font-semibold text-white">{roomName}</p>
        <p className="text-sm text-secondary">{watching}</p>
      </div>
      <button
        type="button"
        onClick={onPeople}
        className="flex items-center gap-2 rounded-full border border-[color:var(--color-panel-line)] bg-[color:var(--color-panel)] px-4 py-2.5 transition hover:bg-[rgba(11,11,18,0.75)]"
      >
        <Image src="/ui/people.svg" alt="" width={20} height={20} />
        <span className="text-sm font-semibold text-white">People</span>
      </button>
    </div>
  );
}
