/** 4.2b / 5.4b — the host has turned this person's controls off
 *  (Figma 41:855). Silent by default: this is the only notice. */
export function LockedNotice({ hostName }: { hostName: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-[color:var(--color-panel-line)] bg-[color:var(--color-panel)] px-4 py-3">
      <div className="flex flex-col">
        <p className="text-sm font-semibold text-white">
          {hostName} has turned off your controls
        </p>
        <p className="text-xs text-white/80">
          You can still watch, chat and react.
        </p>
      </div>
    </div>
  );
}
