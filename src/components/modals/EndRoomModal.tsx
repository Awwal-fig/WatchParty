"use client";

import { Modal } from "@/components/ui/Modal";
import { ModalButton } from "@/components/ui/ModalButton";

/** 6.2 End room — Figma 40:674. */
export function EndRoomModal({
  open,
  onOpenChange,
  onEnd,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEnd: () => void;
}) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="End this room for everyone?"
      titlePosition="content"
      align="center"
    >
      <div className="flex w-full flex-col items-center gap-3 text-center text-white">
        <p aria-hidden className="text-[52px] leading-none md:text-[64px]">
          ⚠️
        </p>
        <p aria-hidden className="text-[28px] font-bold leading-[1.2] md:text-4xl">
          End this room for everyone?
        </p>
        <p className="text-base leading-6">
          The movie stops, everyone leaves, and the chat is deleted.
        </p>
      </div>

      <div className="flex w-full flex-col gap-3">
        <ModalButton variant="danger" onClick={onEnd}>
          End Room
        </ModalButton>
        <ModalButton variant="ghost" onClick={() => onOpenChange(false)}>
          Keep Watching
        </ModalButton>
      </div>
    </Modal>
  );
}
