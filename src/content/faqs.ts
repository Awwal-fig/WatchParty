export type FaqCategory = "Hosting" | "Joining" | "Playback" | "Privacy";

export type Faq = {
  id: string;
  category: FaqCategory;
  question: string;
  answer: string;
};

/** 7.2 Help & FAQs — the eight questions and answers from Figma 45:816
 *  (the collapsed answers come from the frame's hidden text nodes). */
export const FAQS: Faq[] = [
  {
    id: "download",
    category: "Joining",
    question: "Do my friends need to download the movie?",
    answer:
      "No. Only the host needs the movie on their laptop. Everyone else joins with the room code and watches it live.",
  },
  {
    id: "phone-host",
    category: "Hosting",
    question: "Can I host from my phone?",
    answer:
      "Not yet. Hosting needs a laptop with Chrome or Edge for now. You can still join and watch from your phone.",
  },
  {
    id: "wont-play",
    category: "Hosting",
    question: "Why won't my movie file play?",
    answer:
      "Browsers can’t play some formats, like MKV or HEVC. Convert the file to MP4 (free with VLC) and try again.",
  },
  {
    id: "data",
    category: "Playback",
    question: "How much data does it use?",
    answer:
      "About 1–2 GB for a 2-hour movie in Standard (720p). Data saver uses less, and the host uploads about the same amount.",
  },
  {
    id: "controls",
    category: "Playback",
    question: "Who can pause or skip the movie?",
    answer:
      "In a private room the host decides: everyone, only the host, or people they choose.",
  },
  {
    id: "host-drops",
    category: "Playback",
    question: "What happens if the host's internet drops?",
    answer:
      "The movie pauses for everyone and carries on when the host is back. If the host doesn’t return within 5 minutes, the room ends.",
  },
  {
    id: "uploaded",
    category: "Privacy",
    question: "Is my movie uploaded or saved anywhere?",
    answer:
      "No. The movie stays on the host’s laptop and is streamed live. Nothing is recorded or stored.",
  },
  {
    id: "room-size",
    category: "Joining",
    question: "How many people can join a room?",
    answer: "Private rooms hold up to 10 people. Public rooms are coming soon.",
  },
];

export const FAQ_CATEGORIES: FaqCategory[] = [
  "Hosting",
  "Joining",
  "Playback",
  "Privacy",
];
