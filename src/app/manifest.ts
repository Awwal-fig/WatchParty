import type { MetadataRoute } from "next";

/** What a phone needs to run this as an app rather than a web page.
 *
 *  Safari's address bar and tab strip take roughly a third of an
 *  iPhone held sideways, which is exactly the third you want the film
 *  in. Real full screen is no answer there: the only kind iOS gives a
 *  web page is its own native video player, which replaces the chat,
 *  the reactions and every control with Apple's.
 *
 *  Added to the home screen, the app opens with no browser chrome at
 *  all and keeps its own interface. That is the full screen people
 *  actually want, and it costs this file.
 *
 *  `display: standalone` rather than `fullscreen`: fullscreen also
 *  hides the status bar, so nobody can see the time or their battery
 *  through a two-hour film. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "WatchParty — Movie Night, Together, From Anywhere",
    short_name: "WatchParty",
    description:
      "Share a movie from your laptop and watch it live with your people, wherever they are.",
    start_url: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#0b0b12",
    theme_color: "#0b0b12",
    icons: [
      {
        src: "/icon",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/apple-icon",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
