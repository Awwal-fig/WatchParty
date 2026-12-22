import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Figtree, JetBrains_Mono } from "next/font/google";
import { SessionBootstrap } from "@/components/SessionBootstrap";
import "./globals.css";

/** Paddi's three families, served from our own origin.
 *
 *  Bricolage Grotesque gives headings their character, Figtree keeps
 *  body and interface text easy to read, and JetBrains Mono handles
 *  code and data — here that means room codes, running times and
 *  anything else that has to line up in a column.
 *
 *  `next/font` downloads all three at build time and serves them from
 *  this origin, so there is no request to Google at runtime and no
 *  layout shift from a late swap.
 */
const bricolageGrotesque = Bricolage_Grotesque({
  variable: "--font-bricolage-grotesque",
  subsets: ["latin"],
  display: "swap",
  preload: true,
});

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
  display: "swap",
  preload: true,
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "WatchParty — Movie Night, Together, From Anywhere",
  description:
    "Share a movie from your laptop and watch it live with your people, wherever they are. No download needed.",
  // Added to the home screen, this opens with no address bar and no
  // tab strip — which on an iPhone held sideways is about a third of
  // the screen back, and the only way to get it, since the one full
  // screen iOS gives a web page is its own video player.
  //
  // black-translucent lets the film run under the status bar; the
  // layouts already pad for it with env(safe-area-inset-*).
  appleWebApp: {
    capable: true,
    title: "WatchParty",
    statusBarStyle: "black-translucent",
  },
  // Next emits the modern `mobile-web-app-capable` for the above.
  // Safari from 15.4 reads `display` out of the manifest and needs no
  // meta tag at all, but older iPhones read only Apple's own name, and
  // a phone that misses it opens the app with the address bar still
  // there — the whole point, lost, on exactly the older device most
  // likely to be someone's spare.
  other: { "apple-mobile-web-app-capable": "yes" },
};

export const viewport: Viewport = {
  themeColor: "#050608",
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${figtree.variable} ${bricolageGrotesque.variable} ${jetbrainsMono.variable}`}
    >
      <body className="bg-bg text-text antialiased">
        <SessionBootstrap />
        {children}
        {/* Page views, referrers, countries and devices, counted by
         *  Vercel. It sets no cookie and keeps nothing that identifies
         *  a person, which matters here: the whole promise of the app
         *  is that your film and your room stay yours. */}
        <Analytics />
      </body>
    </html>
  );
}
