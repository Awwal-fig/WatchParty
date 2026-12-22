"use client";

import { useRef, useState } from "react";
import { Modal, ModalNote } from "@/components/ui/Modal";
import { ModalButton } from "@/components/ui/ModalButton";
import { cn } from "@/lib/cn";
import { keepChosenFile } from "@/lib/handoff";
import {
  type ChosenMovie,
  formatDuration,
  formatSize,
  inspectMovie,
  UnplayableFileError,
} from "@/lib/movie";
import { type Diagnosis, recordProbe } from "@/lib/video-probe";

/** 3.1 Choose the movie — Figma 38:64.
 *  3.1b Movie selected — Figma 38:149. Same modal, two states. */
export function ChooseMovieModal({
  open,
  onOpenChange,
  movie,
  onPicked,
  onCleared,
  onUseMovie,
  onUnplayable,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  movie?: ChosenMovie;
  onPicked: (movie: ChosenMovie) => void;
  onCleared: () => void;
  onUseMovie: () => void;
  /** Hand off to 3.3 with what is actually wrong, and the file
   *  itself, so it can be repackaged without asking for it again. */
  onUnplayable: (diagnosis: Diagnosis, file: File) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [reading, setReading] = useState(false);

  async function take(file: File | undefined) {
    if (!file) return;
    setReading(true);
    try {
      const movie = await inspectMovie(file);
      // Recorded for the files that work as well as the ones that do
      // not: without the ones that work there is no denominator, and
      // "80% of failures are MKV" says nothing about how often anyone
      // actually hits a failure.
      recordProbe(movie.diagnosis, file.size);
      // The room needs the file itself to capture from, not just its
      // details.
      keepChosenFile(file, movie.url);
      onPicked(movie);
    } catch (cause) {
      // The probe knows why; anything else is a surprise and says so.
      const diagnosis =
        cause instanceof UnplayableFileError
          ? cause.diagnosis
          : ({
              container: "unknown",
              verdict: "unreadable",
              repackageable: false,
              message:
                "Something went wrong reading that file. Try another, or convert it to MP4.",
            } as const);

      recordProbe(diagnosis, file.size);
      onUnplayable(diagnosis, file);
    } finally {
      setReading(false);
    }
  }

  return (
    <Modal icon={"\u{1F3AC}"}
      open={open}
      onOpenChange={onOpenChange}
      title="Choose the Movie"
      footer={
        <ModalNote>
          {movie
            ? "Plug in your laptop and keep this tab open while you share."
            : "Your file stays on your laptop. Only the live stream is shared."}
        </ModalNote>
      }
    >
      <input
        ref={inputRef}
        type="file"
        accept="video/*"
        className="sr-only"
        onChange={(event) => take(event.target.files?.[0])}
      />

      {movie ? (
        <>
          <div className="flex h-[100px] w-full items-center gap-4 rounded-[20px] border border-[color:var(--color-border-default)] bg-[color:var(--color-bg-surface)] p-4">
            <div className="h-16 w-28 shrink-0 overflow-hidden rounded-[var(--radius-xl)] bg-[color:var(--color-bg-muted)]">
              {movie.thumbnail ? (
                // A frame from the host's own file, not a packaged asset.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={movie.thumbnail}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : null}
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <p className="truncate text-base font-semibold text-[color:var(--color-text-primary)]">
                {movie.title}
              </p>
              <p className="text-sm text-[color:var(--color-text-secondary)]">
                {formatDuration(movie.durationSec)}, {formatSize(movie.sizeBytes)},{" "}
                {movie.format}
              </p>
              <span className="w-fit rounded-full bg-[color:var(--color-bg-success-subtle)] px-2 py-0.5 text-xs font-semibold text-[color:var(--color-text-success)]">
                Ready to share
              </span>
            </div>
          </div>

          <div className="flex w-full flex-col gap-3">
            <ModalButton onClick={onUseMovie}>Use This Movie</ModalButton>
            <ModalButton
              variant="ghost"
              onClick={() => {
                onCleared();
                inputRef.current?.click();
              }}
            >
              Choose Another
            </ModalButton>
          </div>
        </>
      ) : (
        <>
          <p className="w-full text-base leading-6 text-white">
            Pick a movie from your laptop. Everyone in the room will watch it live
            from you.
          </p>

          <div
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              take(event.dataTransfer.files?.[0]);
            }}
            className={cn(
              "flex w-full flex-col items-center gap-3 rounded-[20px] border-[1.5px] border-dashed px-6 py-8 transition-colors",
              dragging
                ? "border-white bg-[color:var(--color-bg-surface)]/20"
                : "border-white/60 bg-[color:var(--color-bg-surface)]/10",
            )}
          >
            <p className="text-lg font-semibold text-white">Drag a movie here</p>
            <p className="text-sm text-white/80">or</p>
            <button
              type="button"
              disabled={reading}
              onClick={() => inputRef.current?.click()}
              className="flex h-12 w-[200px] items-center justify-center rounded-[var(--radius-xl)] border border-[color:var(--color-border-default)] bg-[color:var(--color-neutral-0)] px-5 py-3 text-base font-semibold text-[color:var(--color-neutral-950)] transition active:scale-95 disabled:opacity-60"
            >
              {reading ? "Reading…" : "Choose a File"}
            </button>
            <p className="text-xs text-white/80">MP4 works best.</p>
          </div>
        </>
      )}
    </Modal>
  );
}
