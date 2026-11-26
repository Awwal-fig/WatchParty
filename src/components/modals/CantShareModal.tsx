"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { ModalButton } from "@/components/ui/ModalButton";

/** 3.3 Can't share — Figma 38:340. One layout, two cases: a file this
 *  browser won't play, and a browser that can't share at all. */
export type CantShareReason =
  | { kind: "file"; format: string }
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
  const title = isFile ? "This file won't play here" : "Your browser can't share movies";
  // MKV is the common case and deserves naming: no browser plays it, so
  // "try another file" would be misleading advice.
  const body = isFile
    ? `No browser can play ${reason.format} files — it's the container, not your copy of the film. Convert it to MP4 and it will work. That takes a few minutes and doesn't lose quality.`
    : "Use the latest Chrome or Edge to host.";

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
  onChooseAnother,
}: {
  isFile: boolean;
  title: string;
  body: string;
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
              <strong>Keep original video track</strong>. This repackages the
              film instead of re-encoding it, so it finishes in under a
              minute rather than taking hours.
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
