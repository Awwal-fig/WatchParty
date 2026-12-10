import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";
import { Alfa_Slab_One, Bricolage_Grotesque, Figtree } from "next/font/google";
import { SessionBootstrap } from "@/components/SessionBootstrap";
import "./globals.css";

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
  display: "swap",
});

const alfaSlabOne = Alfa_Slab_One({
  variable: "--font-alfa-slab-one",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});

const bricolageGrotesque = Bricolage_Grotesque({
  variable: "--font-bricolage-grotesque",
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
  themeColor: "#0B0B12",
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${figtree.variable} ${alfaSlabOne.variable} ${bricolageGrotesque.variable}`}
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
