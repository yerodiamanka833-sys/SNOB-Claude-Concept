"use client";
/* eslint-disable @next/next/no-img-element */
import { LayoutGroup, motion } from "framer-motion";
import { useEffect, useState, type ReactNode } from "react";
import { Ring, Stamp } from "@/snob/components/Brand";
import { PERSONAS, type PersonaId } from "../persona";
import { Scramble, SplitChars } from "./anime";
import { img } from "./bits";
import { Count, FLARE, ICE, INK, MIDNIGHT, POWDER, Rise, ease } from "./Story";

/**
 * Act one: the trailer. Plays itself like a short video — tap to skip ahead.
 * Every person, score and league in here is simulated.
 */

export type IntroId =
  | "summon"
  | "dress"
  | "find"
  | "fit"
  | "crowd"
  | "league"
  | "robbed"
  | "you";

type Scene = { bg: string; ink: string; d: number | null };
export const INTRO: Record<IntroId, Scene> = {
  summon: { bg: FLARE, ink: MIDNIGHT, d: 4200 },
  dress: { bg: POWDER, ink: INK, d: 3800 },
  find: { bg: FLARE, ink: MIDNIGHT, d: 1900 },
  fit: { bg: ICE, ink: INK, d: 4600 },
  crowd: { bg: POWDER, ink: INK, d: 4400 },
  league: { bg: ICE, ink: INK, d: 4800 },
  robbed: { bg: POWDER, ink: INK, d: 4400 },
  you: { bg: FLARE, ink: MIDNIGHT, d: null },
};
export const introList = (summoned: boolean): IntroId[] => [
  ...(summoned ? (["summon"] as const) : []),
  "dress",
  "find",
  "fit",
  "crowd",
  "league",
  "robbed",
  "you",
];
export const summonTone = (p: PersonaId | null): Scene =>
  p ? { bg: PERSONAS[p].bg, ink: PERSONAS[p].ink, d: 4200 } : INTRO.summon;

const cut = (f: string) => `/fits/cutouts/${f}.webp`;
const TOP = "pt-[calc(env(safe-area-inset-top)+70px)]";
const BOTTOM = "pb-[calc(env(safe-area-inset-bottom)+30px)]";

function Kicker({ children, d = 0 }: { children: ReactNode; d?: number }) {
  return (
    <motion.div
      className="t-label opacity-60"
      initial={{ opacity: 0 }}
      animate={{ opacity: 0.6 }}
      transition={{ duration: 0.5, delay: d }}
    >
      {typeof children === "string" ? <Scramble text={children} delay={d} /> : children}
    </motion.div>
  );
}

/* ─── 0 · You've been summoned (only with ?from=) ─── */
export function Summon({
  from,
  persona,
}: {
  from: string | null;
  persona: PersonaId | null;
}) {
  const p = persona ? PERSONAS[persona] : null;
  const name = from || "A friend";
  return (
    <div className={`absolute inset-0 flex flex-col justify-end px-6 ${BOTTOM}`}>
      <Kicker>You&apos;ve been summoned</Kicker>
      <Rise
        as="h1"
        className="t-display text-[12.5cqw] leading-[0.88] mt-3"
        delay={0.1}
        lines={[name, "thinks you", "can't judge."]}
      />
      {p && (
        <motion.p
          className="t-critic text-[7cqw] leading-[1.05] mt-5"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.75, ease }}
        >
          {name} judged like {p.name}.
          <br />
          Your turn.
        </motion.p>
      )}
    </div>
  );
}

/* ─── 1 · Everybody thinks they dress well. ─── */
const PARADE = ["f01", "f14", "f39", "f57", "f33", "f46", "f28", "f25"];
export function Dress() {
  return (
    <div className={`absolute inset-0 flex flex-col ${BOTTOM}`}>
      <div className="relative flex-1 min-h-0 mt-[calc(env(safe-area-inset-top)+58px)]">
        <motion.div
          className="absolute inset-x-0 top-[12%] bottom-[5%] overflow-hidden"
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.9, ease }}
        >
          <div className="parade flex h-full w-max">
            {[...PARADE, ...PARADE].map((f, i) => (
              <img
                key={i}
                src={cut(f)}
                alt=""
                className="h-full w-auto -mx-[3cqw] drop-shadow-[0_18px_18px_rgb(10_18_48/0.18)]"
                draggable={false}
              />
            ))}
          </div>
        </motion.div>
        <div className="absolute inset-x-6 bottom-[5%] h-px bg-current opacity-15" />
      </div>
      <div className="px-6 pt-5">
        <Rise
          as="h1"
          className="t-display text-[10.4cqw] leading-[0.88]"
          delay={0.25}
          lines={["Everybody", "thinks", "they dress", "well."]}
        />
      </div>
    </div>
  );
}

