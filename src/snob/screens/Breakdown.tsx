"use client";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Fit } from "../data/fits";
import { CATEGORIES, SECTION_TITLES, type Critique, type Intensity } from "../data/critic";
import { FitImg, Label, Swatches } from "../components/Bits";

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

/* ───────── Red-pen markup on the photo ───────── */

function penEllipse(cx: number, cy: number, rx: number, ry: number, seed = 1) {
  const pts: string[] = [];
  const turns = 1.12;
  const rot = (-7 + (seed % 5)) * (Math.PI / 180);
  for (let i = 0; i <= 72; i++) {
    const t = -0.6 + (i / 72) * Math.PI * 2 * turns;
    const wob = 1 + 0.035 * Math.sin(t * 3 + seed) + (i / 72) * 0.06;
    const x = Math.cos(t) * rx * wob;
    const y = Math.sin(t) * ry * wob;
    pts.push(`${(cx + x * Math.cos(rot) - y * Math.sin(rot)).toFixed(1)},${(cy + x * Math.sin(rot) + y * Math.cos(rot)).toFixed(1)}`);
  }
  return "M" + pts.join(" L");
}
function penSquiggle(x1: number, x2: number, y: number, amp: number) {
  const pts: string[] = [];
  const n = 28;
  for (let i = 0; i <= n; i++) {
    const x = x1 + ((x2 - x1) * i) / n;
    pts.push(`${x.toFixed(1)},${(y + Math.sin(i * 1.3) * amp).toFixed(1)}`);
  }
  return "M" + pts.join(" L");
}

export function MarkedPhoto({ fit, maxHeight = 520, showWeak = true, delay = 0.3 }: { fit: Fit; maxHeight?: number; showWeak?: boolean; delay?: number }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const W = fit.w || 600;
  const H = fit.h || 900;
  const s = fit.standoutIdx != null ? fit.garments[fit.standoutIdx] : null;
  const wk = showWeak && fit.weaknessIdx != null && fit.weaknessIdx !== fit.standoutIdx ? fit.garments[fit.weaknessIdx] : null;
  const ring = useMemo(() => {
    if (!s) return null;
    const [x, y, w, h] = s.box;
    return penEllipse((x + w / 2) * W, (y + h / 2) * H, (w / 2) * W * 1.18 + 14, (h / 2) * H * 1.12 + 12, s.label.length);
  }, [s, W, H]);
  const squig = useMemo(() => {
    if (!wk) return null;
    const [x, y, w, h] = wk.box;
    // Underline the garment itself (inside its box, near the hem), never the body below it.
    return penSquiggle((x + w * 0.1) * W, (x + w * 0.9) * W, (y + h * 0.84) * H, 6);
  }, [wk, W, H]);
  const sLabelLeft = s ? s.box[0] + s.box[2] / 2 > 0.5 : false;
  return (
    <div ref={ref} className="relative mx-auto" style={{ aspectRatio: `${W}/${H}`, maxHeight, maxWidth: "100%", height: "auto", width: `min(100%, ${(maxHeight * W) / H}px)` }}>
      <FitImg fit={fit} className="absolute inset-0 w-full h-full" />
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 w-full h-full overflow-visible pointer-events-none" aria-hidden>
        {ring && (
          <motion.path
            d={ring}
            fill="none"
            stroke="var(--flare)"
            strokeWidth={3}
            vectorEffect="non-scaling-stroke"
            strokeLinecap="round"
            initial={{ pathLength: reduce ? 1 : 0 }}
            animate={inView ? { pathLength: 1 } : undefined}
            transition={{ duration: reduce ? 0 : 0.9, delay, ease: [0.5, 0, 0.3, 1] }}
          />
        )}
        {squig && (
          <motion.path
            d={squig}
            fill="none"
            stroke="var(--flare)"
            strokeWidth={2.5}
            vectorEffect="non-scaling-stroke"
            strokeLinecap="round"
            initial={{ pathLength: reduce ? 1 : 0 }}
            animate={inView ? { pathLength: 1 } : undefined}
            transition={{ duration: reduce ? 0 : 0.6, delay: delay + 0.9, ease: "easeOut" }}
          />
        )}
      </svg>
      {s && (
        <motion.div
          className="absolute t-critic text-[19px] text-flare whitespace-nowrap drop-shadow-[0_1px_6px_rgba(0,0,0,.35)]"
          style={{
            top: `${Math.max(2, (s.box[1] + s.box[3] / 2) * 100 - 4)}%`,
            ...(sLabelLeft ? { right: `${(1 - s.box[0]) * 100 + 4}%` } : { left: `${(s.box[0] + s.box[2]) * 100 + 4}%` }),
          }}
          initial={{ opacity: 0, y: 6 }}
          animate={inView ? { opacity: 1, y: 0 } : undefined}
          transition={{ delay: delay + 0.8 }}
        >
          {sLabelLeft ? "carried it →" : "← carried it"}
        </motion.div>
      )}
      {wk && (
        <motion.div
          className="absolute t-critic text-[17px] text-flare whitespace-nowrap drop-shadow-[0_1px_6px_rgba(0,0,0,.35)]"
          style={{ top: `${Math.min(94, (wk.box[1] + wk.box[3] * 0.84) * 100 + 1.5)}%`, left: `${Math.max(2, (wk.box[0] + wk.box[2] * 0.1) * 100)}%` }}
          initial={{ opacity: 0 }}
          animate={inView ? { opacity: 1 } : undefined}
          transition={{ delay: delay + 1.5 }}
        >
          hmm.
        </motion.div>
      )}
    </div>
  );
}

