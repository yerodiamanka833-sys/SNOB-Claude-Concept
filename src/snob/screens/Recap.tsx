"use client";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useSnob } from "../store";
import { useUI } from "../ui";
import { AWARDS_W50, ALIGNMENT, ME_ID, MY_HISTORY, OUTERWEAR_STREAK, outerwearOf, person } from "../data/world";
import { getFit } from "../data/fits";
import { myStats } from "../data/derive";
import { FitImg, toast } from "../components/Bits";
import { Stamp, Wordmark } from "../components/Brand";
import { IClose, IShare } from "../components/Icons";
import { swoosh, tap } from "../lib/feedback";

const W50 = MY_HISTORY.filter((h) => h.date >= "2026-12-07" && h.date <= "2026-12-13");
const STREAK = MY_HISTORY.filter((h) => OUTERWEAR_STREAK.includes(h.date));

export default function Recap() {
  const ui = useUI();
  const set = useSnob((s) => s.set);
  const name = useSnob((s) => s.name);
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const st = myStats(null);
  const best = [...W50].sort((a, b) => b.score - a.score)[0];
  const low = [...W50].sort((a, b) => a.score - b.score)[0];
  const controversial = W50.find((h) => h.approval === 51) ?? W50[1];
  const top3 = [...W50].sort((a, b) => b.score - a.score).slice(0, 3);
  const b3 = (top3.reduce((a, b) => a + b.score, 0) / 3).toFixed(1);
  const opposite = Object.entries(ALIGNMENT).sort((a, b) => a[1] - b[1])[0];
  const close = useCallback(() => ui.close("recap"), [ui]);

  useEffect(() => set({ recapSeen: true }), [set]);

  const slides: { bg: string; fg: string; node: ReactNode }[] = [
    {
      bg: "#070c1f",
      fg: "#eef3fb",
      node: (
        <div className="flex flex-col h-full">
          <Wordmark size={14} ring="#ff5a2c" />
          <div className="mt-auto">
            <div className="t-label opacity-60">Dec 7 – Dec 13 · Your week in fits</div>
            <div className="t-display leading-[0.8] mt-4" style={{ fontSize: "min(118px, 21cqw)" }}>
              Week
              <br />
              50
            </div>
          </div>
          <div className="flex gap-[3px] mt-8 -mx-1">
            {W50.map((h, k) => (
              <motion.div key={h.date} className="flex-1 aspect-[3/4.4] overflow-hidden" initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.15 + k * 0.07 }}>
                <FitImg fit={h.fitId} thumb className="w-full h-full" />
              </motion.div>
            ))}
          </div>
        </div>
      ),
    },
    {
      bg: "#c9d8ec",
      fg: "#0a1230",
      node: (
        <Center>
          <div className="t-label opacity-60">Best three · this season&apos;s high</div>
          <div className="t-cond leading-[0.8] mt-4" style={{ fontSize: 200 }}>
            {b3}
          </div>
          <p className="t-critic text-[28px] leading-[1.08] mt-6 max-w-[300px]">
            {W50.length} fits. Your best week of the season, by the numbers that count.
          </p>
        </Center>
      ),
    },
    {
      bg: "#070c1f",
      fg: "#eef3fb",
      node: (
        <div className="absolute inset-0">
          <FitImg fit={best.fitId} className="absolute inset-0 w-full h-full" eager />
          <div className="absolute inset-0 bg-gradient-to-t from-[rgb(7_12_31/0.92)] via-transparent to-[rgb(7_12_31/0.4)]" />
          <div className="absolute left-6 right-6 bottom-24">
            <div className="t-label opacity-70">Fit of the week · Saturday</div>
            <div className="flex items-end gap-4 mt-2">
              <span className="t-cond leading-[0.78] text-flare" style={{ fontSize: 130 }}>
                {best.score}
              </span>
            </div>
            <p className="t-critic text-[26px] leading-[1.1] mt-3">
              The {(() => { const f = getFit(best.fitId); return f.garments[f.standoutIdx ?? 0]?.label ?? "fit"; })()} did the talking. Everyone else just nodded.
            </p>
          </div>
        </div>
      ),
    },
    {
      bg: "#ff5a2c",
      fg: "#070c1f",
      node: (
        <Center>
          <div className="t-label opacity-70">A pattern</div>
          <p className="t-display text-[40px] leading-[0.92] mt-5">
            You dress
            <br />
            <span className="t-cond text-[150px] leading-[0.8] block my-2">+{st.satBonus}</span>
            points better
            <br />
            on Saturdays.
          </p>
          <p className="t-critic text-[20px] mt-6 opacity-80">Weekdays are, apparently, a rumor.</p>
        </Center>
      ),
    },
    {
      bg: "#f4f1ea",
      fg: "#0a1230",
      node: (
        <Center>
          <div className="t-label opacity-60">Outerwear × {STREAK.length}</div>
          <p className="t-critic text-[30px] leading-[1.08] mt-5 max-w-[320px]">Four jackets in one week. Every single one scored higher than the last.</p>
          <div className="grid grid-cols-4 gap-2 mt-9">
            {STREAK.map((h, k) => (
              <motion.div key={h.date} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 + k * 0.25 }}>
                <div className="aspect-[3/4.2] overflow-hidden bg-[#0a1230]/10">
                  <FitImg fit={h.fitId} thumb className="w-full h-full" />
                </div>
                <div className="t-cond mt-2 leading-none" style={{ fontSize: 26 + k * 6, color: k === STREAK.length - 1 ? "#ff5a2c" : undefined }}>
                  {h.score}
                </div>
                <div className="t-label opacity-55 mt-1 line-clamp-2 leading-[1.25]" style={{ fontSize: 8 }}>
                  {outerwearOf(getFit(h.fitId))}
                </div>
              </motion.div>
            ))}
          </div>
        </Center>
      ),
    },
    {
      bg: "#070c1f",
      fg: "#eef3fb",
      node: (
        <Center>
          <div className="t-label opacity-60">The plot twist</div>
          <p className="t-display text-[34px] leading-[0.95] mt-5">
            The people preferred the fit SNOB scored lowest.
          </p>
          <div className="flex gap-4 items-end mt-8">
            <div className="w-[110px] aspect-[3/4.2] overflow-hidden">
              <FitImg fit={low.fitId} thumb className="w-full h-full" />
            </div>
            <div>
              <div className="t-label opacity-60">Tuesday</div>
              <div className="flex items-baseline gap-3 mt-2">
                <span className="t-cond text-[54px]">{low.score}</span>
                <span className="t-label opacity-60">SNOB</span>
              </div>
              <div className="flex items-baseline gap-3">
                <span className="t-cond text-[54px] text-flare">{low.approval}%</span>
                <span className="t-label opacity-60">Strangers</span>
              </div>
            </div>
          </div>
          <p className="t-critic text-[19px] mt-7 opacity-80">
            Most controversial: Wednesday. {controversial.approval}% / {100 - controversial.approval}%. Divisive genius, or a cry for help.
          </p>
        </Center>
      ),
    },
    {
      bg: "#c9d8ec",
      fg: "#0a1230",
      node: (
        <Center>
          <div className="t-label opacity-60">The Group Chat · final standings</div>
          <p className="t-display text-[38px] leading-[0.92] mt-4">You lost the week by 0.3.</p>
          <div className="mt-8 w-full">
            {[
              ["maya", 91.3],
              [ME_ID, 91.0],
              ["priya", 88.4],
            ].map(([pid, v], k) => (
              <motion.div key={String(pid)} className="flex items-baseline gap-4 py-3 border-t border-[rgb(10_18_48/0.15)]" initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + k * 0.15 }}>
                <span className="t-cond text-[30px] w-6">{k + 1}</span>
                <span className={`flex-1 text-[17px] ${pid === ME_ID ? "font-bold" : "font-medium"}`}>{pid === ME_ID ? `${name} (you)` : person(String(pid)).name}</span>
                <span className="t-cond text-[30px]" style={{ color: k === 0 ? "#ff5a2c" : undefined }}>
                  {Number(v).toFixed(1)}
                </span>
              </motion.div>
            ))}
          </div>
          <p className="t-critic text-[21px] mt-6">Maya thanks you for your service.</p>
        </Center>
      ),
    },
    {
      bg: "#070c1f",
      fg: "#eef3fb",
      node: (
        <div className="flex flex-col h-full pt-4">
          <div className="t-label opacity-60">The Group Chat · Week 50 superlatives</div>
          <div className="mt-6 flex flex-col">
            {AWARDS_W50.map((a, k) => (
              <motion.div key={a.award} className="py-3 border-t border-[rgb(238_243_251/0.14)]" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + k * 0.09 }}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className={`t-display text-[19px] ${a.personId === ME_ID ? "text-flare" : ""}`}>{a.award}</span>
                  <span className="text-[13px] font-semibold opacity-80 shrink-0">{a.personId === ME_ID ? "You" : person(a.personId).name.split(" ")[0]}</span>
                </div>
                <div className="t-critic text-[14.5px] opacity-65 mt-0.5">{a.line}</div>
              </motion.div>
            ))}
          </div>
        </div>
      ),
    },
    {
      bg: "#f4f1ea",
      fg: "#0a1230",
      node: (
        <Center>
          <div className="t-label opacity-60">Taste report</div>
          <p className="t-critic text-[32px] leading-[1.06] mt-5 max-w-[320px]">
            You and {person(opposite[0]).name.split(" ")[0]} disagree on <span className="text-flare">{100 - opposite[1]}%</span> of outfit votes.
          </p>
          <p className="t-display text-[26px] mt-6">Still friends. Allegedly.</p>
        </Center>
      ),
    },
    {
      bg: "#ff5a2c",
      fg: "#070c1f",
      node: <ShareSlide name={name} b3={b3} best={best.score} onClose={close} />,
    },
  ];

  const N = slides.length;
  const next = useCallback(() => {
    if (i < N - 1) {
      setI((x) => x + 1);
      tap();
    } else close();
  }, [i, N, close]);
  const prev = useCallback(() => {
    if (i > 0) {
      setI((x) => x - 1);
      tap();
    }
  }, [i]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") next();
      else if (e.key === "ArrowLeft") prev();
      else if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [next, prev, close]);

  const DUR = 6500;
  const [progress, setProgress] = useState(0);
  const raf = useRef(0);
  useEffect(() => {
    setProgress(0);
    if (reduce || i === N - 1) return;
    let t0 = performance.now();
    let acc = 0;
    const step = (t: number) => {
      if (paused) {
        t0 = t - acc;
      } else {
        acc = t - t0;
        setProgress(Math.min(1, acc / DUR));
        if (acc >= DUR) {
          next();
          return;
        }
      }
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [i, paused, reduce, N, next]);

  const s = slides[i];
  return (
    <motion.div
      className="absolute inset-0 z-50 overflow-hidden"
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1, backgroundColor: s.bg, color: s.fg }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: reduce ? 0 : 0.35 }}
      role="dialog"
      aria-modal="true"
      aria-label="Weekly recap"
    >
      <div className="absolute left-3 right-3 z-30 flex gap-1" style={{ top: "calc(var(--sat) + 6px)" }}>
        {slides.map((_, k) => (
          <div key={k} className="flex-1 h-[3px] overflow-hidden" style={{ background: `color-mix(in srgb, ${s.fg} 22%, transparent)` }}>
            <div className="h-full" style={{ background: s.fg, width: k < i ? "100%" : k === i ? `${(reduce || i === N - 1 ? 1 : progress) * 100}%` : "0%" }} />
          </div>
        ))}
      </div>
      <button onClick={close} className="tap absolute right-3 z-30 w-10 h-10 grid place-items-center" style={{ top: "calc(var(--sat) + 16px)" }} aria-label="Close recap">
        <IClose />
      </button>
      <AnimatePresence mode="wait">
        <motion.div
          key={i}
          className="absolute inset-0 px-6 grain"
          style={{ paddingTop: "calc(var(--sat) + 60px)", paddingBottom: "calc(var(--sab) + 40px)" }}
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -30 }}
          transition={{ duration: reduce ? 0 : 0.3, ease: [0.2, 0.8, 0.2, 1] }}
        >
          {s.node}
        </motion.div>
      </AnimatePresence>
      {i < N - 1 && (
        <div className="absolute inset-0 z-20 flex" style={{ top: "calc(var(--sat) + 60px)" }}>
          <button
            className="w-1/3 h-full"
            aria-label="Previous"
            onClick={prev}
            onPointerDown={() => setPaused(true)}
            onPointerUp={() => setPaused(false)}
            onPointerLeave={() => setPaused(false)}
          />
          <button
            className="w-2/3 h-full"
            aria-label="Next"
            onClick={() => {
              swoosh();
              next();
            }}
            onPointerDown={() => setPaused(true)}
            onPointerUp={() => setPaused(false)}
            onPointerLeave={() => setPaused(false)}
          />
        </div>
      )}
    </motion.div>
  );
}

