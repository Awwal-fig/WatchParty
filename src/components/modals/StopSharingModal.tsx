"use client";

import { Modal } from "@/components/ui/Modal";
import { ModalButton } from "@/components/ui/ModalButton";

/** 4.7b Stop sharing — confirm — Figma 40:1035. */
export function StopSharingModal({
  open,
  onOpenChange,
  onStop,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onStop: () => void;
}) {
  return (
    <Modal icon={"\u{270B}"}
      open={open}
      onOpenChange={onOpenChange}
      title="Stop sharing?"
      titlePosition="content"
      align="center"
    >
      <div className="flex w-full flex-col items-center gap-3 text-center text-white">
        <p aria-hidden className="text-[52px] leading-none md:text-[64px]">
          ⏹️
        </p>
        <p aria-hidden className="text-[28px] font-bold leading-[1.2] md:text-4xl">
          Stop sharing?
        </p>
        <p className="text-base leading-6">
          The movie stops for everyone in the room.
        </p>
      </div>

      <div className="flex w-full flex-col gap-3">
        <ModalButton variant="danger" onClick={onStop}>
          Stop Sharing
        </ModalButton>
        <ModalButton variant="ghost" onClick={() => onOpenChange(false)}>
          Keep Sharing
        </ModalButton>
      </div>
    </Modal>
  );
}
