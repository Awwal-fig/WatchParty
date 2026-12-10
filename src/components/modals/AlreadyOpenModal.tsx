"use client";

import { Modal } from "@/components/ui/Modal";
import { ModalButton } from "@/components/ui/ModalButton";

/** Shown to a tab that asked for a room another tab of the same browser
 *  is already in, and to the tab that handed it over. Two tabs cannot
 *  share one place in a room — see useOneTab. */
export function AlreadyOpenModal({
  open,
  onOpenChange,
  /** True for the tab that gave the room up, rather than the one that
   *  arrived second: it already had the room, so it is told where it
   *  went rather than offered it. */
  handedOver = false,
  busy = false,
  onWatchHere,
  onBackHome,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  handedOver?: boolean;
  busy?: boolean;
  onWatchHere: () => void;
  onBackHome: () => void;
}) {
  const title = handedOver
    ? "You're watching in another tab"
    : "This room is open in another tab";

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
          🪟
        </p>
        <p aria-hidden className="text-[28px] font-bold leading-[1.2] md:text-4xl">
          {title}
        </p>
        <p className="text-base leading-6">
          {handedOver
            ? "The room moved to the tab you just opened. Bring it back here if you'd rather watch in this one."
            : "A room can only be open in one tab at a time. Opening it twice would drop you out of the first one — and stop the movie for everyone, if you're the one sharing it."}
        </p>
      </div>

      <ModalButton onClick={onWatchHere} disabled={busy}>
        {busy ? "Moving…" : "Watch in this tab"}
      </ModalButton>
      <button
        type="button"
        onClick={onBackHome}
        className="text-sm font-medium text-white/70 underline-offset-4 hover:underline"
      >
        Back to Home
      </button>
    </Modal>
  );
}
