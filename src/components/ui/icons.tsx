/** The app's only icon family.
 *
 *  A handful of glyphs: navigation, playback, sound and send. They are
 *  drawn here rather than pulled from a library so the stroke weight,
 *  cap and join match across every one, and so adding a fourth means
 *  drawing it to the same rules instead of importing a stranger.
 *
 *  Rules: a 24 unit box, 1.6 stroke, round cap and join, no fill,
 *  `currentColor` throughout. They inherit the text colour of whatever
 *  they sit in, so they never need a colour of their own.
 *
 *  These replace 🔊 🔇 ➤, which were emoji doing an icon's job: a
 *  different drawing on every platform, in somebody else's colours,
 *  and sized by the font rather than by the control.
 */
type IconProps = { className?: string };

const common = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  focusable: false,
};

/** Sound on: the cone, and two arcs for the sound leaving it. */
export function SoundOn({ className }: IconProps) {
  return (
    <svg {...common} className={className} width="1em" height="1em">
      <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" />
      <path d="M16 9.2a4 4 0 0 1 0 5.6" />
      <path d="M18.6 6.6a7.6 7.6 0 0 1 0 10.8" />
    </svg>
  );
}

/** Sound off: the same cone, with the arcs struck through. */
export function SoundOff({ className }: IconProps) {
  return (
    <svg {...common} className={className} width="1em" height="1em">
      <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" />
      <path d="M16.5 9.8l5 4.4" />
      <path d="M21.5 9.8l-5 4.4" />
    </svg>
  );
}

/** Send: a paper plane pointing the way the message goes. */
export function Send({ className }: IconProps) {
  return (
    <svg {...common} className={className} width="1em" height="1em">
      <path d="M21 3.8L10.6 14.2" />
      <path d="M21 3.8l-6.6 17.4-3.8-7-7-3.8z" />
    </svg>
  );
}

export function Home({ className }: IconProps) {
  return (
    <svg {...common} className={className} width="1em" height="1em">
      <path d="M4 11l8-7 8 7v8.5a.5.5 0 0 1-.5.5H15v-6H9v6H4.5a.5.5 0 0 1-.5-.5z" />
    </svg>
  );
}

export function Plus({ className }: IconProps) {
  return (
    <svg {...common} className={className} width="1em" height="1em">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function Enter({ className }: IconProps) {
  return (
    <svg {...common} className={className} width="1em" height="1em">
      <path d="M14 4h5v16h-5M4 12h11M11 8l4 4-4 4" />
    </svg>
  );
}

export function Question({ className }: IconProps) {
  return (
    <svg {...common} className={className} width="1em" height="1em">
      <circle cx="12" cy="12" r="8.5" />
      <path d="M9.6 9.6a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.3M12 16.6v.1" />
    </svg>
  );
}

export function Pause({ className }: IconProps) {
  return (
    <svg {...common} className={className} width="1em" height="1em">
      <path d="M9 6v12M15 6v12" />
    </svg>
  );
}

export function Play({ className }: IconProps) {
  return (
    <svg {...common} className={className} width="1em" height="1em">
      <path d="M8 5.5l10 6.5-10 6.5z" />
    </svg>
  );
}
