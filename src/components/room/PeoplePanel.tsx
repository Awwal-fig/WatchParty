"use client";

import { useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { ModalButton } from "@/components/ui/ModalButton";
import { Switch } from "@/components/ui/Switch";
import { cn } from "@/lib/cn";
import type { Person } from "./room-data";
import { SidePanel } from "./SidePanel";

/** Who may pause and skip (build spec §2, control_mode). */
export type ControlMode = "everyone" | "host_only" | "selected";

const MODES: { value: ControlMode; label: string }[] = [
  { value: "everyone", label: "Everyone" },
  { value: "host_only", label: "Only me" },
  { value: "selected", label: "Choose people" },
];

function statusLine(person: Person, canControl: boolean) {
  if (person.status === "host") return "Hosting";
  const base =
    person.status === "watching"
      ? "Watching"
      : person.status === "ready"
        ? "Ready"
        : "Loading…";
  return canControl ? base : `${base}, controls off`;
}

/** 6.1 People & room settings — Figma 40:425 (panel 40:473).
 *  6.1b Who can control — Figma 41:671, shown in the same panel. */
export function PeoplePanel({
  people,
  isHost,
  youId,
  roomCode,
  locked,
  controlMode,
  allowed,
  onClose,
  onLockedChange,
  onNewCode,
  onControlModeChange,
  onAllowedChange,
  onEndRoom,
  onOpenPerson,
}: {
  people: Person[];
  isHost: boolean;
  youId: string;
  roomCode: string;
  locked: boolean;
  controlMode: ControlMode;
  /** Person ids allowed to control while the mode is "selected". */
  allowed: string[];
  onClose: () => void;
  onLockedChange: (locked: boolean) => void;
  onNewCode: () => void;
  onControlModeChange: (mode: ControlMode) => void;
  onAllowedChange: (ids: string[]) => void;
  onEndRoom: () => void;
  onOpenPerson: (person: Person) => void;
}) {
  const [view, setView] = useState<"list" | "control">("list");

  if (view === "control") {
    return (
      <SidePanel
        title={`People (${people.length})`}
        onClose={onClose}
        footer={
          <div className="w-full shrink-0 p-5">
            <ModalButton onClick={() => setView("list")}>Save</ModalButton>
          </div>
        }
      >
        <div className="flex w-full shrink-0 flex-col gap-3 px-5 pb-3">
          <h3 className="text-sm font-bold text-white">Who can pause and skip?</h3>

          <div className="flex w-full overflow-hidden rounded-lg bg-surface">
            {MODES.map((mode) => (
              <button
                key={mode.value}
                type="button"
                aria-pressed={controlMode === mode.value}
                onClick={() => onControlModeChange(mode.value)}
                className={cn(
                  "flex-1 px-3 py-2.5 text-[13px] font-semibold transition",
                  controlMode === mode.value
                    ? "bg-[color:var(--color-bg-brand)] text-[color:var(--color-text-on-brand)]"
                    : "text-secondary hover:text-white",
                )}
              >
                {mode.label}
              </button>
            ))}
          </div>

          <p className="text-xs leading-[18px] text-secondary">
            People without controls can still watch, chat and react. Only you can
            change this.
          </p>
        </div>

        <div className="flex w-full shrink-0 items-center justify-between border-t border-border px-5 py-2.5">
          <span className="text-xs text-muted">Person</span>
          <span className="text-xs text-muted">Can pause &amp; skip</span>
        </div>

        <ul className="flex min-h-0 flex-1 list-none flex-col gap-1 overflow-y-auto px-3 pb-4">
          {people.map((person) => {
            const isYou = person.id === youId;
            const on =
              controlMode === "everyone" ||
              person.status === "host" ||
              (controlMode === "selected" && allowed.includes(person.id));

            return (
              <li key={person.id} className="flex items-center gap-3 px-2 py-2.5">
                <Avatar initials={person.initials} />
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <p className="truncate text-[15px] font-semibold text-white">
                    {person.name}
                    {isYou ? " (you)" : ""}
                  </p>
                  <p
                    className={cn(
                      "truncate text-[13px]",
                      on ? "text-secondary" : "text-[color:var(--color-amber-300)]",
                    )}
                  >
                    {statusLine(person, on)}
                  </p>
                </div>

                {person.status === "host" ? (
                  <span className="rounded-full bg-[color:var(--color-amber-300)] px-2.5 py-0.5 text-xs font-semibold text-[color:var(--color-neutral-950)]">
                    Always
                  </span>
                ) : (
                  <Switch
                    checked={on}
                    label={`Let ${person.name} pause and skip`}
                    onCheckedChange={(next) =>
                      onAllowedChange(
                        next
                          ? [...allowed, person.id]
                          : allowed.filter((id) => id !== person.id),
                      )
                    }
                  />
                )}
              </li>
            );
          })}
        </ul>
      </SidePanel>
    );
  }

  return (
    <SidePanel
      title={`People (${people.length})`}
      onClose={onClose}
      footer={
        isHost ? (
          <div className="w-full shrink-0 p-5">
            <ModalButton variant="danger" onClick={onEndRoom}>
              End Room
            </ModalButton>
          </div>
        ) : null
      }
    >
      <ul className="flex w-full shrink-0 list-none flex-col gap-1 px-3">
        {people.map((person) => (
          <li key={person.id} className="flex items-center gap-3 px-2 py-2.5">
            <Avatar initials={person.initials} />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <p className="truncate text-[15px] font-semibold text-white">
                {person.name}
                {person.id === youId ? " (you)" : ""}
              </p>
              <p className="truncate text-[13px] text-secondary">
                {statusLine(person, true)}
              </p>
            </div>
            {person.id === youId ? null : (
              <button
                type="button"
                aria-label={`Actions for ${person.name}`}
                onClick={() => onOpenPerson(person)}
                className="px-1 text-base font-bold text-secondary transition hover:text-white"
              >
                •••
              </button>
            )}
          </li>
        ))}
      </ul>

      {isHost ? (
        <>
          <div aria-hidden className="mt-3 h-px w-full shrink-0 bg-border" />

          <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-5 pt-4">
            <h3 className="text-sm font-bold text-secondary">Room settings</h3>

            <button
              type="button"
              onClick={() => setView("control")}
              className="flex w-full items-center gap-3 py-3 text-left"
            >
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-[15px] font-semibold text-white">
                  Who can control
                </span>
                <span className="text-[13px] text-secondary">
                  {controlMode === "everyone"
                    ? "Everyone can pause and skip."
                    : controlMode === "host_only"
                      ? "Only you can pause and skip."
                      : "Only the people you choose."}
                </span>
              </span>
              <span aria-hidden className="shrink-0 text-secondary">
                ›
              </span>
            </button>

            <div className="flex w-full items-center gap-3 py-3">
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p className="text-[15px] font-semibold text-white">Lock room</p>
                <p className="text-[13px] text-secondary">
                  Stop new people from joining.
                </p>
              </div>
              <Switch checked={locked} onCheckedChange={onLockedChange} label="Lock room" />
            </div>

            <div className="flex w-full items-center gap-3 py-3">
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p className="text-[15px] font-semibold text-white">
                  Room code: {roomCode}
                </p>
                <p className="text-[13px] text-secondary">
                  A new code stops the old one working.
                </p>
              </div>
              <button
                type="button"
                onClick={onNewCode}
                className="shrink-0 rounded-lg bg-[color:var(--color-neutral-0)] px-3.5 py-2 text-[13px] font-semibold text-[color:var(--color-neutral-950)] transition active:scale-95"
              >
                New code
              </button>
            </div>
          </div>
        </>
      ) : (
        <div className="flex-1" />
      )}
    </SidePanel>
  );
}
