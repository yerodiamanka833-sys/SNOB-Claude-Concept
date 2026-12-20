import type { Metadata } from "next";
import JuryApp from "@/jury/ui/JuryApp";

const base = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(base),
  title: "You've got opinions. — SNOB Blind Jury",
  description: "Ten outfits. No names, no faces. Rate them, then find out what kind of critic you are.",
  openGraph: {
    title: "You've got opinions. We need ten of them.",
    description: "SNOB's blind jury: rate ten outfits, find out what kind of critic you are.",
    images: [{ url: "/api/jury/card?og=1", width: 1200, height: 630, alt: "SNOB Blind Jury: You've got opinions." }],
  },
  twitter: { card: "summary_large_image", images: ["/api/jury/card?og=1"] },
};

export default function Page() {
  return <JuryApp />;
}
