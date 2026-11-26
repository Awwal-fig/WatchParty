"use client";

import { Modal } from "@/components/ui/Modal";
import { ModalButton } from "@/components/ui/ModalButton";

/** 6.6 Offline — Figma 40:954. The same layout carries
 *  "Something went wrong" / "Refresh the page and try again." */
export function OfflineModal({
  open,
  onOpenChange,
  variant = "offline",
  onRetry,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  variant?: "offline" | "error";
  onRetry: () => void;
}) {
  const offline = variant === "offline";
  const title = offline ? "You're offline" : "Something went wrong";
  const body = offline
    ? "Connect to the internet to join a room."
    : "Refresh the page and try again.";

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      titlePosition="content"
      align="center"
    >
      <div className="flex w-full flex-col items-center gap-3 text-center text-white">
        <p aria-hidden className="text-[52px] leading-none md:text-[64px]">
          {offline ? "📡" : "⚠️"}
        </p>
        <p aria-hidden className="text-[28px] font-bold leading-[1.2] md:text-4xl">
          {title}
        </p>
        <p className="text-base leading-6">{body}</p>
      </div>

      <ModalButton onClick={onRetry}>Try Again</ModalButton>
    </Modal>
  );
}