/* ───────── Box score ───────── */

export function BoxScore({ cats }: { cats: Critique["cats"] }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const max = Math.max(...Object.values(cats));
  const min = Math.min(...Object.values(cats));
  return (
    <div ref={ref} className="flex flex-col">
      {CATEGORIES.map((c, i) => {
        const v = cats[c.id];
        const hi = v === max;
        const lo = v === min;
        return (
          <div key={c.id} className="flex items-center gap-4 py-3 border-t border-line">
            <span className="w-[118px] t-wide text-[12.5px] uppercase tracking-[0.03em]">{c.name}</span>
            <div className="flex-1 h-[6px] bg-ink-4 relative">
              <motion.div
                className={`absolute inset-y-0 left-0 ${hi ? "bg-flare" : "bg-ink"}`}
                initial={{ width: reduce ? `${v}%` : 0 }}
                animate={inView ? { width: `${v}%` } : undefined}
                transition={{ duration: reduce ? 0 : 0.9, delay: reduce ? 0 : i * 0.08, ease: [0.2, 0.8, 0.2, 1] }}
              />
            </div>
            <span className="t-cond text-[24px] w-9 text-right">{v}</span>
            <span className="t-label w-10 text-ink-3" style={{ fontSize: 9 }}>
              {hi ? "Best" : lo ? "Worst" : ""}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* ───────── The critic's notes ───────── */

export function CriticNotes({ c, intensity, fit }: { c: Critique; intensity: Intensity; fit: Fit }) {
  const T = SECTION_TITLES[intensity];
  const items = [
    { k: T.carried, v: c.carried, n: "01" },
    { k: T.held, v: c.held, n: "02" },
    { k: T.fix, v: c.fix, n: "03" },
    { k: T.dest, v: c.destination, n: "04" },
  ];
  return (
    <div className="flex flex-col">
      {items.map((it) => (
        <div key={it.n} className="grid grid-cols-[34px_1fr] py-4 border-t border-line">
          <span className="t-label text-flare pt-1">{it.n}</span>
          <div>
            <Label className="mb-1.5">{it.k}</Label>
            <p className={`${it.n === "04" ? "t-critic text-[21px] leading-[1.15]" : "text-[16.5px] leading-snug font-medium"}`}>{it.v}</p>
          </div>
        </div>
      ))}
      {fit.garments?.length > 0 && (
        <div className="grid grid-cols-[34px_1fr] py-4 border-t border-line">
          <span className="t-label text-flare pt-1">05</span>
          <div>
            <Label className="mb-2.5">Identified</Label>
            <div className="flex flex-col gap-1.5">
              {fit.garments.map((g, i) => (
                <div key={i} className="flex items-baseline gap-3 text-[14px]">
                  <span className="t-wide uppercase text-[12px] tracking-[0.04em] w-[84px] shrink-0">{g.label}</span>
                  <span className="text-ink-2">{g.detail || "—"}</span>
                </div>
              ))}
            </div>
            {fit.palette?.length > 0 && (
              <div className="flex items-center gap-3 mt-4">
                <Swatches colors={fit.palette} size={18} />
                <span className="t-label text-ink-3">Palette</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
