"use client";

import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { ModalButton } from "@/components/ui/ModalButton";

/** M1.0b Hosting needs a laptop — Figma 46:889.
 *  Shown instead of Create a room when the visitor is on a phone. */
export function HostingNeedsLaptopSheet({
  open,
  onOpenChange,
  onJoinWithCode,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onJoinWithCode: () => void;
}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Hosting works on a laptop for now"
      titlePosition="content"
      align="center"
    >
      <div className="flex w-full flex-col items-center gap-2.5 text-center text-white">
        <p aria-hidden className="text-[52px] leading-none">
          💻
        </p>
        <p aria-hidden className="text-[28px] font-bold leading-[1.2]">
          Hosting works on a laptop for now
        </p>
        <p className="text-base leading-6">
          Open WatchParty in Chrome or Edge on a laptop to share a movie. You can
          still join rooms from your phone.
        </p>
      </div>

      <div className="flex w-full flex-col gap-3">
        <ModalButton onClick={onJoinWithCode}>Join with a Code</ModalButton>
        <ModalButton
          variant="ghost"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(window.location.origin);
              setCopied(true);
            } catch {
              setCopied(false);
            }
          }}
        >
          {copied ? "Link copied" : "Copy Link for My Laptop"}
        </ModalButton>
      </div>
    </Modal>
  );
}
