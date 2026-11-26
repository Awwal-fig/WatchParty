"use client";

import { useState } from "react";
import { createRoom, type CreatedRoom } from "@/lib/api/client";
import { Modal } from "@/components/ui/Modal";
import { ModalButton } from "@/components/ui/ModalButton";
import { OptionCard } from "@/components/ui/OptionCard";
import { TextField } from "@/components/ui/TextField";

/** 1.2 Create a room — Figma 31:822 (card 31:840). */
export function CreateRoomModal({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (created: CreatedRoom & { hostName: string }) => void;
}) {
  const [hostName, setHostName] = useState("");
  const [roomName, setRoomName] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function submit() {
    const name = hostName.trim();
    if (!name) {
      setError("Add your name so people know who's hosting.");
      return;
    }

    setError(undefined);
    setBusy(true);

    const result = await createRoom({
      name: roomName.trim() || "Friday Night Movie",
      displayName: name,
    });

    setBusy(false);

    if (!result.ok) {
      setError(result.message);
      return;
    }

    onCreated({ ...result.data, hostName: name });
  }

  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Create a Room">
      <div className="flex w-full flex-col gap-4">
        <TextField
          label="Name"
          placeholder="What should people call you?"
          maxLength={20}
          value={hostName}
          error={error}
          autoComplete="nickname"
          onChange={(event) => {
            setHostName(event.target.value);
            if (error) setError(undefined);
          }}
        />
        <TextField
          label="Room Name (Optional)"
          placeholder="Friday Night Movie"
          maxLength={40}
          value={roomName}
          onChange={(event) => setRoomName(event.target.value)}
        />

        <fieldset className="flex w-full flex-col gap-1.5">
          <legend className="pb-1.5 text-sm font-semibold leading-5 text-text">
            Room Type
          </legend>
          <div className="flex flex-col gap-1.5 md:flex-row">
            <OptionCard
              name="room-type"
              title="Private Room"
              description="Private. People join with a code. Anyone in the room can play and pause."
              value="10 People"
              valueLabel="Accommodate up to"
              selected
            />
            <OptionCard
              name="room-type"
              title="Public Room"
              description="Public. Anyone with the link can join. Only you control the movie."
              value="50 People"
              valueLabel="Accommodate up to"
              badge="Coming Soon"
              disabled
            />
          </div>
        </fieldset>
      </div>

      <ModalButton onClick={submit} disabled={busy}>
        {busy ? "Creating…" : "Create Room"}
      </ModalButton>
    </Modal>
  );
}
