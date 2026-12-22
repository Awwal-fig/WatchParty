"use client";

import * as Dialog from "@radix-ui/react-dialog";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** The user's modal format (build spec §11, reference frame 31:822).
 *  Backdrop #000 at 70%; card 516px, radius 24, a raised surface, padding 33/25/33/24.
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
  /** One emoji on a tilted badge, to say what kind of moment this is. */
  icon,
  footer,
  children,
  className,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  titlePosition?: "header" | "content";
  align?: "start" | "center";
  icon?: string;
  footer?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const inHeader = titlePosition === "header";

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-[color:var(--scrim-deep)] data-[state=open]:animate-[fade-in_180ms_ease-out]" />
        <Dialog.Content
          className={cn(
            "fixed z-50 max-h-[92dvh] overflow-y-auto border border-[color:var(--color-border-default)] bg-[color:var(--color-bg-surface)] text-[color:var(--color-text-primary)]",
            // Bottom sheet below 768px
            "inset-x-0 bottom-0 flex flex-col gap-5 rounded-t-[28px] px-6 pb-12 pt-2.5",
            "data-[state=open]:animate-[sheet-up_240ms_cubic-bezier(0.22,1,0.36,1)]",
            // Centred card from 768px
            "md:inset-x-auto md:bottom-auto md:left-1/2 md:top-1/2 md:w-[516px] md:-translate-x-1/2 md:-translate-y-1/2",
            "md:gap-6 md:rounded-[28px] md:p-7",
            "md:data-[state=open]:animate-[modal-in_200ms_ease-out]",
            className,
          )}
        >
          {/* Drag handle — sheet only. */}
          <div aria-hidden className="flex justify-center md:hidden">
            <span className="h-[5px] w-10 rounded-[3px] bg-[color:var(--color-bg-muted)]" />
          </div>

          <header
            className={cn(
              "flex w-full items-center gap-4",
              inHeader || icon ? "justify-between" : "justify-end",
              inHeader && icon && "flex-wrap",
            )}
          >
            {!inHeader && icon ? (
              <>
                <span aria-hidden className="w-10 md:w-12" />
                <span
                aria-hidden
                className="flex h-16 w-16 shrink-0 -rotate-6 items-center justify-center rounded-[20px] bg-[color:var(--color-bg-subtle)] text-[32px]"
              >
                {icon}
              </span>
              </>
            ) : null}
            {inHeader && icon ? (
              <div className="order-first basis-full">
                <span
                aria-hidden
                className="flex h-14 w-16 shrink-0 -rotate-6 items-center justify-center rounded-[20px] bg-[color:var(--color-bg-subtle)] text-[32px]"
              >
                {icon}
              </span>
              </div>
            ) : null}
            {inHeader ? (
              <Dialog.Title className="min-w-0 flex-1 text-h1 text-[color:var(--color-text-primary)]">
                {title}
              </Dialog.Title>
            ) : null}
            <Dialog.Close
              aria-label="Close"
              className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-full)] bg-[color:var(--color-bg-subtle)] text-[color:var(--color-icon-primary)] transition-colors duration-[var(--t-hover)] ease-[var(--ease)] hover:bg-[color:var(--color-bg-muted)] md:h-12 md:w-12"
            >
              <svg
                viewBox="0 0 24 24"
                aria-hidden
                focusable="false"
                className="h-5 w-5 fill-current md:h-6 md:w-6"
              >
                <path d="M6.4 19L5 17.6L10.6 12L5 6.4L6.4 5L12 10.6L17.6 5L19 6.4L13.4 12L19 17.6L17.6 19L12 13.4L6.4 19Z" />
              </svg>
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
