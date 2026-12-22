"use client";

import { useState } from "react";
import { Modal, ModalNote } from "@/components/ui/Modal";
import { ModalButton } from "@/components/ui/ModalButton";
import { TextField } from "@/components/ui/TextField";
import { previewRoom, type RoomPreview } from "@/lib/api/client";
import { formatCodeInput, normaliseCode } from "@/lib/roomCode";
import { useMediaQuery } from "@/lib/useMediaQuery";

/** 2.1 Join a room — Figma 37:31; wrong-code state 2.1b — Figma 37:115. */
export function JoinRoomModal({
  open,
  onOpenChange,
  onFound,
  onRefused,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The code matched an open room. */
  onFound: (code: string, preview: RoomPreview) => void;
  /** The room exists but won't take them (screen 2.4). */
  onRefused: (reason: "full" | "locked" | "gone") => void;
}) {
  const isCompact = useMediaQuery("(max-width: 767px)");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const WRONG_CODE = "That code doesn't match any room. Check it and try again.";

  async function submit() {
    const digits = normaliseCode(code);
    if (digits.length < 6) {
      setError(WRONG_CODE);
      return;
    }

    setError(undefined);
    setBusy(true);
    const result = await previewRoom(digits);
    setBusy(false);

    if (!result.ok) {
      setError(result.code === "rate_limited" ? result.message : WRONG_CODE);
      return;
    }

    const preview = result.data;
    if (!preview.exists || preview.status === "ended") {
      setError(WRONG_CODE);
      return;
    }

    if (preview.full) return onRefused("full");
    if (preview.locked) return onRefused("locked");

    onFound(digits, preview);
  }

  return (
    <Modal icon={"\u{1F39F}"}
      open={open}
      onOpenChange={onOpenChange}
      title="Join a Room"
      footer={
        <ModalNote>Don&apos;t have a code? Ask the host to send you one.</ModalNote>
      }
    >
      <TextField
        label="Room Code"
        value={code}
        error={error}
        inputMode="numeric"
        autoComplete="one-time-code"
        placeholder={
          isCompact ? "e.g. 154-772" : "Enter the 6-character code, e.g. 154-772"
        }
        onChange={(event) => {
          setCode(formatCodeInput(event.target.value));
          if (error) setError(undefined);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") submit();
        }}
      />
      <ModalButton onClick={submit} disabled={busy}>
        {busy ? "Checking…" : "Join"}
      </ModalButton>
    </Modal>
  );
}
