"use client";
/**
 * The critic's breakdown, shared by the reveal and the review sheets:
 * the photo with calm callouts pinned to the garments, the box score as an
 * inset grouped list, and the critic's notes (the critic's own punchline in
 * Bodoni italic, everything else in the system face).
 */
import { motion, useInView, useReducedMotion } from "framer-motion";
import { useLayoutEffect, useRef, useState } from "react";
import type { Fit } from "../data/fits";
import { CATEGORIES, SECTION_TITLES, type Critique, type Intensity } from "../data/critic";
import { FitImg } from "../components/Bits";
import { springs } from "../apple/motion";

/** Measure a box that fits `ratio` (w/h) inside the parent. */
export function useContain(ratio: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const calc = () => {
      const W = el.clientWidth;
      const H = el.clientHeight;
      if (!W || !H) return;
      const w = Math.min(W, H * ratio);
      setSize({ w, h: w / ratio });
    };
    calc();
    const ro = new ResizeObserver(calc);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ratio]);
  return [ref, size] as const;
}

const cap = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/* ───────── The photo, with callouts pinned to the garments ───────── */

type Callout = { key: string; x: number; y: number; title: string; label: string; strong: boolean };

export function MarkedPhoto({ fit, maxHeight = 520, showWeak = true, delay = 0.3 }: { fit: Fit; maxHeight?: number; showWeak?: boolean; delay?: number }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const W = fit.w || 600;
  const H = fit.h || 900;
  const s = fit.standoutIdx != null ? fit.garments?.[fit.standoutIdx] : undefined;
  const wk = showWeak && fit.weaknessIdx != null && fit.weaknessIdx !== fit.standoutIdx ? fit.garments?.[fit.weaknessIdx] : undefined;

  // Pins sit on the garment itself (never the body): wide boxes (open jackets, coats) are pinned off-centre,
  // toward a panel or lapel rather than whatever shows between them; the weak piece is pinned near its hem.
  const pinX = (x: number, w: number) => clamp(w > 0.4 ? x + w * 0.28 : x + w / 2, 0.08, 0.92);
  const callouts: Callout[] = [];
  if (s) {
    const [x, y, w, h] = s.box;
    callouts.push({ key: "s", x: pinX(x, w), y: clamp(y + h * 0.45, 0.06, 0.94), title: "Carried it", label: cap(s.label), strong: true });
  }
  if (wk) {
    const [x, y, w, h] = wk.box;
    let py = clamp(y + h * 0.75, 0.06, 0.94);
    const other = callouts[0];
    if (other && Math.abs(py - other.y) < 0.09) py = other.y < 0.85 ? Math.min(0.94, other.y + 0.09) : other.y - 0.09;
    callouts.push({ key: "w", x: pinX(x, w), y: py, title: "Hmm.", label: cap(wk.label), strong: false });
  }

  return (
    <div
      ref={ref}
      className="relative mx-auto"
      style={{ aspectRatio: `${W}/${H}`, maxHeight, maxWidth: "100%", height: "auto", width: `min(100%, ${(maxHeight * W) / H}px)` }}
    >
      <div className="absolute inset-0 rounded-[22px] overflow-hidden" style={{ backgroundColor: fit.palette?.[1] ?? "var(--card)" }}>
        <FitImg fit={fit} className="absolute inset-0 w-full h-full" />
      </div>
      {callouts.map((c, i) => {
        const leftSide = c.x > 0.5; // capsule goes where there is more room
        const d = delay + i * 0.18;
        return (
          <div key={c.key} className="absolute inset-0 pointer-events-none">
            {/* the pin */}
            <motion.span
              aria-hidden
              className="absolute w-4 h-4 -ml-2 -mt-2 rounded-full bg-white grid place-items-center shadow-[0_1px_4px_rgb(0_0_0/0.35),0_0_0_0.5px_rgb(0_0_0/0.12)]"
              style={{ left: `${c.x * 100}%`, top: `${c.y * 100}%` }}
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.3 }}
              animate={inView ? { opacity: 1, scale: 1 } : undefined}
              transition={reduce ? { duration: 0.2, delay: d } : { ...springs.snappy, delay: d }}
            >
              <span className="w-2 h-2 rounded-full" style={{ background: c.strong ? "var(--tint)" : "var(--label-3)" }} />
            </motion.span>
            {/* the capsule, beside the pin */}
            <div
              className="absolute -translate-y-1/2 flex"
              style={{
                top: `${c.y * 100}%`,
                ...(leftSide ? { right: `calc(${(1 - c.x) * 100}% + 14px)`, justifyContent: "flex-end" } : { left: `calc(${c.x * 100}% + 14px)` }),
                maxWidth: `calc(${(leftSide ? c.x : 1 - c.x) * 100}% - 20px)`,
              }}
            >
              <motion.div
                className={`material-thick material-edge rounded-[14px] pl-3 pr-3 py-[5px] flex flex-col min-w-0 max-w-full ${leftSide ? "items-end text-right" : ""}`}
                initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.9, filter: "blur(6px)" }}
                animate={inView ? { opacity: 1, scale: 1, filter: "blur(0px)" } : undefined}
                transition={reduce ? { duration: 0.2, delay: d + 0.1 } : { ...springs.ui, delay: d + 0.1 }}
                style={{ transformOrigin: leftSide ? "100% 50%" : "0% 50%" }}
              >
                <span className="t-footnote font-semibold text-label whitespace-nowrap">{c.title}</span>
                <span className="t-caption-1 text-label-2 truncate max-w-full">{c.label}</span>
              </motion.div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ───────── Box score: an inset grouped list ───────── */

export function BoxScore({ cats }: { cats: Critique["cats"] }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const reduce = useReducedMotion();
  const values = Object.values(cats);
  const max = Math.max(...values);
  const min = Math.min(...values);
  return (
    <div ref={ref} className="rounded-[18px] bg-card overflow-hidden" role="list" aria-label="Box score">
      {CATEGORIES.map((c, i) => {
        const v = cats[c.id];
        const hi = v === max;
        const lo = v === min && !hi;
        const last = i === CATEGORIES.length - 1;
        return (
          <div key={c.id} role="listitem" aria-label={`${c.name}: ${v}${hi ? ", best" : lo ? ", worst" : ""}`} className="pl-4">
            <div className={`flex items-center gap-3 pr-4 min-h-[48px] py-2 ${last ? "" : "shadow-[inset_0_-0.5px_0_var(--separator)]"}`}>
              <div className="flex-1 min-w-0 flex items-center gap-2">
                <span className="t-body text-label truncate">{c.name}</span>
                {hi && (
                  <span className="shrink-0 t-caption-2 font-semibold h-[18px] px-1.5 rounded-full inline-flex items-center bg-[color-mix(in_srgb,var(--tint)_18%,transparent)] text-tint-text">
                    Best
                  </span>
                )}
                {lo && <span className="shrink-0 t-caption-2 font-semibold h-[18px] px-1.5 rounded-full inline-flex items-center bg-fill text-label-2">Worst</span>}
              </div>
              <div className="relative shrink-0 w-[84px] h-[6px] rounded-full bg-fill-2 overflow-hidden" aria-hidden>
                <motion.div
                  className="absolute inset-0 rounded-full"
                  style={{ background: hi ? "var(--tint)" : "var(--label-2)" }}
                  initial={{ x: reduce ? `${v - 100}%` : "-100%" }}
                  animate={inView ? { x: `${v - 100}%` } : undefined}
                  transition={reduce ? { duration: 0 } : { ...springs.ui, delay: 0.1 + i * 0.06 }}
                />
              </div>
              <span className={`shrink-0 w-7 text-right t-body font-semibold t-num ${hi ? "text-tint-text" : "text-label"}`} aria-hidden>
                {v}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ───────── The critic's notes ───────── */

export function CriticNotes({ c, intensity, fit }: { c: Critique; intensity: Intensity; fit: Fit }) {
  const T = SECTION_TITLES[intensity];
  const notes = [
    { k: T.carried, v: c.carried },
    { k: T.held, v: c.held },
    { k: T.fix, v: c.fix },
  ];
  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-[18px] bg-card overflow-hidden">
        {notes.map((n, i) => (
          <div key={n.k} className="pl-4">
            <div className={`pr-4 py-3 ${i < notes.length - 1 ? "shadow-[inset_0_-0.5px_0_var(--separator)]" : ""}`}>
              <div className="t-footnote font-semibold text-label-2">{n.k}</div>
              <p className="t-body text-label mt-0.5">{n.v}</p>
            </div>
          </div>
        ))}
      </div>

      {/* the critic's own punchline: the one place Bodoni speaks here */}
      <figure className="rounded-[18px] bg-card px-4 pt-3 pb-4">
        <figcaption className="t-footnote font-semibold text-label-2">{T.dest}</figcaption>
        <blockquote className="t-critic text-[1.5rem] leading-[1.16] text-label mt-1.5">{c.destination}</blockquote>
      </figure>

      {fit.garments?.length > 0 && (
        <section>
          <h4 className="t-headline text-label px-1 pb-2 pt-2">Identified</h4>
          <div className="rounded-[18px] bg-card overflow-hidden">
            {fit.garments.map((g, i) => (
              <div key={i} className="pl-4">
                <div className="flex items-center gap-3 pr-4 min-h-[44px] py-2 shadow-[inset_0_-0.5px_0_var(--separator)]">
                  <span className="t-body text-label shrink-0">{cap(g.label)}</span>
                  <span className="flex-1 min-w-0 text-right t-subhead text-label-2 truncate">{g.detail}</span>
                </div>
              </div>
            ))}
            {fit.palette?.length > 0 ? (
              <div className="flex items-center gap-3 pl-4 pr-4 min-h-[44px] py-2">
                <span className="t-body text-label flex-1">Palette</span>
                <span className="flex items-center -space-x-1" aria-label={`Palette: ${fit.palette.join(", ")}`} role="img">
                  {fit.palette.map((col, i) => (
                    <span key={i} className="w-5 h-5 rounded-full shadow-[0_0_0_2px_var(--card),inset_0_0_0_0.5px_rgb(0_0_0/0.18)]" style={{ background: col }} />
                  ))}
                </span>
              </div>
            ) : null}
          </div>
        </section>
      )}
    </div>
  );
}
