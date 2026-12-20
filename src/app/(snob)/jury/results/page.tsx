import type { Metadata } from "next";
import Results from "@/jury/ui/Results";

export const metadata: Metadata = { title: "Jury results — SNOB", robots: { index: false, follow: false } };

export default function Page() {
  return <Results />;
}
