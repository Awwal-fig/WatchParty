"use client";

import * as Dialog from "@radix-ui/react-dialog";
import Image from "next/image";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** The user's modal format (build spec §11, reference frame 31:822).
 *  Backdrop #000 at 70%; card 516px, radius 24, --grad-modal, padding 33/25/33/24.
 *  Below 768px the same modal becomes a bottom sheet with a drag handle
 *  (build spec §10), keeping the copy and fields. */
export function Modal({
  open,
  onOpenChange,
  title,
  /** "header" puts the title beside the close button; "content" centres it
   *  above the body, leaving a close-only header (frames 33:910, 37:359). */
  titlePosition = "header",
  align = "start",
  footer,
  children,
  className,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  titlePosition?: "header" | "content";
  align?: "start" | "center";
  footer?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const inHeader = titlePosition === "header";

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/70 data-[state=open]:animate-[fade-in_180ms_ease-out]" />
        <Dialog.Content
          className={cn(
            "fixed z-50 max-h-[92dvh] overflow-y-auto bg-[image:var(--grad-modal)] text-white",
            // Bottom sheet below 768px
            "inset-x-0 bottom-0 flex flex-col gap-5 rounded-t-[28px] px-6 pb-12 pt-2.5",
            "data-[state=open]:animate-[sheet-up_240ms_cubic-bezier(0.22,1,0.36,1)]",
            // Centred card from 768px
            "md:inset-x-auto md:bottom-auto md:left-1/2 md:top-1/2 md:w-[516px] md:-translate-x-1/2 md:-translate-y-1/2",
            "md:gap-6 md:rounded-3xl md:py-[33px] md:pl-[25px] md:pr-6",
            "md:data-[state=open]:animate-[modal-in_200ms_ease-out]",
            className,
          )}
        >
          {/* Drag handle — sheet only. */}
          <div aria-hidden className="flex justify-center md:hidden">
            <span className="h-[5px] w-10 rounded-[3px] bg-white/50" />
          </div>

          <header
            className={cn(
              "flex w-full items-center gap-4",
              inHeader ? "justify-between" : "justify-end",
            )}
          >
            {inHeader ? (
              <Dialog.Title className="min-w-0 flex-1 text-[28px] font-bold leading-tight text-white md:text-4xl">
                {title}
              </Dialog.Title>
            ) : null}
            <Dialog.Close
              aria-label="Close"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white transition-opacity hover:opacity-90 md:h-12 md:w-12"
            >
              <Image
                src="/ui/close.svg"
                alt=""
                width={24}
                height={24}
                className="h-5 w-5 md:h-6 md:w-6"
              />
            </Dialog.Close>
          </header>

          <div
            className={cn(
              "flex w-full flex-col gap-5 md:gap-8",
              align === "center" && "items-center",
            )}
          >
            {inHeader ? null : (
              <Dialog.Title className="sr-only">{title}</Dialog.Title>
            )}
            {children}
          </div>

          {footer}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Small print under a modal's content. */
export function ModalNote({ children }: { children: ReactNode }) {
  return <p className="w-full text-center text-xs text-white">{children}</p>;
}
