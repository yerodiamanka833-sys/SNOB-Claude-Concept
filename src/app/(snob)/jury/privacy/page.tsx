import type { Metadata } from "next";
import { Wordmark } from "@/snob/components/Brand";

export const metadata: Metadata = { title: "Privacy — SNOB Blind Jury", robots: { index: false } };

export default function Privacy() {
  return (
    <main className="min-h-[100dvh] bg-bg">
      <div className="mx-auto max-w-[640px] px-5 py-10">
        <a href="/jury" aria-label="Back to the jury">
          <Wordmark size={16} />
        </a>
        <h1 className="t-display text-[44px] mt-8">Privacy<span className="text-flare">.</span></h1>
        <p className="t-critic text-[22px] mt-2">Short version: we keep what you give us, use it for SNOB, and never sell it.</p>
        <div className="mt-8 space-y-6 text-[15px] leading-relaxed">
          <section>
            <h2 className="t-wide text-[14px] uppercase">Your ballot</h2>
            <p className="text-ink-2 mt-1.5">
              Your ten scores, your critic type, how long you took and the first name of whoever invited you (if your link had one). It&apos;s stored
              under a random ID, not your name, and we use it to test and tune how SNOB&apos;s critic scores outfits.
            </p>
          </section>
          <section>
            <h2 className="t-wide text-[14px] uppercase">The waitlist</h2>
            <p className="text-ink-2 mt-1.5">
              If you join, we keep your first name, email, and, only if you give them, your phone number and city, plus your critic type. We use
              them to send your launch invite and a small number of launch updates. One text at most, and only if you left a number.
            </p>
          </section>
          <section>
            <h2 className="t-wide text-[14px] uppercase">Where it lives</h2>
            <p className="text-ink-2 mt-1.5">
              In private cloud storage (Vercel Blob) that only the SNOB team can read. No ad trackers, no analytics pixels, no selling or renting
              your details to anyone.
            </p>
          </section>
          <section>
            <h2 className="t-wide text-[14px] uppercase">Taking it back</h2>
            <p className="text-ink-2 mt-1.5">
              Want off the list, or want your details deleted? Reply to any SNOB email, or ask the person who invited you, and we&apos;ll remove it.
            </p>
          </section>
          <section>
            <h2 className="t-wide text-[14px] uppercase">The photos</h2>
            <p className="text-ink-2 mt-1.5">
              The ten looks are public street-style photos used under their licences, cropped so no faces show.{" "}
              <a href="/credits" className="underline underline-offset-2">
                Full credits
              </a>
              .
            </p>
          </section>
        </div>
        <p className="t-label text-ink-3 mt-10">Last updated December 2026</p>
      </div>
    </main>
  );
}
