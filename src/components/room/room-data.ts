/** The example room used across the designs and the build spec §1:
 *  room "Friday Night Movie", movie "Lagos Nights", host Awwal,
 *  viewers Tolu, Kemi and Fareedah, room code 154-772. */

/** "ready" and "joining" belong to the lobby, where the question is who
 *  has said they are set. Once the film is running that question is
 *  over: someone connected to the room is "watching", whether or not
 *  they ever pressed the button. */
export type PersonStatus = "host" | "ready" | "joining" | "watching";

export type Person = {
  id: string;
  name: string;
  /** Shown in the avatar; the frames use the person's full-name initials. */
  initials: string;
  status: PersonStatus;
};

export const DEMO_ROOM = {
  code: "154772",
  name: "Friday Night Movie",
  host: "Awwal",
  type: "Private room",
  movie: {
    title: "Lagos Nights",
    duration: "1h 58m",
    quality: "720p",
  },
  people: [
    { id: "p1", name: "Awwal", initials: "AM", status: "host" },
    { id: "p2", name: "Tolu", initials: "TO", status: "ready" },
    { id: "p3", name: "Kemi", initials: "KA", status: "ready" },
    { id: "p4", name: "Fareedah", initials: "FB", status: "joining" },
  ] as Person[],
};

/** The example conversation shown in the mobile room frames. */
export const DEMO_CHAT = [
  { kind: "system", id: "s1", text: "Tolu joined" },
  {
    kind: "message",
    id: "m1",
    name: "Awwal",
    initials: "AM",
    body: "Everybody ready? Starting now 🎬",
  },
  {
    kind: "message",
    id: "m2",
    name: "Kemi",
    initials: "KA",
    body: "popcorn ready 🍿",
  },
] as const;

/** Initials for a real display name: two words give their first letters,
 *  one word gives its first two. */
export function initialsFor(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length > 1) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.trim().slice(0, 2).toUpperCase();
}

export function readyCount(people: Person[]) {
  return people.filter((person) => person.status !== "joining").length;
}

/** The floating chat seen over the player in frames 39:221 and 48:1068. */
export const DEMO_FLOATING_CHAT = [
  { id: "f1", name: "Tolu", body: "this scene 😭😭" },
  { id: "f2", name: "Kemi", body: "Lagos at night is unreal" },
  { id: "f3", name: "Awwal", body: "wait for it…" },
  { id: "f4", name: "Fareedah", body: "🔥🔥🔥" },
];

/** The conversation shown in the Live chat panel (frame 39:399). */
export type ChatLine =
  | { kind: "system"; id: string; text: string }
  | { kind: "message"; id: string; name: string; initials: string; body: string };

export const DEMO_PANEL_CHAT: ChatLine[] = [
  { kind: "system", id: "p-s1", text: "Tolu joined" },
  {
    kind: "message",
    id: "p-m1",
    name: "Awwal",
    initials: "AM",
    body: "Everybody ready? Starting now 🎬",
  },
  { kind: "system", id: "p-s2", text: "Awwal started the movie" },
  {
    kind: "message",
    id: "p-m2",
    name: "Tolu",
    initials: "TO",
    body: "this scene 😭😭",
  },
  {
    kind: "message",
    id: "p-m3",
    name: "Kemi",
    initials: "KA",
    body: "Lagos at night is unreal",
  },
  { kind: "system", id: "p-s3", text: "Kemi paused" },
  {
    kind: "message",
    id: "p-m4",
    name: "Kemi",
    initials: "KA",
    body: "brb, getting water 😂",
  },
  { kind: "system", id: "p-s4", text: "Kemi played" },
  {
    kind: "message",
    id: "p-m5",
    name: "Fareedah",
    initials: "FB",
    body: "🔥🔥🔥",
  },
];

/** The problem states a room can be in (screens 4.4, 4.5, 4.6, 6.6). */
export type Problem =
  | "waiting"
  | "weak"
  | "reconnecting"
  | "synced"
  | "stalled"
  | "hostleft"
  | "offline";

export const PROBLEMS: Problem[] = [
  "waiting",
  "weak",
  "reconnecting",
  "synced",
  "stalled",
  "hostleft",
  "offline",
];
