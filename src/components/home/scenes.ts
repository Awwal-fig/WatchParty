import scenePopcorn from "@/../public/home/scene-popcorn.png";
import sceneCinema from "@/../public/home/scene-cinema.png";
import scenePosterWall from "@/../public/home/scene-poster-wall.png";
import type { StaticImageData } from "next/image";

/** The three polished home scenes — Figma 43:812, 43:851, 43:890.
 *  Each scene changes only the backdrop photo and its shade; the hero,
 *  CTAs and chips stay put. */
export type Scene = {
  id: string;
  /** Used for the scene-indicator buttons. */
  label: string;
  image: StaticImageData;
  /** Figma "Shade" layer. */
  shade: string;
  /** Figma applies a 7px blur to the poster wall only. */
  blur?: string;
};

export const SCENES: Scene[] = [
  {
    id: "popcorn",
    label: "Popcorn",
    image: scenePopcorn,
    shade:
      "linear-gradient(180deg, rgba(11,11,18,0.6) 0%, rgba(11,11,18,0.3) 45%, rgba(11,11,18,0.95) 100%)",
  },
  {
    id: "cinema",
    label: "Cinema",
    image: sceneCinema,
    shade:
      "linear-gradient(180deg, rgba(11,11,18,0.88) 0%, rgba(11,11,18,0.55) 20%, rgba(11,11,18,0.35) 50%, rgba(11,11,18,0.95) 100%)",
  },
  {
    id: "poster-wall",
    label: "Poster wall",
    image: scenePosterWall,
    shade:
      "linear-gradient(180deg, rgba(11,11,18,0.74) 0%, rgba(11,11,18,0.65) 45%, rgba(11,11,18,0.95) 100%)",
    blur: "blur(7px)",
  },
];

/** Figma M1.0 Home (46:840) uses the popcorn photo with its own shade. */
export const MOBILE_SHADE =
  "linear-gradient(180deg, rgba(11,11,18,0.7) 0%, rgba(11,11,18,0.45) 45%, rgba(11,11,18,0.96) 100%)";

export const HOME_COPY = {
  headlineRowOne: "Movie",
  headlineRowTwo: "Night,",
  headlineRest: "Together, From Anywhere.",
  headlineMobileRest: "Night, Together, From Anywhere.",
  sub: "Share a movie from your laptop and watch it live with your people, wherever they are. No download needed.",
  subMobile:
    "Share a movie from your laptop and watch it live with your people. No download needed.",
  chips: [
    "🍿  Only the host needs the movie",
    "🔊  Cinema-quality sound",
    "💬  Live chat & reactions",
  ],
  createRoom: "Create a room",
  joinWithCode: "Join with a code",
  howItWorks: "How it works",
  help: "Help",
} as const;