/* ─── 2 · Let's find out. ─── */
export function Find() {
  return (
    <div className="absolute inset-0 flex flex-col justify-center px-6">
      <h1 className="t-display text-[21cqw] leading-[0.86]">
        {["Let's", "find", "out."].map((w, i) => (
          <SplitChars key={w} as="span" className="block" text={w} delay={0.05 + i * 0.2} step={42} />
        ))}
      </h1>
    </div>
  );
}

/* ─── 3 · One fit a day, scored by the critic. ─── */
export function Fit() {
  return (
    <div className={`absolute inset-0 flex flex-col px-6 ${TOP} ${BOTTOM}`}>
      <Kicker>Every day</Kicker>
      <Rise
        className="t-display text-[10.4cqw] leading-[0.9] mt-2"
        lines={["Post one fit."]}
      />
      <div className="relative flex-1 min-h-0 mt-5 mb-5">
        <motion.div
          className="absolute inset-y-0 left-0 aspect-[422/680] max-w-[78%] rounded-[22px] overflow-hidden shadow-[0_30px_60px_-24px_rgb(10_18_48/0.45)]"
          initial={{ y: 40, opacity: 0, rotate: -2 }}
          animate={{ y: 0, opacity: 1, rotate: -2 }}
          transition={{ duration: 0.8, delay: 0.15, ease }}
        >
          <img src={img("f46")} alt="" className="w-full h-full object-cover" draggable={false} />
        </motion.div>
        <motion.div
          className="absolute right-0 bottom-[8%] rounded-[22px] bg-white/80 backdrop-blur-md px-4 py-3.5 shadow-[0_20px_50px_-20px_rgb(10_18_48/0.5)] flex items-center gap-3"
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 20, delay: 0.75 }}
        >
          <Ring size={64} stroke={4} value={88} delay={0.85} duration={1.2} track="rgb(10 18 48 / 0.1)">
            <span className="t-cond text-[30px]">
              <Count to={88} delay={0.85} duration={1.2} />
            </span>
          </Ring>
          <div>
            <div className="t-label opacity-60" style={{ fontSize: 9 }}>
              The critic
            </div>
            <div className="t-wide text-[15px] uppercase mt-0.5">Sharp</div>
          </div>
        </motion.div>
      </div>
      <motion.p
        className="t-critic text-[6.6cqw] leading-[1.08]"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 1.7, ease }}
      >
        &ldquo;Ivory over black, swinging open on purpose.&rdquo;
      </motion.p>
      <motion.div
        className="t-label opacity-50 mt-2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.5 }}
        transition={{ delay: 2 }}
      >
        SNOB, the critic · simulated
      </motion.div>
    </div>
  );
}

