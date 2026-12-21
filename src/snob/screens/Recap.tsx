"use client";
/**
 * The weekly recap, as full-screen story pages.
 *
 * - Tap the right side for the next page, the left third for the previous one.
 * - Touch and hold pauses (the chrome steps aside); release resumes.
 * - Swipe down to dismiss: the surface follows the finger 1:1 and shrinks as it
 *   goes, the release is projected, and the spring inherits the velocity. Grab
 *   it again while it is leaving and it comes back with you.
 * - It rises from the bottom and leaves the same way.
 */
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform, type AnimationPlaybackControls, type MotionValue } from "framer-motion";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useSnob } from "../store";
import { useUI } from "../ui";
import { AWARDS_W50, ALIGNMENT, ME_ID, MY_HISTORY, OUTERWEAR_STREAK, outerwearOf, person } from "../data/world";
import { getFit } from "../data/fits";
import { myStats } from "../data/derive";
import { FULL_DOW, dow } from "../lib/time";
import { FitImg } from "../components/Bits";
import { Stamp, Wordmark } from "../components/Brand";
import { Button, GlassButton, toast } from "../apple/Controls";
import { SShare, SXmark } from "../apple/Symbols";
import { VelocityTracker, fade, nearest, project, rubberband, springs } from "../apple/motion";
import { tap } from "../lib/feedback";

const W50 = MY_HISTORY.filter((h) => h.date >= "2026-12-07" && h.date <= "2026-12-13");
const STREAK = MY_HISTORY.filter((h) => OUTERWEAR_STREAK.includes(h.date));
const DUR = 6.5; // seconds per page
const dayName = (iso: string) => FULL_DOW[dow(iso)];

type Slide = { bg: string; dark: boolean; label: string; node: ReactNode };

