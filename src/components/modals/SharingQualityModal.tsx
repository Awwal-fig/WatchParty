"use client";

import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { ModalButton } from "@/components/ui/ModalButton";
import { OptionCard } from "@/components/ui/OptionCard";
import {
  classify,
  type ConnectionResult,
  measureUpload,
  QUALITY_COPY,
  type Quality,
  STATUS_COPY,
} from "@/lib/speedtest";

const ORDER: Quality[] = ["data_saver", "standard", "hd"];

const FORCED: Record<ConnectionResult["status"], number> = {
  great: 8.4,
  ok: 3.1,
  slow: 0.8,
};

/** Mounted only while the modal is open, so the check re-runs each time it
 *  is opened and needs no reset. */
function QualityBody({
  force,
  onContinue,
}: {
  force?: ConnectionResult["status"];
  onContinue: (quality: Quality) => void;
}) {
  const [result, setResult] = useState<ConnectionResult>();
  const [quality, setQuality] = useState<Quality>();

  useEffect(() => {
    let live = true;
    const run = force ? Promise.resolve(FORCED[force]) : measureUpload();

    run.then((mbps) => {
      if (!live) return;
      const next = classify(mbps);
      setResult(next);
      setQuality(next.suggested);
    });

    return () => {
      live = false;
    };
  }, [force]);

  const status = result ? STATUS_COPY[result.status] : undefined;

  return (
    <>
      <div className="flex min-h-[100px] w-full items-center gap-3 rounded-[20px] border border-[color:var(--color-border-default)] bg-[color:var(--color-bg-surface)] p-4">
        <span
          aria-hidden
          className="h-3 w-3 shrink-0 rounded-full"
          style={{ backgroundColor: status?.dot ?? "#a9a8bd" }}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5" aria-live="polite">
          <p className="text-base font-semibold text-[color:var(--color-text-primary)]">
            {status?.title ?? "Checking your connection…"}
          </p>
          <p className="text-xs text-[color:var(--color-text-secondary)]">
            {result && status
              ? status.detail(result.uploadMbps)
              : "This takes a second."}
          </p>
        </div>
      </div>

      <fieldset className="flex w-full flex-col gap-1.5">
        <legend className="pb-1.5 text-sm font-semibold leading-5 text-text">
          Choose quality
        </legend>
        <div className="flex gap-1.5">
          {ORDER.map((key) => (
            <OptionCard
              key={key}
              size="sm"
              name="sharing-quality"
              title={QUALITY_COPY[key].title}
              description={QUALITY_COPY[key].description}
              value={QUALITY_COPY[key].value}
              selected={quality === key}
              onSelect={() => setQuality(key)}
            />
          ))}
        </div>
      </fieldset>

      <p className="w-full text-xs leading-[18px] text-white">
        Sharing a 2-hour movie in Standard uses about 1–2 GB of your data.
      </p>

      <ModalButton
        disabled={!quality}
        onClick={() => quality && onContinue(quality)}
      >
        Continue
      </ModalButton>
    </>
  );
}

/** 3.2 Connection & quality check — Figma 38:238. */
export function SharingQualityModal({
  open,
  onOpenChange,
  onContinue,
  /** Forces a connection result, for reviewing the three states. */
  force,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onContinue: (quality: Quality) => void;
  force?: ConnectionResult["status"];
}) {
  return (
    <Modal icon={"\u{1F4F6}"} open={open} onOpenChange={onOpenChange} title="Sharing Quality">
      <QualityBody force={force} onContinue={onContinue} />
    </Modal>
  );
}
