"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import type { Diagnosis } from "@/lib/video-probe";
import { ModalButton } from "@/components/ui/ModalButton";

/** 3.3 Can't share — Figma 38:340. One layout, two cases: a file this
 *  browser won't play, and a browser that can't share at all. */
export type CantShareReason =
  | { kind: "file"; diagnosis: Diagnosis }
  | { kind: "browser" };

export function CantShareModal({
  open,
  onOpenChange,
  reason,
  onChooseAnother,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reason: CantShareReason;
  onChooseAnother: () => void;
}) {
  const isFile = reason.kind === "file";
  const diagnosis = reason.kind === "file" ? reason.diagnosis : undefined;

  // The title names the actual problem. "This file won't play here" was
  // true of every failure and told nobody anything: a film whose sound
  // is AC3 plays perfectly and is silent, which is a different problem
  // with a different fix.
  const title = !isFile
    ? "Your browser can't share movies"
    : diagnosis?.verdict === "audio-codec"
      ? "This film would play silently"
      : diagnosis?.verdict === "video-codec"
        ? "This film needs converting"
        : "This file won't play here";

  const body = diagnosis?.message ?? "Use the latest Chrome or Edge to host.";

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      titlePosition="content"
      align="center"
    >
      <CantShareBody
        isFile={isFile}
        title={title}
        body={body}
        repackageable={diagnosis?.repackageable ?? false}
        onChooseAnother={onChooseAnother}
      />
    </Modal>
  );
}

/** Mounted only while the modal is open, so the steps collapse again on
 *  the next open. */
function CantShareBody({
  isFile,
  title,
  body,
  repackageable,
  onChooseAnother,
}: {
  isFile: boolean;
  title: string;
  body: string;
  /** The streams inside are fine and only the wrapper is wrong, so the
   *  conversion is a repackage: seconds, not an afternoon. */
  repackageable: boolean;
  onChooseAnother: () => void;
}) {
  const [showSteps, setShowSteps] = useState(false);

  return (
    <>
      <div className="flex w-full flex-col items-center gap-3 text-center text-white">
        <p aria-hidden className="text-[52px] leading-none md:text-[64px]">
          🎞️
        </p>
        <p aria-hidden className="text-[28px] font-bold leading-[1.2] md:text-4xl">
          {title}
        </p>
        <p className="text-base leading-6">{body}</p>

        {showSteps ? (
          <ol className="mt-1 w-full list-decimal space-y-1 rounded-2xl bg-white/12 p-4 text-left text-sm leading-5 text-white">
            <li>Open VLC.</li>
            <li>
              Choose <strong>File → Convert / Stream</strong> and drop the
              film in.
            </li>
            <li>
              Choose the profile <strong>Video – H.264 + MP3 (MP4)</strong>.
            </li>
            <li>
              Click <strong>Customise</strong>, and under the video tab tick{" "}
              <strong>Keep original video track</strong>.{" "}
              {repackageable
                ? "This film's picture is already in a format browsers play, so this repackages it instead of re-encoding — under a minute, and no quality lost."
                : "Leave this unticked if the picture itself needs converting; it will take considerably longer."}
            </li>
            <li>
              <strong>Save as File</strong>, then choose the new .mp4 here.
            </li>
          </ol>
        ) : null}
      </div>

      <div className="flex w-full flex-col gap-3">
        {isFile && !showSteps ? (
          <ModalButton onClick={() => setShowSteps(true)}>
            How to Convert It
          </ModalButton>
        ) : null}
        <ModalButton
          variant={isFile ? "ghost" : "primary"}
          onClick={onChooseAnother}
        >
          Choose Another File
        </ModalButton>
      </div>
    </>
  );
}
