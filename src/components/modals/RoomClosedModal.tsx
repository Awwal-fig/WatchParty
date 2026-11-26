"use client";

import { Modal } from "@/components/ui/Modal";
import { ModalButton } from "@/components/ui/ModalButton";

/** 6.3 Room ended — Figma 40:792 — and 6.3b Removed — Figma 40:873.
 *  Both appear over the home page, since the room is gone. */
export type ClosedReason = "ended" | "host-left" | "removed";

const CASES: Record<
  ClosedReason,
  { emoji: string; title: string; body: (host: string) => string }
> = {
  ended: {
    emoji: "👋",
    title: "The room has ended",
    body: (host) => `${host} ended the room. Thanks for watching.`,
  },
  "host-left": {
    emoji: "👋",
    title: "The room has ended",
    body: (host) => `${host} left and didn't come back.`,
  },
  removed: {
    emoji: "🚫",
    title: "You were removed from the room",
    body: () => "The host removed you from this room.",
  },
};

export function RoomClosedModal({
  open,
  onOpenChange,
  reason,
  hostName,
  onBackHome,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reason: ClosedReason;
  hostName: string;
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