function Center({ children }: { children: ReactNode }) {
  return <div className="h-full flex flex-col justify-center">{children}</div>;
}

function ShareSlide({ name, b3, best, onClose }: { name: string; b3: string; best: number; onClose: () => void }) {
  return (
    <div className="h-full flex flex-col">
      <div className="t-label opacity-70">Your week 50 card</div>
      <div className="mt-5 bg-[#070c1f] text-[#eef3fb] p-6 flex-1 flex flex-col relative overflow-hidden">
        <Wordmark size={13} />
        <div className="t-display mt-6 leading-[0.85]" style={{ fontSize: 46 }}>
          {name}
        </div>
        <div className="t-label opacity-60 mt-2">Week 50 · Chicago · Diamond II</div>
        <div className="grid grid-cols-2 gap-y-5 mt-auto">
          {[
            [b3, "Best three"],
            [String(best), "Fit of the week"],
            ["2nd", "The Group Chat"],
            ["78%", "Human approval"],
          ].map(([v, k]) => (
            <div key={k}>
              <div className="t-cond text-[46px] leading-[0.85]">{v}</div>
              <div className="t-label opacity-60 mt-1.5">{k}</div>
            </div>
          ))}
        </div>
        <div className="absolute right-5 top-16">
          <Stamp text="People's champ" color="#ff5a2c" size={0.5} rotate={8} />
        </div>
        <div className="t-critic text-[17px] opacity-70 mt-6">Everybody&apos;s a critic.</div>
      </div>
      <div className="grid grid-cols-2 gap-2.5 mt-5">
        <button
          onClick={async () => {
            try {
              if (navigator.share) await navigator.share({ title: "SNOB · Week 50", text: `Week 50 on SNOB: ${b3} best-three, People's Champion. Everybody's a critic.` });
              else {
                await navigator.clipboard.writeText(`Week 50 on SNOB: ${b3} best-three, People's Champion.`);
                toast("Copied to clipboard");
              }
            } catch {
              /* dismissed */
            }
          }}
          className="tap h-[52px] rounded-full bg-[#070c1f] text-[#eef3fb] t-wide text-[12.5px] uppercase tracking-[0.06em] flex items-center justify-center gap-2"
        >
          <IShare size={17} /> Share
        </button>
        <button onClick={onClose} className="tap h-[52px] rounded-full t-wide text-[12.5px] uppercase tracking-[0.06em] shadow-[inset_0_0_0_1.5px_#070c1f]">
          Done
        </button>
      </div>
    </div>
  );
}
