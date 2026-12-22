"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { ModalButton } from "@/components/ui/ModalButton";
import { cn } from "@/lib/cn";

/** 5.5 Report — Figma 40:599. */
const REASONS = [
  "Spam",
  "Harassment or hate",
  "Sexual content",
  "Something else",
] as const;

export function ReportModal({
  open,
  onOpenChange,
  name,
  onSend,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  name: string;
  onSend: (reason: string, details: string) => void;
}) {
  return (
    <Modal icon={"\u{1F6A9}"} open={open} onOpenChange={onOpenChange} title={`Report ${name}`}>
      <ReportBody name={name} onSend={onSend} />
    </Modal>
  );
}

/** Mounted with the dialog, so the form clears between reports. */
function ReportBody({
  name,
  onSend,
}: {
  name: string;
  onSend: (reason: string, details: string) => void;
}) {
  const [reason, setReason] = useState<string>();
  const [details, setDetails] = useState("");

  return (
    <>
      <p className="w-full text-base leading-6 text-white">
        Tell us what&apos;s wrong. {name} won&apos;t know who reported them.
      </p>

      <fieldset className="flex w-full flex-col gap-3">
        <legend className="sr-only">Why are you reporting {name}?</legend>
        {REASONS.map((option) => (
          <label
            key={option}
            className={cn(
              "flex cursor-pointer items-center gap-3 rounded-[var(--radius-xl)] bg-[color:var(--color-bg-surface)] px-4 py-3.5",
              reason === option ? "border-2 border-[color:var(--color-border-brand)]" : "border border-[color:var(--color-border-default)]",
            )}
          >
            <input
              type="radio"
              name="report-reason"
              value={option}
              checked={reason === option}
              onChange={() => setReason(option)}
              className="sr-only"
            />
            <span
              aria-hidden
              className={cn(
                "flex h-5 w-5 shrink-0 items-center justify-center rounded-full",
                reason === option
                  ? "bg-[color:var(--color-bg-brand-hover)]"
                  : "border border-[color:var(--color-border-brand)] bg-[color:var(--color-bg-surface)]",
              )}
            >
              {reason === option ? (
                <span className="h-2 w-2 rounded-full bg-white" />
              ) : null}
            </span>
            <span className="text-sm text-[color:var(--color-text-primary)]">{option}</span>
          </label>
        ))}
      </fieldset>

      <div className="flex w-full flex-col gap-1.5">
        <label
          htmlFor="report-details"
          className="text-sm font-semibold leading-5 text-text"
        >
          Add details (optional)
        </label>
        <input
          id="report-details"
          value={details}
          onChange={(event) => setDetails(event.target.value)}
          placeholder="What happened?"
          maxLength={500}
          className="h-14 w-full rounded-[var(--radius-xl)] border border-[color:var(--color-border-default)] bg-[color:var(--color-bg-surface)] px-4 text-base text-[color:var(--color-text-primary)] placeholder:text-[color:var(--color-text-tertiary)]"
        />
      </div>

      <ModalButton
        disabled={!reason}
        onClick={() => reason && onSend(reason, details.trim())}
      >
        Send Report
      </ModalButton>
    </>
  );
}
