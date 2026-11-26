"use client";

import { Modal } from "@/components/ui/Modal";
import { ModalButton } from "@/components/ui/ModalButton";

/** 2.4 Can't join — Figma 37:289. One layout, four cases (build spec §9.2). */
export type CantJoinReason = "full" | "locked" | "gone" | "removed";

const CASES: Record<
  CantJoinReason,
  { emoji: string; title: string; body: (host: string) => string }
> = {
  full: {
    emoji: "🚪",
    title: "This room is full",
    body: (host) => `Private rooms hold up to 10 people. Ask ${host} to make space.`,
  },
  locked: {
    emoji: "🔒",
    title: "The host has locked this room",
    body: () => "New people can't join right now.",
  },
  gone: {
    emoji: "🕰️",
    title: "This room doesn't exist anymore",
    body: () => "Rooms close after 24 hours with no activity.",
  },
  removed: {
    emoji: "🚫",
    title: "You can't rejoin this room",
    body: () => "The host removed you from this room.",
  },
};

export function CantJoinModal({
  open,
  onOpenChange,
  reason,
  hostName = "the host",
  onBackHome,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reason: CantJoinReason;
  hostName?: string;
  onBackHome: () => void;
}) {
  const content = CASES[reason];

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={content.title}
      titlePosition="content"
      align="center"
    >
      <div className="flex w-full flex-col items-center gap-3 text-center text-white">
        <p aria-hidden className="text-[52px] leading-none md:text-[64px]">
          {content.emoji}
        </p>
        <p aria-hidden className="text-[28px] font-bold leading-[1.2] md:text-4xl">
          {content.title}
        </p>
        <p className="text-base leading-6">{content.body(hostName)}</p>
      </div>

      <ModalButton onClick={onBackHome}>Back to Home</ModalButton>
    </Modal>
  );
}