/* ─── 4 · Strangers vote. ─── */
const VOTES = [
  { f: "f14", ok: true },
  { f: "f33", ok: false },
  { f: "f25", ok: true },
];
export function Crowd() {
  return (
    <div className={`absolute inset-0 flex flex-col px-6 ${TOP} ${BOTTOM}`}>
      <Kicker>Then</Kicker>
      <Rise
        className="t-display text-[10.4cqw] leading-[0.9] mt-2"
        lines={["Strangers", "vote."]}
      />
      <div className="relative flex-1 min-h-0 mt-4">
        <div className="absolute inset-0 grid place-items-center">
          <div className="relative h-[92%] aspect-[422/680] max-w-full">
            {VOTES.map((v, i) => {
              // Each card: wait behind, come forward, get stamped, fly off.
              const stampAt = 0.5 + i * 0.7;
              const leave = stampAt + 0.32;
              const prev = i ? 0.5 + (i - 1) * 0.7 + 0.32 : 0;
              const T = leave + 0.38;
              const s0 = 1 - i * 0.05;
              const out = v.ok ? 1 : -1;
              return (
                <motion.div
                  key={v.f}
                  className="absolute inset-0 rounded-[22px] overflow-hidden shadow-[0_26px_50px_-24px_rgb(10_18_48/0.5)]"
                  style={{ zIndex: VOTES.length - i }}
                  initial={{ scale: s0, y: i * 16 }}
                  animate={{
                    scale: [s0, s0, 1, 1, 1],
                    y: [i * 16, i * 16, 0, 0, 0],
                    x: ["0%", "0%", "0%", "0%", `${out * 135}%`],
                    rotate: [0, 0, 0, 0, out * 18],
                  }}
                  transition={{
                    duration: T,
                    times: [0, prev / T, Math.min(1, (prev + 0.22) / T), leave / T, 1],
                    ease: ["linear", "easeOut", "linear", "easeIn"],
                  }}
                >
                  <img src={img(v.f)} alt="" className="w-full h-full object-cover" draggable={false} />
                  <motion.div
                    className={`absolute top-6 ${v.ok ? "left-4" : "right-4"}`}
                    initial={{ opacity: 0, scale: 1.6 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: stampAt, duration: 0.16 }}
                  >
                    <Stamp
                      text={v.ok ? "Approved" : "Pass"}
                      color={v.ok ? "#1aa96b" : FLARE}
                      rotate={v.ok ? -14 : 14}
                      size={0.8}
                    />
                  </motion.div>
                </motion.div>
              );
            })}
            <motion.div
              className="absolute inset-0 rounded-[22px] bg-flare text-midnight grid place-items-center text-center shadow-[0_26px_50px_-24px_rgb(10_18_48/0.5)]"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 2.3, duration: 0.5, ease }}
            >
              <div>
                <div className="t-cond text-[30cqw] leading-[0.8]">
                  <Count to={92} delay={2.4} duration={0.9} suffix="%" />
                </div>
                <div className="t-label mt-3 opacity-70">of Chicago approved</div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── 5 · Your friends keep score. ─── */
const BEFORE = [
  { n: "Maya", a: "88.0" },
  { n: "Priya", a: "86.0" },
  { n: "You", a: "84.3" },
  { n: "Jordan", a: "83.0" },
];
export function League() {
  const [won, setWon] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setWon(true), 1900);
    return () => clearTimeout(t);
  }, []);
  const rows = won
    ? [{ n: "You", a: "88.3" }, BEFORE[0], BEFORE[1], BEFORE[3]]
    : BEFORE;
  return (
    <div className={`absolute inset-0 flex flex-col px-6 ${TOP} ${BOTTOM}`}>
      <Kicker>Every week</Kicker>
      <Rise
        className="t-display text-[10.4cqw] leading-[0.9] mt-2"
        lines={["Your friends", "keep score."]}
      />
      <div className="flex-1 min-h-0 flex flex-col justify-center">
        <LayoutGroup>
          <ol className="space-y-2">
            {rows.map((r, i) => {
              const you = r.n === "You";
              return (
                <motion.li
                  layout
                  key={r.n}
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    layout: { type: "spring", stiffness: 300, damping: 30 },
                    default: { delay: 0.3 + i * 0.07, duration: 0.45, ease },
                  }}
                  className={`flex items-center gap-4 h-[15cqw] max-h-16 px-4 rounded-2xl ${you ? "bg-ink text-bg" : "bg-white/55"}`}
                >
                  <span className="t-cond text-[8cqw] w-6">{i + 1}</span>
                  <span className="t-wide text-[4.4cqw] uppercase flex-1">{r.n}</span>
                  {you && won && (
                    <motion.span
                      className="t-label bg-flare text-midnight rounded-full px-2 py-1"
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: "spring", stiffness: 400, damping: 18 }}
                      style={{ fontSize: 9.5 }}
                    >
                      +93 today
                    </motion.span>
                  )}
                  <span className="t-cond text-[8cqw] t-num">{r.a}</span>
                </motion.li>
              );
            })}
          </ol>
        </LayoutGroup>
      </div>
      <motion.p
        className="t-critic text-[6.6cqw] leading-[1.08]"
        initial={{ opacity: 0 }}
        animate={{ opacity: won ? 1 : 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
      >
        Best three fits of the week count. A 93 today takes&nbsp;1st.
      </motion.p>
    </div>
  );
}

