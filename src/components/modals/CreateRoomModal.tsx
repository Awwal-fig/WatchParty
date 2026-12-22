"use client";

import { useState } from "react";
import { createRoom, type CreatedRoom } from "@/lib/api/client";
import { Modal } from "@/components/ui/Modal";
import { ModalButton } from "@/components/ui/ModalButton";
import { OptionCard } from "@/components/ui/OptionCard";
import { TextField } from "@/components/ui/TextField";

const NAMES = [
  "Snack Attack Cinema",
  "The Sofa Society",
  "Plot Twist Club",
  "Friday Feels",
  "No Spoilers Allowed",
  "Pyjama Premiere",
  "Butter Side Up",
  "One More Episode",
  "The Back Row",
  "Cry Together Club",
];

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
    <Modal icon={"\u{1F37F}"} open={open} onOpenChange={onOpenChange} title="Create a Room">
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
        <button
          type="button"
          onClick={() =>
            setRoomName((current) => {
              const rest = NAMES.filter((name) => name !== current);
              return rest[Math.floor(Math.random() * rest.length)];
            })
          }
          className="-mt-2 flex min-h-[44px] w-fit cursor-pointer items-center gap-2 self-start rounded-full bg-[color:var(--color-bg-subtle)] px-4 text-label-md text-[color:var(--color-text-primary)] transition duration-[var(--t-press)] hover:-rotate-2 active:scale-95"
        >
          <span aria-hidden>{"\u{1F3B2}"}</span>
          Surprise me with a name
        </button>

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
