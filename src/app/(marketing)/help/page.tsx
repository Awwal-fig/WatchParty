import type { Metadata } from "next";
import { HelpView } from "@/components/site/HelpView";

export const metadata: Metadata = {
  title: "Help & FAQs — WatchParty",
  description: "Quick answers about hosting, joining and watching together.",
};

/** 7.2 Help & FAQs — Figma 45:816 (desktop), 50:1731 (mobile). */
export default function HelpPage() {
  return <HelpView />;
}
