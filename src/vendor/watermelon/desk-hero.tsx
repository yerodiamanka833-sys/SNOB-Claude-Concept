"use client";
// Motion adapted from Watermelon UI (https://github.com/WatermelonCorp/watermelon-platform),
// src/data/contents/blocks/hero/hero-35. MIT License, Copyright (c) 2026 Watermelon Platform
// Contributors — see ./LICENSE.
// SNOB changes: the nav, word cascade, stats row and side copy keep hero-35's springs, laid out
// as a desktop column beside the /jury phone. SNOB copy and colours; no image background.

import { MotionConfig, motion, type Variants } from "framer-motion";
import Link from "next/link";
import { Wordmark } from "@/snob/components/Brand";

const nav: Variants = {
  hidden: { opacity: 0, y: -18, filter: "blur(6px)" },
  show: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { type: "spring", damping: 22, stiffness: 150, delay: 0.1 },
  },
};
const title: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.09, delayChildren: 0.4 } },
};
const word: Variants = {
  hidden: { opacity: 0, y: 32, filter: "blur(10px)", rotateX: 8 },
  show: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    rotateX: 0,
    transition: { type: "spring", damping: 26, stiffness: 95, mass: 1.1 },
  },
};
const stats: Variants = {
  hidden: { opacity: 0, y: 16, filter: "blur(4px)" },
  show: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { type: "spring", damping: 24, stiffness: 110, delay: 1.05 },
  },
};
const side: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.14, delayChildren: 0.75 } },
};
const sideItem: Variants = {
  hidden: { opacity: 0, x: -20, filter: "blur(5px)" },
  show: {
    opacity: 1,
    x: 0,
    filter: "blur(0px)",
    transition: { type: "spring", damping: 20, stiffness: 100, mass: 0.9 },
  },
};

const WORDS = ["Getting", "dressed", "is", "now", "a", "competitive", "sport."];

export default function DeskHero({ className = "" }: { className?: string }) {
  return (
    <MotionConfig reducedMotion="user">
      <section className={`flex-col justify-between h-full py-9 min-w-0 ${className}`} aria-label="About SNOB">
        <motion.nav variants={nav} initial="hidden" animate="show" className="flex items-center gap-5">
          <Wordmark size={15} />
          <span className="h-4 w-px bg-ink/20" />
          <span className="t-label opacity-60" style={{ fontSize: 10 }}>
            Blind Jury · No. 001
          </span>
          <span
            className="ml-auto t-label rounded-full px-3 py-1.5 bg-ink text-bg flex items-center gap-2"
            style={{ fontSize: 9.5 }}
          >
            <span className="relative flex size-1.5">
              <span className="absolute inset-0 rounded-full bg-flare animate-ping opacity-70" />
              <span className="relative size-1.5 rounded-full bg-flare" />
            </span>
            Invite only
          </span>
        </motion.nav>

        <div className="flex flex-col gap-10" style={{ perspective: "800px" }}>
          <motion.h2
            variants={title}
            initial="hidden"
            animate="show"
            className="t-display text-ink leading-[0.9] text-[clamp(52px,5.4vw,96px)] max-w-[11ch]"
          >
            {WORDS.map((w, i) => (
              <motion.span
                key={w}
                variants={word}
                className={`inline-block mr-[0.24em] last:mr-0 ${i === WORDS.length - 1 ? "text-flare" : ""}`}
              >
                {w}
              </motion.span>
            ))}
          </motion.h2>

          <motion.div variants={side} initial="hidden" animate="show" className="flex flex-col gap-6 max-w-[30rem]">
            <motion.p variants={sideItem} className="t-critic text-ink text-[clamp(22px,1.9vw,30px)] leading-[1.12]">
              Ten real looks, rated blind. Ninety seconds. Then we tell you what kind of critic you are, and let you in
              before your city opens.
            </motion.p>
            <motion.p variants={sideItem} className="t-label opacity-60" style={{ fontSize: 10 }}>
              Tap through on the phone. No app, no account.
            </motion.p>
          </motion.div>

          <motion.dl
            variants={stats}
            initial="hidden"
            animate="show"
            className="grid grid-cols-3 max-w-[30rem] border-t-2 border-ink"
          >
            {(
              [
                ["10", "Looks"],
                ["90s", "To judge"],
                ["1", "Verdict"],
              ] as const
            ).map(([n, k], i) => (
              <div key={k} className={`pt-3 flex flex-col-reverse ${i ? "pl-5 border-l border-ink/15" : ""}`}>
                <dt className="t-label opacity-60 mt-2" style={{ fontSize: 9.5 }}>
                  {k}
                </dt>
                <dd className="t-cond text-ink text-[clamp(40px,3.6vw,60px)] leading-[0.85] t-num">{n}</dd>
              </div>
            ))}
          </motion.dl>
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.55 }}
          transition={{ delay: 1.4 }}
          className="flex items-center gap-6 t-label"
          style={{ fontSize: 9.5 }}
        >
          <span>No names · No faces · Just clothes</span>
          <Link href="/jury/privacy" className="underline underline-offset-4">
            Privacy
          </Link>
          <Link href="/credits" className="underline underline-offset-4">
            Photo credits
          </Link>
        </motion.div>
      </section>
    </MotionConfig>
  );
}