export default function Recap() {
  const ui = useUI();
  const set = useSnob((s) => s.set);
  const name = useSnob((s) => s.name);
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);

  const st = myStats(null);
  const best = [...W50].sort((a, b) => b.score - a.score)[0];
  const low = [...W50].sort((a, b) => a.score - b.score)[0];
  const controversial = W50.find((h) => h.approval === 51) ?? W50[1];
  const top3 = [...W50].sort((a, b) => b.score - a.score).slice(0, 3);
  const b3 = (top3.reduce((a, b) => a + b.score, 0) / 3).toFixed(1);
  const opposite = Object.entries(ALIGNMENT).sort((a, b) => a[1] - b[1])[0];
  const bestFit = getFit(best.fitId);
  const carried = bestFit.garments[bestFit.standoutIdx ?? 0]?.label ?? "fit";

  useEffect(() => set({ recapSeen: true }), [set]);

  /* ── the surface: rises from below, swipe down to dismiss ── */
  const surface = useRef<HTMLDivElement>(null);
  const y = useMotionValue(10000);
  const opacity = useMotionValue(reduce ? 0 : 1);
  const H = useRef(874);
  const surf = useRef<AnimationPlaybackControls | null>(null);
  const closing = useRef(false);
  const scale = useTransform(y, (v) => 1 - (Math.min(1, Math.max(0, v) / (H.current || 874)) * 0.2));
  const radius = useTransform(y, (v) => Math.min(1, Math.max(0, v) / 90) * 44);
  const scrim = useTransform(y, (v) => 1 - Math.min(1, Math.max(0, v) / (H.current || 874)));

  useLayoutEffect(() => {
    H.current = surface.current?.offsetHeight || 874;
    if (reduce) {
      y.set(0);
      surf.current = animate(opacity, 1, fade);
    } else {
      y.set(H.current);
      surf.current = animate(y, 0, springs.surface);
    }
    return () => surf.current?.stop();
  }, [reduce, y, opacity]);

  const dismiss = useCallback(
    (velocity = 0) => {
      if (closing.current) return;
      closing.current = true;
      surf.current?.stop();
      const done = () => ui.close("recap");
      if (reduce) surf.current = animate(opacity, 0, { ...fade, onComplete: done });
      else surf.current = animate(y, H.current, { ...(velocity > 0 ? springs.sheet : springs.surface), velocity, onComplete: done });
    },
    [reduce, opacity, y, ui],
  );

  /* ── pages ── */
  const slides: Slide[] = [
    {
      bg: "#070c1f",
      dark: true,
      label: "Week 50",
      node: (
        <div className="flex flex-col h-full">
          <Wordmark size={15} ring="var(--tint)" />
          <div className="mt-auto">
            <Eyebrow>Dec 7 – 13 · Your week in fits</Eyebrow>
            <div className="t-title-1 mt-3">Week</div>
            <div className="t-score leading-[0.82]" style={{ fontSize: "min(200px, 46cqw)" }}>
              50
            </div>
          </div>
          <div className="flex gap-1 mt-8 -mx-2">
            {W50.map((h, k) => (
              <motion.div key={h.date} className="flex-1 aspect-[3/4.4] overflow-hidden rounded-[10px] bg-fill" initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ ...springs.ui, delay: 0.2 + k * 0.05 }}>
                <FitImg fit={h.fitId} thumb className="w-full h-full" />
              </motion.div>
            ))}
          </div>
        </div>
      ),
    },
    {
      bg: "#c9d8ec",
      dark: false,
      label: "Best three",
      node: (
        <Center>
          <Eyebrow>Best three · this season’s high</Eyebrow>
          <Big className="mt-3">{b3}</Big>
          <p className="t-critic text-[28px] leading-[1.12] mt-6 max-w-[320px]">{W50.length} fits. Your best week of the season, by the numbers that count.</p>
        </Center>
      ),
    },
    {
      bg: "#070c1f",
      dark: true,
      label: "Fit of the week",
      node: (
        <div className="h-full flex flex-col">
          <div className="relative flex-1 min-h-0 -mx-2 rounded-[28px] overflow-hidden bg-card">
            <FitImg fit={best.fitId} className="absolute inset-0 w-full h-full" eager />
            <div className="absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t from-[rgb(7_12_31/0.94)] via-[rgb(7_12_31/0.6)] to-transparent" />
            <div className="absolute left-5 right-5 bottom-5 text-[#eef3fb]">
              <div className="t-subhead font-semibold opacity-80">Fit of the week · {dayName(best.date)}</div>
              <div className="t-score leading-[0.86] mt-1" style={{ fontSize: 120, color: "var(--tint)" }}>
                {best.score}
              </div>
              <p className="t-critic text-[24px] leading-[1.14] mt-2">The {carried} did the talking. Everyone else just nodded.</p>
            </div>
          </div>
        </div>
      ),
    },
    {
      bg: "#ff5a2c",
      dark: false,
      label: "A pattern",
      node: (
        <Center>
          <Eyebrow>A pattern</Eyebrow>
          <p className="t-title-1 mt-4">You dress</p>
          <Big>+{st.satBonus}</Big>
          <p className="t-title-1">points better on Saturdays.</p>
          <p className="t-critic text-[22px] mt-6">Weekdays are, apparently, a rumor.</p>
        </Center>
      ),
    },
    {
      bg: "#f4f1ea",
      dark: false,
      label: "Outerwear",
      node: (
        <Center>
          <Eyebrow>Outerwear × {STREAK.length}</Eyebrow>
          <p className="t-critic text-[30px] leading-[1.1] mt-4 max-w-[330px]">Four jackets in one week. Every single one scored higher than the last.</p>
          <div className="grid grid-cols-4 gap-2 mt-9">
            {STREAK.map((h, k) => (
              <motion.div key={h.date} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ ...springs.ui, delay: 0.3 + k * 0.2 }}>
                <div className="aspect-[3/4.2] rounded-[12px] overflow-hidden bg-fill">
                  <FitImg fit={h.fitId} thumb className="w-full h-full" />
                </div>
                <div className="t-score t-num mt-2" style={{ fontSize: 24 + k * 6, color: k === STREAK.length - 1 ? "var(--tint-text)" : undefined }}>
                  {h.score}
                </div>
                <div className="t-caption-2 text-label-2 mt-0.5 line-clamp-2">{outerwearOf(getFit(h.fitId))}</div>
              </motion.div>
            ))}
          </div>
        </Center>
      ),
    },
    {
      bg: "#070c1f",
      dark: true,
      label: "The plot twist",
      node: (
        <Center>
          <Eyebrow>The plot twist</Eyebrow>
          <p className="t-title-1 mt-4">The people preferred the fit SNOB scored lowest.</p>
          <div className="flex gap-5 items-end mt-8">
            <div className="w-[116px] shrink-0 aspect-[3/4.2] rounded-[16px] overflow-hidden bg-fill">
              <FitImg fit={low.fitId} thumb className="w-full h-full" />
            </div>
            <div className="flex flex-col gap-2 pb-1">
              <div className="t-subhead font-semibold text-label-2">{dayName(low.date)}</div>
              <div className="flex items-baseline gap-2.5">
                <span className="t-score text-[52px] t-num">{low.score}</span>
                <span className="t-subhead text-label-2">SNOB</span>
              </div>
              <div className="flex items-baseline gap-2.5">
                <span className="t-score text-[52px] t-num text-tint-text">{low.approval}%</span>
                <span className="t-subhead text-label-2">Strangers</span>
              </div>
            </div>
          </div>
          <p className="t-critic text-[20px] leading-[1.2] mt-8 text-label-2">
            Most controversial: {dayName(controversial.date)}. {controversial.approval}% / {100 - controversial.approval}%. Divisive genius, or a cry for help.
          </p>
        </Center>
      ),
    },
    {
      bg: "#c9d8ec",
      dark: false,
      label: "Final standings",
      node: (
        <Center>
          <Eyebrow>The Group Chat · final standings</Eyebrow>
          <p className="t-title-1 mt-3">You lost the week by 0.3.</p>
          <div className="mt-7 rounded-[18px] bg-card overflow-hidden">
            {[
              ["maya", 91.3],
              [ME_ID, 91.0],
              ["priya", 88.4],
            ].map(([pid, v], k) => (
              <motion.div
                key={String(pid)}
                className={`flex items-center gap-4 px-4 h-[56px] ${k ? "shadow-[inset_0_0.5px_0_var(--separator)]" : ""}`}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ ...springs.ui, delay: 0.2 + k * 0.12 }}
              >
                <span className="t-score text-[22px] w-5 text-label-2">{k + 1}</span>
                <span className={`flex-1 t-body ${pid === ME_ID ? "font-semibold" : ""}`}>{pid === ME_ID ? `${name} (you)` : person(String(pid)).name}</span>
                <span className="t-score text-[24px] t-num" style={{ color: k === 0 ? "var(--tint-text)" : undefined }}>
                  {Number(v).toFixed(1)}
                </span>
              </motion.div>
            ))}
          </div>
          <p className="t-critic text-[22px] mt-6">Maya thanks you for your service.</p>
        </Center>
      ),
    },
    {
      bg: "#070c1f",
      dark: true,
      label: "Superlatives",
      node: (
        <div className="flex flex-col h-full">
          <Eyebrow>The Group Chat · Week 50</Eyebrow>
          <h2 className="t-title-1 mt-1">Superlatives</h2>
          <div className="mt-4 flex flex-col">
            {AWARDS_W50.map((a, k) => (
              <motion.div key={a.award} className="py-2.5 shadow-[inset_0_0.5px_0_var(--separator)]" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ ...springs.ui, delay: 0.1 + k * 0.07 }}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className={`t-headline ${a.personId === ME_ID ? "text-tint-text" : "text-label"}`}>{a.award}</span>
                  <span className="t-subhead font-semibold text-label-2 shrink-0">{a.personId === ME_ID ? "You" : person(a.personId).name.split(" ")[0]}</span>
                </div>
                <div className="t-critic text-[15.5px] leading-[1.25] text-label-2 mt-0.5">{a.line}</div>
              </motion.div>
            ))}
          </div>
        </div>
      ),
    },
    {
      bg: "#f4f1ea",
      dark: false,
      label: "Taste report",
      node: (
        <Center>
          <Eyebrow>Taste report</Eyebrow>
          <Big className="mt-3 text-tint-text">{100 - opposite[1]}%</Big>
          <p className="t-title-2 mt-2 max-w-[320px]">of outfit votes, you and {person(opposite[0]).name.split(" ")[0]} disagree.</p>
          <p className="t-critic text-[28px] leading-[1.12] mt-6">Still friends. Allegedly.</p>
        </Center>
      ),
    },
    {
      bg: "#ff5a2c",
      dark: false,
      label: "Your card",
      node: <ShareSlide name={name} b3={b3} best={best.score} onDone={() => dismiss()} />,
    },
  ];
  const N = slides.length;
  const last = i === N - 1;
  const s = slides[i];

  const next = useCallback(
    (fromTap = false) => {
      if (i < N - 1) {
        tap();
        setDir(1);
        setI(i + 1);
      } else if (!fromTap) dismiss();
    },
    [i, N, dismiss],
  );
  const prev = useCallback(() => {
    if (i === 0) return;
    tap();
    setDir(-1);
    setI(i - 1);
  }, [i]);

  /* ── progress: a linear fill per page, paused while held ── */
  const prog = useMotionValue(0);
  const progAnim = useRef<AnimationPlaybackControls | null>(null);
  useEffect(() => {
    progAnim.current?.stop();
    progAnim.current = null;
    // Reduced motion: no auto-advance; the reader turns pages.
    if (reduce || last) {
      prog.set(1);
      return;
    }
    prog.set(0);
    const a = animate(prog, 1, { duration: DUR, ease: "linear", onComplete: () => next() });
    progAnim.current = a;
    return () => a.stop();
  }, [i, reduce, last, prog, next]);
  useEffect(() => {
    const a = progAnim.current;
    if (!a) return;
    if (paused) a.pause();
    else a.play();
  }, [paused, i]);

  /* ── keyboard ── */
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        next();
      } else if (e.key === "ArrowLeft") prev();
      else if (e.key === "Escape") dismiss();
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [next, prev, dismiss]);

  /* ── one recognizer for tap, hold, horizontal swipe and drag-to-dismiss ── */
  const g = useRef<{ id: number; x0: number; y0: number; t0: number; startY: number; mode: "pending" | "drag" | "swipe" | "none"; vt: VelocityTracker } | null>(null);
  const holdTimer = useRef(0);
  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if ((e.target as HTMLElement).closest("button, a, input")) return;
    const catching = closing.current; // grabbed while leaving: follow the finger instead
    if (catching) {
      closing.current = false;
      surf.current?.stop();
    }
    g.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: performance.now(), startY: y.get(), mode: catching ? "drag" : "pending", vt: new VelocityTracker() };
    g.current.vt.add(e.clientY);
    if (catching) e.currentTarget.setPointerCapture(e.pointerId);
    setPaused(true); // the page stops on touch-down, not after
    window.clearTimeout(holdTimer.current);
    holdTimer.current = window.setTimeout(() => setHeld(true), 220);
  };
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = g.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x0;
    const dy = e.clientY - d.y0;
    if (d.mode === "pending") {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      window.clearTimeout(holdTimer.current);
      if (dy > 0 && dy > Math.abs(dx)) {
        d.mode = "drag";
        surf.current?.stop(); // e.g. still rising: take it from where it is
        d.startY = y.get();
        d.y0 = e.clientY;
        e.currentTarget.setPointerCapture(e.pointerId);
      } else d.mode = Math.abs(dx) > Math.abs(dy) ? "swipe" : "none";
    }
    if (d.mode === "drag") {
      d.vt.add(e.clientY);
      const raw = d.startY + (e.clientY - d.y0);
      y.set(raw < 0 ? rubberband(raw, H.current) : raw);
    }
  };
  const end = (e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const d = g.current;
    if (!d || d.id !== e.pointerId) return;
    g.current = null;
    window.clearTimeout(holdTimer.current);
    setHeld(false);
    setPaused(false);
    if (d.mode === "drag") {
      const v = d.vt.velocity;
      const target = nearest([0, H.current], y.get() + project(v));
      if (target > 0) dismiss(v);
      else surf.current = animate(y, 0, { ...(Math.abs(v) > 600 ? springs.flick : springs.ui), velocity: v });
      return;
    }
    if (cancelled) return;
    const dx = e.clientX - d.x0;
    if (d.mode === "swipe") {
      if (dx < 0) next(true);
      else prev();
      return;
    }
    if (d.mode === "pending" && performance.now() - d.t0 < 260) {
      const r = e.currentTarget.getBoundingClientRect();
      if (e.clientX - r.left < r.width / 3) prev();
      else next(true);
    }
  };

  return (
    <div className="absolute inset-0 z-50">
      <motion.div className="absolute inset-0 bg-[rgb(7_12_31/0.5)]" style={{ opacity: reduce ? opacity : scrim }} aria-hidden />
      <motion.div
        ref={surface}
        role="dialog"
        aria-modal="true"
        aria-label="Weekly recap"
        data-theme={s.dark ? "dark" : undefined}
        className="absolute inset-0 overflow-hidden touch-none select-none text-label"
        style={{ y, scale, borderRadius: radius, opacity: reduce ? opacity : 1 }}
        initial={false}
        animate={{ backgroundColor: s.bg }}
        transition={{ backgroundColor: { duration: 0.3 } }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={(e) => end(e, false)}
        onPointerCancel={(e) => end(e, true)}
      >
        <AnimatePresence initial={false} custom={dir}>
          <motion.div
            key={i}
            custom={dir}
            className="absolute inset-0 px-6"
            style={{ paddingTop: "calc(var(--sat) + 74px)", paddingBottom: "calc(var(--sab) + 34px)" }}
            variants={{
              enter: (d: number) => ({ opacity: 0, x: d * 28 }),
              center: { opacity: 1, x: 0 },
              exit: (d: number) => ({ opacity: 0, x: d * -28 }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={springs.ui}
            aria-label={`${s.label}, page ${i + 1} of ${N}`}
            aria-live="polite"
          >
            {s.node}
          </motion.div>
        </AnimatePresence>

        {/* chrome: progress segments under the status bar, and a way out */}
        <motion.div className="absolute inset-x-0 top-0 z-20 pointer-events-none" initial={false} animate={{ opacity: held ? 0 : 1 }} transition={fade}>
          <div className="absolute left-3 right-3 flex gap-1" style={{ top: "calc(var(--sat) + 8px)" }} aria-hidden>
            {slides.map((_, k) => (
              <Segment key={k} state={k < i ? "done" : k === i ? "now" : "todo"} prog={prog} />
            ))}
          </div>
          <div className="absolute right-3 pointer-events-auto" style={{ top: "calc(var(--sat) + 22px)" }}>
            <GlassButton icon={SXmark} label="Close recap" size={36} onClick={() => dismiss()} />
          </div>
        </motion.div>

        {/* for keyboard and screen readers: the taps, as buttons */}
        <button className="sr-only" onClick={prev} disabled={i === 0}>
          Previous page
        </button>
        <button className="sr-only" onClick={() => next()}>
          {last ? "Close recap" : "Next page"}
        </button>
      </motion.div>
    </div>
  );
}

function Segment({ state, prog }: { state: "done" | "now" | "todo"; prog: MotionValue<number> }) {
  const width = useTransform(prog, (v) => `${v * 100}%`);
  return (
    <div className="flex-1 h-[3px] rounded-full overflow-hidden bg-[color-mix(in_srgb,var(--label)_24%,transparent)]">
      <motion.div className="h-full rounded-full bg-label" style={{ width: state === "done" ? "100%" : state === "now" ? width : "0%" }} />
    </div>
  );
}

function Center({ children }: { children: ReactNode }) {
  return <div className="h-full flex flex-col justify-center">{children}</div>;
}

function Eyebrow({ children }: { children: ReactNode }) {
  return <div className="t-subhead font-semibold opacity-70">{children}</div>;
}

/** Award numerals: rounded, tabular, as big as the page allows. */
function Big({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`t-score t-num leading-[0.86] ${className}`} style={{ fontSize: "min(160px, 38cqw)" }}>
      {children}
    </div>
  );
}

function ShareSlide({ name, b3, best, onDone }: { name: string; b3: string; best: number; onDone: () => void }) {
  const text = `Week 50 on SNOB: ${b3} best-three, People's Champion. Everybody's a critic.`;
  return (
    <div className="h-full flex flex-col">
      <Eyebrow>Your week 50 card</Eyebrow>
      <div data-theme="dark" className="mt-4 flex-1 min-h-0 rounded-[28px] bg-[#070c1f] text-label p-6 flex flex-col relative overflow-hidden shadow-[0_20px_50px_-20px_rgb(7_12_31/0.6)]">
        <Wordmark size={13} ring="var(--tint)" />
        <div className="t-large-title mt-6 truncate">{name}</div>
        <div className="t-subhead text-label-2 mt-1">Week 50 · Chicago · Diamond II</div>
        <div className="absolute right-6 top-[44%] -translate-y-1/2">
          <Stamp text="People's champ" color="#ff5a2c" size={0.56} rotate={-6} />
        </div>
        <div className="grid grid-cols-2 gap-y-5 mt-auto">
          {[
            [b3, "Best three"],
            [String(best), "Fit of the week"],
            ["2nd", "The Group Chat"],
            ["78%", "Human approval"],
          ].map(([v, k]) => (
            <div key={k}>
              <div className="t-score text-[44px] t-num leading-none">{v}</div>
              <div className="t-footnote text-label-2 mt-1">{k}</div>
            </div>
          ))}
        </div>
        <div className="t-critic text-[18px] text-label-2 mt-6">Everybody’s a critic.</div>
      </div>
      <div className="grid grid-cols-2 gap-2.5 mt-5">
        <Button
          variant="ink"
          icon={SShare}
          onClick={async () => {
            try {
              if (navigator.share) await navigator.share({ title: "SNOB · Week 50", text });
              else {
                await navigator.clipboard.writeText(text);
                toast("Copied to clipboard");
              }
            } catch {
              /* dismissed */
            }
          }}
        >
          Share
        </Button>
        <Button variant="gray" onClick={onDone}>
          Done
        </Button>
      </div>
    </div>
  );
}
