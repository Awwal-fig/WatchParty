/** The words on the home page. Every claim is one the app can stand
 *  behind. */
export const HOME_COPY = {
  headline: "Movie night, on everyone's screen.",
  sticker: "Popcorn not included",
  tryReaction: "Go on, react",
  standfirst:
    "Play a film off your laptop and send your friends six digits. Nothing uploads, and nobody makes an account.",

  createRoom: "Create a room",
  joinWithCode: "Join with a code",
  home: "Home",
  help: "Help",

  billboard: {
    roomName: "Friday Night",
    watching: "4 watching",
    elapsed: "01:24",
    runtime: "09:56",
    progress: 27,
    people: ["Tolu", "Fareedah", "Ada", "Kemi"],
    chat: [
      { name: "Tolu", body: "this scene" },
      { name: "Ada", body: "wait for the squirrel" },
    ],
    reactions: ["\u{1F602}", "\u{1F62D}", "\u{1F631}", "\u{1F525}", "\u2764\uFE0F"],
  },

  tiles: {
    create: {
      tone: "amber" as const,
      tag: "Host",
      title: "Start a room",
      detail: "Pick a file. It plays from your laptop and is never stored.",
    },
    join: {
      tone: "green" as const,
      tag: "Guest",
      title: "Got six digits?",
      detail: "Join on a phone, tablet or laptop.",
    },
    chat: {
      tone: "sky" as const,
      tag: "Chat",
      title: "Talk over the film",
      detail: "Messages sit on the picture, then get out of the way.",
      message: { name: "Kemi", body: "no way he did that" },
    },
    reactions: {
      tone: "red" as const,
      tag: "Reactions",
      title: "Everyone's face, in one tap",
      detail: "Reactions float up over the scene that caused them.",
    },
    sound: {
      tone: "brand" as const,
      tag: "Sound",
      title: "Stereo, not a phone call",
      detail: "The film's sound goes out with the picture.",
    },
    sync: {
      tone: "amber" as const,
      tag: "Sync",
      title: "One film, one moment",
      detail:
        "Anyone can pause or skip for the whole room, unless the host turns that off.",
    },
  },

  needTitle: "Before you start",
  need: [
    {
      who: "Hosting",
      points: [
        "A laptop with Chrome or Edge, and the film as a file.",
        "MP4 plays as it is. MKV and AVI are repackaged in your browser, up to 1.7 GB.",
        "Keep the tab open. Closing it stops the room.",
      ],
    },
    {
      who: "Watching",
      points: [
        "Any modern browser.",
        "The six digits your host sends.",
        "Up to 10 people per room.",
      ],
    },
  ],

  footer:
    "The film goes from the host to the room and is never stored by us. Rooms close after 24 hours with nobody in them.",
  credit: "Film shown: Big Buck Bunny, \u00A9 Blender Foundation, CC BY 3.0.",
} as const;
