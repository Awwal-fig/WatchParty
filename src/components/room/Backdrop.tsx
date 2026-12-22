/** What sits behind the doorway and the lobby: the dark canvas with a
 *  few oversized reactions scattered on it. Nothing here pretends to be
 *  the host's film. */
const SCATTER = [
  { e: "\u{1F37F}", c: "left-[6%] top-[14%] -rotate-12 text-[72px]" },
  { e: "\u{1F602}", c: "right-[9%] top-[10%] rotate-12 text-[56px]" },
  { e: "\u{1F525}", c: "left-[14%] bottom-[12%] rotate-6 text-[48px]" },
  { e: "\u{1F62D}", c: "right-[16%] bottom-[18%] -rotate-6 text-[64px]" },
  { e: "\u2764\uFE0F", c: "right-[4%] top-[48%] rotate-12 text-[40px]" },
  { e: "\u{1F3AC}", c: "left-[3%] top-[52%] -rotate-6 text-[52px]" },
];

export function Backdrop() {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden opacity-40">
      {SCATTER.map((s) => (
        <span key={s.e} className={`absolute select-none ${s.c}`}>
          {s.e}
        </span>
      ))}
    </span>
  );
}
