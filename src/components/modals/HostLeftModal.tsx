"use client";

import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { ModalButton } from "@/components/ui/ModalButton";

/** 4.5 Host has left — Figma 40:308.
 *  The room ends if the host does not come back within five minutes
 *  (build spec §2, host_left_at). */
export function HostLeftModal({
  open,
  onOpenChange,
  hostName,
  seconds = 5 * 60,
  onLeave,
  onExpired,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  hostName: string;
  seconds?: number;
  onLeave: () => void;
  onExpired?: () => void;
}) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={`${hostName} has left`}
      titlePosition="content"
      align="center"
    >
      <HostLeftBody
        hostName={hostName}
        seconds={seconds}
        onLeave={onLeave}
        onExpired={onExpired}
      />
    </Modal>
  );
}

/** Mounted with the dialog, so the deadline restarts each time it opens. */
function HostLeftBody({
  hostName,
  seconds,
  onLeave,
  onExpired,
}: {
  hostName: string;
  seconds: number;
  onLeave: () => void;
  onExpired?: () => void;
}) {
  const [left, setLeft] = useState(seconds);

  useEffect(() => {
    if (left <= 0) {
      onExpired?.();
      return;
    }
    const timer = window.setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [left, onExpired]);

  const minutes = Math.floor(left / 60);
  const secs = String(left % 60).padStart(2, "0");

  return (
    <>
      <div className="flex w-full flex-col items-center gap-3 text-center text-white">
        <p aria-hidden className="text-[52px] leading-none md:text-[64px]">
          🚶
        </p>
        <p aria-hidden className="text-[28px] font-bold leading-[1.2] md:text-4xl">
          {hostName} has left
        </p>
        <p className="text-sm">
          Waiting up to 5 minutes for them to come back.
        </p>
        <p
          aria-live="off"
          className="font-numeric text-5xl font-semibold tabular-nums text-white"
        >
          {minutes}:{secs}
        </p>
        <p className="text-xs text-white/85">
          If {hostName} doesn&apos;t return, the room ends, since only the host
          has the movie.
        </p>
      </div>

      <ModalButton variant="ghost" onClick={onLeave}>
        Leave Room
      </ModalButton>
    </>
  );
}
