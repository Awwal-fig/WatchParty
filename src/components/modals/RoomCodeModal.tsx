"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Modal, ModalNote } from "@/components/ui/Modal";
import { ModalButton } from "@/components/ui/ModalButton";

function formatCode(code: string) {
  return `${code.slice(0, 3)}-${code.slice(3)}`;
}

/** 1.3 Room code / invite — Figma 33:895 (card 33:910). */
export function RoomCodeModal({
  open,
  onOpenChange,
  code,
  onChooseMovie,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  code: string;
  onChooseMovie: () => void;
}) {
  const [copied, setCopied] = useState<string>();

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(undefined), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const pretty = formatCode(code);
  const link =
    typeof window === "undefined" ? `/r/${code}` : `${window.location.origin}/r/${code}`;
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(
    `Join my movie night on WatchParty 🎬 Room code: ${pretty}. Open ${link} and enter the code.`,
  )}`;

  async function copy(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
    } catch {
      setCopied(undefined);
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Room Code"
      titlePosition="content"
      align="center"
      footer={
        <ModalNote>
          Only you can see this. You can make a new code any time.
        </ModalNote>
      }
    >
      <div className="relative flex w-full flex-col items-center gap-4">
        <div className="flex flex-col items-center gap-2 text-center">
          <p aria-hidden className="text-[28px] font-bold leading-[1.2] text-white md:text-4xl">
            Room Code
          </p>
          <p className="max-w-[220px] text-[10px] leading-normal text-white">
            Share this code with the people you want to invite.
          </p>
        </div>

        <p className="flex h-[84px] w-[298px] max-w-full items-center justify-center rounded-lg border border-[#e0e3ea] bg-white/45 px-3 py-2 text-center text-[40px] font-bold text-white md:text-5xl">
          {pretty.split("").join(" ")}
        </p>

        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => copy(pretty, "Code copied")}
            className="flex items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold leading-5 text-bg transition hover:bg-white/90"
          >
            Copy Code
            <Image src="/ui/copy.svg" alt="" width={20} height={20} />
          </button>
          <a
            href={whatsapp}
            target="_blank"
            rel="noreferrer noopener"
            aria-label="Share on WhatsApp"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#e0e3ea] bg-white transition hover:bg-white/90"
          >
            <Image src="/ui/whatsapp.svg" alt="" width={20} height={20} />
          </a>
          <button
            type="button"
            onClick={() => copy(link, "Link copied")}
            aria-label="Copy link"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#e0e3ea] bg-white transition hover:bg-white/90"
          >
            <Image src="/ui/share.svg" alt="" width={20} height={20} />
          </button>
        </div>

        <p
          aria-live="polite"
          className="pointer-events-none absolute inset-x-0 -bottom-6 text-center text-xs font-medium text-white"
        >
          {copied ?? ""}
        </p>
      </div>

      <ModalButton onClick={onChooseMovie}>Choose Movie</ModalButton>
    </Modal>
  );
}
