"use client";

import { Avatar } from "@/components/ui/Avatar";
import type { Person } from "./room-data";

/** 5.4 Person actions — Figma 40:525.
 *  Host: mute in chat, remove from room. Everyone: hide messages, report. */
export function PersonMenu({
  person,
  isHost,
  onMute,
  onRemove,
  onHide,
  onReport,
}: {
  person: Person;
  isHost: boolean;
  onMute: () => void;
  onRemove: () => void;
  onHide: () => void;
  onReport: () => void;
}) {
  return (
    <div
      role="menu"
      aria-label={person.name}
      className="w-[200px] overflow-hidden rounded-2xl border border-border bg-surface-raised"
    >
      <div className="flex items-center gap-2.5 px-4 py-3">
        <Avatar initials={person.initials} size="sm" className="h-7 w-7 text-[11px]" />
        <span className="truncate text-base font-semibold text-white">
          {person.name}
        </span>
      </div>

      <div className="flex flex-col pb-1">
        {isHost ? (
          <>
            <MenuItem onClick={onMute}>Mute in chat</MenuItem>
            <MenuItem danger onClick={onRemove}>
              Remove from room
            </MenuItem>
          </>
        ) : null}
        <MenuItem onClick={onHide}>Hide their messages</MenuItem>
        <MenuItem onClick={onReport}>Report</MenuItem>
      </div>
    </div>
  );
}

function MenuItem({
  children,
  danger = false,
  onClick,
}: {
  children: React.ReactNode;
  danger?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={
        danger
          ? "px-4 py-2.5 text-left text-sm text-[color:var(--color-error)] transition hover:bg-[color:var(--color-bg-surface)]/5"
          : "px-4 py-2.5 text-left text-sm text-text transition hover:bg-[color:var(--color-bg-surface)]/5"
      }
    >
      {children}
    </button>
  );
}