/* ─── 6 · But who judges the critic? ─── */
export function Robbed() {
  return (
    <div className={`absolute inset-0 flex flex-col px-6 ${TOP} ${BOTTOM}`}>
      <Kicker>Plot twist</Kicker>
      <Rise
        className="t-display text-[10.4cqw] leading-[0.9] mt-2"
        lines={["But who", "judges the", "critic?"]}
      />
      <div className="relative flex-1 min-h-0 mt-5">
        <motion.div
          className="absolute inset-y-0 right-0 aspect-[422/680] max-w-[70%] rounded-[22px] overflow-hidden shadow-[0_30px_60px_-24px_rgb(10_18_48/0.45)]"
          initial={{ y: 30, opacity: 0, rotate: 2 }}
          animate={{ y: 0, opacity: 1, rotate: 2 }}
          transition={{ duration: 0.8, delay: 0.2, ease }}
        >
          <img src={img("f28")} alt="" className="w-full h-full object-cover" draggable={false} />
        </motion.div>
        <div className="absolute left-0 top-[6%] space-y-3">
          {[
            ["The critic", "62", 0.7],
            ["The crowd", "94%", 1.05],
          ].map(([k, n, d]) => (
            <motion.div
              key={k as string}
              className="rounded-2xl bg-white/80 backdrop-blur-md px-4 py-3 shadow-[0_16px_40px_-20px_rgb(10_18_48/0.5)]"
              initial={{ x: -30, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: d as number, duration: 0.5, ease }}
            >
              <div className="t-label opacity-60" style={{ fontSize: 9 }}>
                {k}
              </div>
              <div className={`t-cond text-[14cqw] leading-[0.85] mt-1 ${n === "94%" ? "text-flare" : ""}`}>
                {n}
              </div>
            </motion.div>
          ))}
        </div>
        <motion.div
          className="absolute left-[4%] bottom-[10%] z-10"
          initial={{ opacity: 0, scale: 2.4, rotate: -30 }}
          animate={{ opacity: 1, scale: 1, rotate: -14 }}
          transition={{ delay: 1.75, type: "spring", stiffness: 500, damping: 22 }}
        >
          <Stamp text="Robbed" color={INK} rotate={0} size={1.1} />
        </motion.div>
      </div>
    </div>
  );
}

/* ─── 7 · You do. ─── */
export function You({
  rated,
  onStart,
}: {
  rated: number;
  onStart: () => void;
}) {
  return (
    <div className={`absolute inset-0 flex flex-col justify-end px-6 ${BOTTOM}`}>
      <Kicker>Your turn</Kicker>
      <h1 className="t-display text-[24cqw] leading-[0.84] mt-2">
        <SplitChars as="span" className="block" text="You" delay={0.05} step={60} />
        <SplitChars as="span" className="block" text="do." delay={0.28} step={60} />
      </h1>
      <motion.p
        className="t-critic text-[7cqw] leading-[1.06] mt-5"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.45, ease }}
      >
        Ten fits, rated blind. Ninety seconds. Then we tell you what kind of
        critic you are, and let you in early.
      </motion.p>
      <motion.button
        onClick={onStart}
        className="tap mt-8 w-full h-[62px] rounded-full bg-midnight text-flare t-wide text-[15px] uppercase tracking-[0.08em] active:scale-[0.98] transition-transform"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.7, ease }}
      >
        {rated > 0 && rated < 10 ? `Keep judging · ${rated}/10` : "Start judging"}
      </motion.button>
      <motion.div
        className="flex items-center justify-between mt-4 t-label opacity-60"
        style={{ fontSize: 9.5 }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.6 }}
        transition={{ delay: 1 }}
      >
        <span>No names · no faces · just clothes</span>
        <a href="/jury/privacy" className="underline underline-offset-2">
          Privacy
        </a>
      </motion.div>
    </div>
  );
}
