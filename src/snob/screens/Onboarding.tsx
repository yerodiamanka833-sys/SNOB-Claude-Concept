"use client";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { useSnob } from "../store";
import { INTENSITIES, critique, type Intensity } from "../data/critic";
import { ROLL, TODAY_POSTS } from "../data/world";
import { FitImg } from "../components/Bits";
import { Ring, Wordmark } from "../components/Brand";
import { IPin } from "../components/Icons";
import { chime, tap } from "../lib/feedback";

export default function Onboarding() {
  const set = useSnob((s) => s.set);
  const [step, setStep] = useState(0);
  const [name, setName] = useState(useSnob.getState().name);
  const [critic, setCritic] = useState<Intensity>("honest");
  const [located, setLocated] = useState<"idle" | "asking" | "done">("idle");
  const reduce = useReducedMotion();
  const finish = () => {
    chime();
    set({ onboarded: true, name: name.trim() || "Yero", handle: (name.trim() || "yero").toLowerCase().replace(/[^a-z0-9._]/g, ""), criticDefault: critic });
  };
  const lastNext = useRef(0);
  const next = () => {
    // ignore double taps while the outgoing step is still animating out
    const now = performance.now();
    if (now - lastNext.current < 450) return;
    lastNext.current = now;
    tap();
    setStep((s) => s + 1);
  };

  return (
    <motion.div
      data-theme="dark"
      className="absolute inset-0 z-[90] bg-midnight text-[#eef3fb] overflow-hidden"
      exit={{ opacity: 0, scale: 1.04 }}
      transition={{ duration: reduce ? 0 : 0.5 }}
      role="dialog"
      aria-label="Welcome to SNOB"
    >
      {step < 4 && (
        <button onClick={finish} className="tap absolute right-5 z-10 t-label text-[#eef3fb]/60" style={{ top: "calc(var(--sat) + 14px)" }}>
          Skip
        </button>
      )}
      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          className="absolute inset-0 px-7 flex flex-col grain"
          style={{ paddingTop: "calc(var(--sat) + 60px)", paddingBottom: "calc(var(--sab) + 28px)" }}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -16 }}
          transition={{ duration: reduce ? 0 : 0.45, ease: [0.2, 0.8, 0.2, 1] }}
        >
          {step === 0 && <Opening onNext={next} />}
          {step === 1 && (
            <div className="flex-1 flex flex-col">
              <div className="flex-1 flex flex-col justify-center">
                <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 160, damping: 14 }}>
                  <Wordmark size={46} />
                </motion.div>
                <motion.h1 className="t-display text-[54px] mt-10 leading-[0.86]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
                  Let&apos;s find
                  <br />
                  out<span className="text-flare">.</span>
                </motion.h1>
              </div>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }} className="flex flex-col gap-4 mb-8">
                {[
                  ["01", "One fit a day, shot collar-down. We rate fits, not faces."],
                  ["02", "A critic with opinions scores it 0–100."],
                  ["03", "Strangers vote. Friends compete. Cities fall."],
                ].map(([n, t]) => (
                  <div key={n} className="flex gap-4">
                    <span className="t-label text-flare pt-0.5">{n}</span>
                    <span className="text-[16px] leading-snug text-[#eef3fb]/85">{t}</span>
                  </div>
                ))}
              </motion.div>
              <PrimaryBtn onClick={next}>Show me</PrimaryBtn>
            </div>
          )}
          {step === 2 && <CriticDemo critic={critic} setCritic={setCritic} onNext={next} />}
          {step === 3 && (
            <div className="flex-1 flex flex-col">
              <div className="t-label text-[#eef3fb]/60">Last thing</div>
              <h2 className="t-display text-[40px] mt-3 leading-[0.88]">
                Where do you
                <br />
                get dressed?
              </h2>
              <button
                onClick={() => {
                  setLocated("asking");
                  setTimeout(() => setLocated("done"), 1000);
                }}
                className="tap mt-8 h-14 px-5 flex items-center gap-3 bg-[#eef3fb] text-midnight"
              >
                <IPin /> <span className="t-wide text-[13px] uppercase tracking-[0.05em]">{located === "idle" ? "Use my location" : located === "asking" ? "Locating…" : "Chicago · 41,208 players"}</span>
              </button>
              <p className="text-[13px] text-[#eef3fb]/55 mt-3 leading-snug">Only used to find your nearest participating city (simulated in this prototype). You can pick manually later.</p>
              <label className="mt-10 block">
                <span className="t-label text-[#eef3fb]/60">What do we call you</span>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value.slice(0, 14))}
                  className="mt-2 w-full bg-transparent border-b-2 border-[#eef3fb] t-display text-[40px] h-16 outline-none"
                  aria-label="Your name"
                />
              </label>
              <div className="mt-auto">
                <PrimaryBtn onClick={next}>Continue</PrimaryBtn>
              </div>
            </div>
          )}
          {step === 4 && (
            <div className="flex-1 flex flex-col">
              <div className="flex-1 flex flex-col justify-center">
                <Ring size={150} stroke={6} value={100} duration={1.6} color="var(--flare)" track="rgb(238 243 251 / .1)">
                  <span className="t-cond text-[64px] leading-none">?</span>
                </Ring>
                <h2 className="t-display text-[46px] mt-10 leading-[0.88]">
                  {name || "You"}, you
                  <br />
                  have until
                  <br />
                  midnight<span className="text-flare">.</span>
                </h2>
                <p className="text-[15px] text-[#eef3fb]/70 mt-5 leading-snug max-w-[300px]">Nine friends already posted. Their fits stay blurred until you post yours.</p>
              </div>
              <PrimaryBtn onClick={finish} flare>
                Get judged
              </PrimaryBtn>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}

function Opening({ onNext }: { onNext: () => void }) {
  const reduce = useReducedMotion();
  const line = "Everybody thinks they dress well.";
  const [n, setN] = useState(reduce ? line.length : 0);
  const [second, setSecond] = useState(!!reduce);
  useEffect(() => {
    if (reduce) return;
    let k = 0;
    const id = setInterval(() => {
      k++;
      setN(k);
      if (k >= line.length) {
        clearInterval(id);
        setTimeout(() => setSecond(true), 500);
      }
    }, 42);
    return () => clearInterval(id);
  }, [reduce, line.length]);
  useEffect(() => {
    if (!second) return;
    const t = setTimeout(onNext, 2600);
    return () => clearTimeout(t);
  }, [second, onNext]);
  return (
    <div className="flex-1 flex flex-col justify-center cursor-pointer" onClick={onNext}>
      <div className="absolute inset-0 opacity-[0.16] grid grid-cols-3 gap-[2px] pointer-events-none" aria-hidden>
        {TODAY_POSTS.slice(0, 9).map((p) => (
          <FitImg key={p.id} fit={p.fitId} thumb className="w-full h-full grayscale" />
        ))}
      </div>
      <p className="relative t-critic text-[40px] leading-[1.04]">
        {line.slice(0, n)}
        <span className="inline-block w-[2px] h-[0.9em] bg-flare align-[-0.1em] ml-1 live-dot" />
      </p>
      <AnimatePresence>
        {second && (
          <motion.p className="relative t-wide text-[17px] uppercase tracking-[0.02em] mt-6 text-[#eef3fb]/70" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            Statistically, most of you are wrong.
          </motion.p>
        )}
      </AnimatePresence>
      <div className="absolute left-7 bottom-[calc(var(--sab)+28px)] t-label text-[#eef3fb]/40">Tap to continue</div>
    </div>
  );
}

function CriticDemo({ critic, setCritic, onNext }: { critic: Intensity; setCritic: (c: Intensity) => void; onNext: () => void }) {
  const fit = ROLL[3];
  const score = fit.suggestedScore;
  const c = critique(fit, score, critic, fit.id);
  return (
    <div className="flex-1 flex flex-col">
      <div className="t-label text-[#eef3fb]/60">Same fit · same score · your call</div>
      <h2 className="t-display text-[36px] mt-3 leading-[0.9]">Pick your critic.</h2>
      <div className="flex gap-4 mt-6 flex-1 min-h-0">
        <div className="w-[42%] relative overflow-hidden">
          <FitImg fit={fit} className="absolute inset-0 w-full h-full" eager />
          <div className="absolute left-2 bottom-1 t-cond text-[54px]" style={{ color: score >= 90 ? "var(--flare)" : "#eef3fb" }}>
            {score}
          </div>
        </div>
        <div className="flex-1 flex flex-col">
          <AnimatePresence mode="wait">
            <motion.p key={critic} className="t-critic text-[23px] leading-[1.1]" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
              “{c.headline}”
            </motion.p>
          </AnimatePresence>
          <div className="mt-auto flex flex-col gap-1.5">
            {INTENSITIES.map((it) => (
              <button
                key={it.id}
                onClick={() => {
                  setCritic(it.id);
                  tap();
                }}
                className={`tap h-11 px-3 text-left t-wide text-[13px] uppercase tracking-[0.04em] flex items-center justify-between ${critic === it.id ? "bg-[#eef3fb] text-midnight" : "shadow-[inset_0_0_0_1px_rgb(238_243_251/0.3)]"}`}
              >
                {it.name}
                {critic === it.id && <span className="w-2 h-2 rounded-full bg-flare" />}
              </button>
            ))}
          </div>
        </div>
      </div>
      <p className="text-[13px] text-[#eef3fb]/55 mt-4">The standard never changes. Only the bedside manner.</p>
      <div className="mt-5">
        <PrimaryBtn onClick={onNext}>Keep {INTENSITIES.find((i) => i.id === critic)!.name}</PrimaryBtn>
      </div>
    </div>
  );
}

function PrimaryBtn({ children, onClick, flare }: { children: React.ReactNode; onClick: () => void; flare?: boolean }) {
  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={`tap w-full h-[56px] rounded-full t-wide text-[13px] uppercase tracking-[0.08em] ${flare ? "bg-flare text-midnight" : "bg-[#eef3fb] text-midnight"}`}
    >
      {children}
    </motion.button>
  );
}
