"use client";

import { useState } from "react";
import { joinRoom, type JoinedRoom } from "@/lib/api/client";
import { Modal } from "@/components/ui/Modal";
import { ModalButton } from "@/components/ui/ModalButton";
import { TextField } from "@/components/ui/TextField";

/** 2.3 Enter your name — Figma 37:201. */
export function EnterNameModal({
  open,
  onOpenChange,
  code,
  roomName,
  hostName,
  onEntered,
  onRefused,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  code: string;
  roomName: string;
  hostName: string;
  onEntered: (joined: JoinedRoom) => void;
  /** The room stopped taking people while they were typing (screen 2.4). */
  onRefused: (reason: "full" | "locked" | "gone" | "removed") => void;
}) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function submit() {
    const trimmed = name.trim();
    if (!trimmed) return;

    setError(undefined);
    setBusy(true);
    const result = await joinRoom(code, trimmed);
    setBusy(false);

    if (result.ok) {
      onEntered(result.data);
      return;
    }

    switch (result.code) {
      case "name_taken":
        setError(result.message);
        return;
      case "full":
      case "locked":
      case "removed":
        onRefused(result.code);
        return;
      case "ended":
      case "not_found":
        onRefused("gone");
        return;
      default:
        setError(result.message);
    }
  }

  return (
    <Modal open={open} onOpenChange={onOpenChange} title="What should people call you?">
      <span className="flex items-center gap-2 self-start rounded-full bg-white/14 px-3 py-2 text-sm text-white">
        <span aria-hidden>🍿</span>
        <span className="font-medium">
          Joining {roomName} · hosted by {hostName}
        </span>
      </span>

      <div className="flex w-full flex-col gap-5 md:gap-8">
        <TextField
          label="Name"
          placeholder="Your name"
          maxLength={20}
          value={name}
          error={error}
          hint="This is how you'll appear in the chat."
          autoComplete="nickname"
          onChange={(event) => {
            setName(event.target.value);
            if (error) setError(undefined);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") submit();
          }}
        />
        <ModalButton onClick={submit} disabled={busy}>
          {busy ? "Joining…" : "Enter Room"}
        </ModalButton>
      </div>
    </Modal>
  );
}
