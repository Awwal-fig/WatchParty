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
      </body>
    </html>
  );
}
