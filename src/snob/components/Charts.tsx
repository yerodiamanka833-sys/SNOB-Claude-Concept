"use client";
/**
 * Charts in the Health / Fitness idiom: thin marks (2px lines, rounded data
 * ends), Flare as the one series colour, a recessive hairline grid, axis text
 * in caption-2, and selective direct labels.
 *
 * Scrubbing: pointer-down shows the crosshair and callout on the same frame,
 * pointer capture keeps it while dragging, a tap (no drag) opens the day.
 * Arrow keys step through points when the chart has focus.
 */
import { motion, useReducedMotion } from "framer-motion";
import { useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as RPointerEvent } from "react";
import { parseISO } from "../lib/time";
import { springs, fade } from "../apple/motion";
import { FitImg } from "./Bits";
import { tick } from "../lib/feedback";

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(340);
  useLayoutEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(ref.current);
    setW(ref.current.clientWidth || 340);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const FULL_WD: Record<string, string> = { SUN: "Sunday", MON: "Monday", TUE: "Tuesday", WED: "Wednesday", THU: "Thursday", FRI: "Friday", SAT: "Saturday" };
const monthDay = (iso: string) => {
  const d = parseISO(iso);
  return `${MON[d.getUTCMonth()]} ${d.getUTCDate()}`;
};
const dayDate = (iso: string) => `${WD[parseISO(iso).getUTCDay()]}, ${monthDay(iso)}`;

/** halo in the card colour so a label stays legible where it crosses a line */
const halo = { paintOrder: "stroke", stroke: "var(--card)", strokeWidth: 4, strokeLinejoin: "round" } as const;
const axisText = "t-caption-2";

/** Shared scrub gesture: instant on pointer-down, captured while dragging, tap = commit. */
function useScrub(count: number, indexAt: (clientX: number) => number, onCommit?: (i: number) => void) {
  const [sel, setSel] = useState<number | null>(null);
  const cur = useRef<number | null>(null);
  const press = useRef<{ x0: number; moved: boolean } | null>(null);
  const select = (i: number) => {
    if (cur.current === i) return;
    cur.current = i;
    tick(0.2);
    setSel(i);
  };
  const clear = () => {
    cur.current = null;
    setSel(null);
  };
  const handlers = {
    onPointerDown: (e: RPointerEvent<HTMLDivElement>) => {
      if (!count || (e.pointerType === "mouse" && e.button !== 0)) return;
      e.currentTarget.setPointerCapture?.(e.pointerId);
      press.current = { x0: e.clientX, moved: false };
      select(indexAt(e.clientX));
    },
    onPointerMove: (e: RPointerEvent<HTMLDivElement>) => {
      if (!count) return;
      const p = press.current;
      if (p) {
        if (Math.abs(e.clientX - p.x0) > 6) p.moved = true;
        select(indexAt(e.clientX));
      } else if (e.pointerType === "mouse") {
        select(indexAt(e.clientX));
      }
    },
    onPointerUp: (e: RPointerEvent<HTMLDivElement>) => {
      const p = press.current;
      press.current = null;
      if (p && !p.moved && count) onCommit?.(indexAt(e.clientX));
      if (e.pointerType !== "mouse") clear();
    },
    onPointerCancel: () => {
      press.current = null;
      clear();
    },
    onPointerLeave: (e: RPointerEvent<HTMLDivElement>) => {
      if (!press.current && e.pointerType === "mouse") clear();
    },
    onKeyDown: (e: KeyboardEvent<HTMLDivElement>) => {
      if (!count) return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        const d = e.key === "ArrowRight" ? 1 : -1;
        select(Math.max(0, Math.min(count - 1, (cur.current ?? (d > 0 ? -1 : count)) + d)));
      } else if ((e.key === "Enter" || e.key === " ") && cur.current != null) {
        e.preventDefault();
        onCommit?.(cur.current);
      } else if (e.key === "Escape") clear();
    },
    onBlur: clear,
  };
  return [sel, handlers] as const;
}

/* ───────── Form line: daily AI score with scrubbing crosshair ───────── */

export type Point = { date: string; score: number; fitId?: string };

export function FormChart({ data, height = 180, min = 60, max = 100, onPick }: { data: Point[]; height?: number; min?: number; max?: number; onPick?: (p: Point) => void }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const reduce = useReducedMotion();
  const gid = useId();
  // top band holds the scrub callout so it never sits on the line
  const few = data.length <= 8;
  const pad = { l: few ? 16 : 2, r: few ? 40 : 28, t: 44, b: 22 };
  const iw = Math.max(10, w - pad.l - pad.r);
  const ih = Math.max(10, height - pad.t - pad.b);
  const x = (i: number) => pad.l + (data.length <= 1 ? iw / 2 : (i / (data.length - 1)) * iw);
  const y = (v: number) => pad.t + ih - ((Math.max(min, Math.min(max, v)) - min) / (max - min)) * ih;
  const path = useMemo(() => {
    if (!data.length) return "";
    // Catmull–Rom → Bézier, low tension, so the line reads as a trend, not a zigzag
    const pts = data.map((d, i) => [x(i), y(d.score)] as const);
    let d = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] ?? pts[i];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[i + 2] ?? p2;
      const t = 0.16;
      d += ` C${p1[0] + (p2[0] - p0[0]) * t},${p1[1] + (p2[1] - p0[1]) * t} ${p2[0] - (p3[0] - p1[0]) * t},${p2[1] - (p3[1] - p1[1]) * t} ${p2[0]},${p2[1]}`;
    }
    return d;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, w, height, min, max]);
  const base = pad.t + ih;
  const area = path ? `${path} L${x(data.length - 1)},${base} L${x(0)},${base} Z` : "";
  const best = data.reduce((b, d, i) => (d.score > (data[b]?.score ?? -1) ? i : b), 0);
  const last = data.length - 1;

  const indexAt = (clientX: number) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r || data.length <= 1) return 0;
    const i = Math.round(((clientX - r.left - pad.l) / iw) * (data.length - 1));
    return Math.max(0, Math.min(data.length - 1, i));
  };
  const [sel, handlers] = useScrub(data.length, indexAt, (i) => data[i] && onPick?.(data[i]));
  const h = sel != null ? data[sel] : null;
  const CW = 128;

  const grid = [70, 80].filter((g) => g > min && g < max);
  const ticks = [min, 70, 80, 90].filter((g) => g >= min && g <= max);
  const xLabels: { i: number; text: string; anchor: "start" | "middle" | "end" }[] =
    few
      ? data.map((d, i) => ({ i, text: WD[parseISO(d.date).getUTCDay()], anchor: "middle" as const }))
      : [
          { i: 0, text: monthDay(data[0].date), anchor: "start" },
          { i: Math.round(last / 2), text: monthDay(data[Math.round(last / 2)].date), anchor: "middle" },
          { i: last, text: monthDay(data[last].date), anchor: "end" },
        ];

  const draw = reduce ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: fade } : { initial: { pathLength: 0 }, animate: { pathLength: 1 }, transition: { type: "spring" as const, visualDuration: 0.7, bounce: 0 } };

  return (
    <div
      ref={ref}
      {...handlers}
      tabIndex={0}
      role="img"
      aria-label={data.length ? `Daily score, ${data.length} fits from ${monthDay(data[0].date)} to ${monthDay(data[last].date)}. Best ${data[best].score} on ${dayDate(data[best].date)}. Arrow keys step through days, Enter opens one.` : "No fits in this range"}
      className="relative select-none touch-pan-y outline-none rounded-[10px] cursor-crosshair"
      style={{ height }}
    >
      <svg width={w} height={height} className="block overflow-visible" aria-hidden>
        <defs>
          <linearGradient id={`${gid}-fill`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="var(--tint)" stopOpacity="0.2" />
            <stop offset="1" stopColor="var(--tint)" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* recessive grid: solid hairlines, labels on the trailing edge */}
        <line x1={pad.l} x2={pad.l + iw} y1={base} y2={base} stroke="var(--separator)" strokeWidth={1} />
        {grid.map((g) => (
          <line key={g} x1={pad.l} x2={pad.l + iw} y1={y(g)} y2={y(g)} stroke="var(--separator)" strokeWidth={1} opacity={0.7} />
        ))}
        {ticks.map((g) => (
          <text key={g} x={pad.l + iw + 6} y={y(g) + 3.5} className={`${axisText} t-num`} style={{ fill: "var(--label-3)" }}>
            {g}
          </text>
        ))}
        {/* reference line: Elite starts at 90 */}
        {max > 90 && (
          <>
            <line x1={pad.l} x2={pad.l + iw} y1={y(90)} y2={y(90)} stroke="var(--label-3)" strokeWidth={1.5} strokeDasharray="6 4" />
            <text x={pad.l + 2} y={y(90) - 6} className={axisText} style={{ fill: "var(--label-2)", fontWeight: 600, ...halo }}>
              Elite
            </text>
          </>
        )}

        {path && (
          <g key={`${data.length}-${data[0]?.date}`}>
            <motion.path d={area} fill={`url(#${gid}-fill)`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={reduce ? fade : { duration: 0.5, delay: 0.15 }} />
            <motion.path d={path} fill="none" stroke="var(--tint)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" {...draw} />
          </g>
        )}

        {/* selective direct labels: the best day, and today at the end */}
        {data[best] && h == null && (
          <g>
            <circle cx={x(best)} cy={y(data[best].score)} r={4} fill="var(--tint)" stroke="var(--card)" strokeWidth={2} />
            <text
              x={Math.max(pad.l + 10, Math.min(x(best), pad.l + iw - 10))}
              y={y(data[best].score) - 10}
              textAnchor="middle"
              className="t-caption-1 t-num"
              style={{ fill: "var(--label)", fontWeight: 700, ...halo }}
            >
              {data[best].score}
            </text>
          </g>
        )}
        {last > 0 && last !== best && h == null && <circle cx={x(last)} cy={y(data[last].score)} r={4} fill="var(--tint)" stroke="var(--card)" strokeWidth={2} />}

        {h && sel != null && (
          <g>
            <line x1={x(sel)} x2={x(sel)} y1={pad.t - 6} y2={base} stroke="var(--label-2)" strokeWidth={1} />
            <circle cx={x(sel)} cy={y(h.score)} r={5.5} fill="var(--tint)" stroke="var(--card)" strokeWidth={2.5} />
          </g>
        )}

        {xLabels.map((l) => (
          <text
            key={l.i}
            x={l.anchor === "middle" ? x(l.i) : l.anchor === "start" ? pad.l : pad.l + iw}
            y={height - 5}
            textAnchor={l.anchor}
            className={axisText}
            style={{ fill: sel === l.i ? "var(--label)" : "var(--label-3)", fontWeight: sel === l.i ? 600 : 500 }}
          >
            {l.text}
          </text>
        ))}
      </svg>

      {h && sel != null && (
        <div
          className="absolute top-0 pointer-events-none flex items-center gap-2 h-[34px] pl-[5px] pr-3 rounded-[10px] bg-fill-2"
          style={{ left: Math.max(0, Math.min(w - CW, x(sel) - CW / 2)), width: CW }}
        >
          {h.fitId ? (
            <div className="w-6 h-6 rounded-[6px] overflow-hidden shrink-0 bg-fill">
              <FitImg fit={h.fitId} thumb className="w-full h-full" position="50% 25%" alt="" />
            </div>
          ) : null}
          <div className="min-w-0 leading-none">
            <div className="t-caption-2 text-label-2 truncate">{dayDate(h.date)}</div>
            <div className="t-score text-[17px] text-label mt-[2px]">{h.score}</div>
          </div>
        </div>
      )}
      <span className="sr-only" aria-live="polite">
        {h ? `${dayDate(h.date)}: ${h.score}` : ""}
      </span>
    </div>
  );
}

/* ───────── Day of week: range (min–max) capsule + average dot ───────── */

export function DayRange({ days, height = 150 }: { days: { label: string; avg: number; min: number; max: number; n: number }[]; height?: number }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const reduce = useReducedMotion();
  // fit the domain to the data (in steps of 5) so the ranges read; the average line carries the scale
  const seen = days.filter((d) => d.n > 0);
  const min = seen.length ? Math.max(0, Math.floor((Math.min(...seen.map((d) => d.min)) - 4) / 5) * 5) : 60;
  const max = seen.length ? Math.min(100, Math.ceil((Math.max(...seen.map((d) => d.max)) + 4) / 5) * 5) : 100;
  const pad = { t: 44, b: 22, r: 44 }; // right gutter holds the average label so it never collides with a mark
  const ih = Math.max(10, height - pad.t - pad.b);
  const y = (v: number) => pad.t + ih - ((Math.max(min, Math.min(max, v)) - min) / (max - min)) * ih;
  const col = Math.max(10, (w - pad.r) / Math.max(1, days.length));
  const top = days.reduce((b, d, i) => (d.avg > days[b].avg ? i : b), 0);
  const total = days.reduce((a, d) => a + d.n, 0);
  const overall = days.reduce((a, d) => a + d.avg * d.n, 0) / Math.max(1, total);
  const indexAt = (clientX: number) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return 0;
    return Math.max(0, Math.min(days.length - 1, Math.floor((clientX - r.left) / col)));
  };
  const [sel, handlers] = useScrub(days.length, indexAt);
  const sd = sel != null ? days[sel] : null;
  const CW = 148;
  const BAR = 10;

  return (
    <div
      ref={ref}
      {...handlers}
      tabIndex={0}
      role="img"
      aria-label={`Score by day of week. ${days.map((d) => `${FULL_WD[d.label] ?? d.label}: average ${Math.round(d.avg)}, range ${d.min} to ${d.max}`).join(". ")}. Overall average ${overall.toFixed(1)}.`}
      style={{ height }}
      className="relative select-none touch-pan-y outline-none rounded-[10px]"
    >
      <svg width={w} height={height} className="block overflow-visible" aria-hidden>
        <line x1={0} x2={w - pad.r + 4} y1={pad.t + ih} y2={pad.t + ih} stroke="var(--separator)" strokeWidth={1} />
        {days.map((d, i) => {
          const cx = col * i + col / 2;
          const hot = i === top;
          const on = sel === i;
          const y1 = y(d.max);
          const y2 = Math.max(y(d.min), y1 + BAR);
          return (
            <g key={d.label}>
              {on && <rect x={cx - col / 2 + 2} y={pad.t - 8} width={col - 4} height={ih + 8} rx={8} fill="var(--fill)" />}
              {d.n > 0 && (
                <>
                  <motion.rect
                    x={cx - BAR / 2}
                    width={BAR}
                    rx={BAR / 2}
                    fill={hot ? "var(--tint)" : "var(--label-4)"}
                    initial={reduce ? { opacity: 0, attrY: y1, height: y2 - y1 } : { attrY: y(d.avg) - BAR / 2, height: BAR }}
                    animate={{ opacity: 1, attrY: y1, height: y2 - y1 }}
                    transition={reduce ? fade : { ...springs.surface, delay: i * 0.03 }}
                  />
                  <circle cx={cx} cy={y(d.avg)} r={4.5} fill="var(--label)" stroke="var(--card)" strokeWidth={2} />
                </>
              )}
              {hot && d.n > 0 && sel == null && (
                <text x={cx} y={y1 - 8} textAnchor="middle" className="t-caption-1 t-num" style={{ fill: "var(--label)", fontWeight: 700 }}>
                  {Math.round(d.avg)}
                </text>
              )}
              <text
                x={cx}
                y={height - 5}
                textAnchor="middle"
                className={axisText}
                style={{ fill: hot || on ? "var(--label)" : "var(--label-3)", fontWeight: hot || on ? 700 : 500 }}
              >
                {d.label.slice(0, 1)}
              </text>
            </g>
          );
        })}
        {/* reference line: your overall average, named at its end */}
        <line x1={0} x2={w - pad.r + 4} y1={y(overall)} y2={y(overall)} stroke="var(--label-3)" strokeWidth={1.5} strokeDasharray="6 4" />
        <text x={w} y={y(overall) - 3} textAnchor="end" className={axisText} style={{ fill: "var(--label-2)" }}>
          Avg
        </text>
        <text x={w} y={y(overall) + 10} textAnchor="end" className="t-caption-1 t-num" style={{ fill: "var(--label)", fontWeight: 600 }}>
          {overall.toFixed(1)}
        </text>
      </svg>

      {sd && sel != null && (
        <div
          className="absolute top-0 pointer-events-none h-[34px] px-2.5 rounded-[10px] bg-fill-2 flex flex-col justify-center leading-none"
          style={{ left: Math.max(0, Math.min(w - CW, col * sel + col / 2 - CW / 2)), width: CW }}
        >
          <div className="t-caption-2 text-label-2 truncate">
            {FULL_WD[sd.label] ?? sd.label} · {sd.n} {sd.n === 1 ? "fit" : "fits"}
          </div>
          <div className="t-caption-1 text-label font-semibold t-num mt-[3px] truncate">{sd.n ? `Avg ${Math.round(sd.avg)} · ${sd.min}–${sd.max}` : "No fits yet"}</div>
        </div>
      )}
      <span className="sr-only" aria-live="polite">
        {sd ? `${FULL_WD[sd.label] ?? sd.label}: average ${Math.round(sd.avg)}, range ${sd.min} to ${sd.max}` : ""}
      </span>
    </div>
  );
}

/* ───────── Category pentagon ───────── */

export function Radar({ values, labels, size = 230 }: { values: number[]; labels: string[]; size?: number }) {
  const reduce = useReducedMotion();
  const cx = size / 2;
  const cy = size / 2 + 4;
  const R = size / 2 - 44;
  const ang = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / values.length;
  const pt = (i: number, v: number) => [cx + Math.cos(ang(i)) * R * (v / 100), cy + Math.sin(ang(i)) * R * (v / 100)] as const;
  const poly = (v: number) => values.map((_, i) => pt(i, v).join(",")).join(" ");
  const shapeAt = (k: number) => values.map((v, i) => pt(i, v * k).join(",")).join(" ");
  const shape = shapeAt(1);
  return (
    <svg width={size} height={size + 8} className="block mx-auto overflow-visible" role="img" aria-label={labels.map((l, i) => `${l} ${values[i]}`).join(", ")}>
      {[25, 50, 75, 100].map((g) => (
        <polygon key={g} points={poly(g)} fill={g === 100 ? "var(--fill)" : "none"} stroke="var(--separator)" strokeWidth={1} strokeLinejoin="round" />
      ))}
      {values.map((_, i) => {
        const [x2, y2] = pt(i, 100);
        return <line key={i} x1={cx} y1={cy} x2={x2} y2={y2} stroke="var(--separator)" strokeWidth={1} />;
      })}
      {/* grows out from the centre: the polygon's points and the dots morph from 60% */}
      <motion.polygon
        fill="var(--tint)"
        fillOpacity={0.16}
        stroke="var(--tint)"
        strokeWidth={2}
        strokeLinejoin="round"
        initial={reduce ? { opacity: 0, points: shape } : { opacity: 0, points: shapeAt(0.6) }}
        animate={{ opacity: 1, points: shape }}
        transition={reduce ? fade : springs.surface}
      />
      {values.map((v, i) => {
        const [px, py] = pt(i, v);
        const [sx, sy] = pt(i, v * 0.6);
        return (
          <motion.circle
            key={i}
            r={3.5}
            fill="var(--tint)"
            stroke="var(--card)"
            strokeWidth={2}
            initial={reduce ? { opacity: 0, cx: px, cy: py } : { opacity: 0, cx: sx, cy: sy }}
            animate={{ opacity: 1, cx: px, cy: py }}
            transition={reduce ? fade : springs.surface}
          />
        );
      })}
      {values.map((v, i) => {
        const [vx, vy] = pt(i, 100);
        const dx = vx - cx;
        const dy = vy - cy;
        // lower vertices take their label underneath, upper ones beside
        const below = dy > R * 0.3;
        const anchor = Math.abs(dx) < 8 || below ? "middle" : dx > 0 ? "start" : "end";
        const lx = below ? vx + dx * 0.08 : vx + Math.sign(dx) * (Math.abs(dx) < 8 ? 0 : 10);
        const ly = below ? vy + 20 : dy < -R * 0.9 ? vy - 24 : vy - 2;
        return (
          <g key={i}>
            <text x={lx} y={ly} textAnchor={anchor} className="t-caption-1" style={{ fill: "var(--label-2)" }}>
              {labels[i]}
            </text>
            <text x={lx} y={ly + 17} textAnchor={anchor} className="t-score" style={{ fontSize: 17, fill: "var(--label)" }}>
              {v}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/* ───────── Sparkline ───────── */

export function Spark({ values, width = 92, height = 28, highlightLast = true }: { values: number[]; width?: number; height?: number; highlightLast?: boolean }) {
  if (values.length < 2) return null;
  const lo = Math.min(...values) - 2;
  const hi = Math.max(...values) + 2;
  const x = (i: number) => 3 + (i / (values.length - 1)) * (width - 8);
  const y = (v: number) => 4 + (1 - (v - lo) / (hi - lo)) * (height - 8);
  const d = values.map((v, i) => `${i ? "L" : "M"}${x(i)},${y(v)}`).join(" ");
  const last = values[values.length - 1];
  return (
    <svg width={width} height={height} className="block overflow-visible" aria-hidden>
      <path d={d} fill="none" stroke="var(--label-3)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      {highlightLast && <circle cx={x(values.length - 1)} cy={y(last)} r={4} fill={last >= 90 ? "var(--tint)" : "var(--label)"} stroke="var(--card)" strokeWidth={2} />}
    </svg>
  );
}

/* ───────── Spectrum meter (taste) ───────── */

export function Spectrum({ value, left, right, label }: { value: number; left: string; right: string; label?: string }) {
  const reduce = useReducedMotion();
  const v = Math.max(0, Math.min(100, value));
  return (
    <div role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v)} aria-label={`${left} to ${right}`}>
      <div className="relative h-5">
        {/* four-part capsule track, 2px gaps */}
        <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-2 flex gap-[2px]">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={`flex-1 bg-fill-2 ${i === 0 ? "rounded-l-full" : ""} ${i === 3 ? "rounded-r-full" : ""}`} />
          ))}
        </div>
        <motion.div
          className="absolute top-1/2 w-4 h-4 -mt-2 -ml-2 rounded-full bg-tint shadow-[0_0_0_3px_var(--card),0_1px_4px_rgb(7_12_31/0.25)]"
          initial={{ left: reduce ? `${v}%` : "50%" }}
          animate={{ left: `${v}%` }}
          transition={reduce ? { duration: 0 } : springs.move}
        />
      </div>
      <div className="flex justify-between t-caption-1 text-label-2 mt-1.5">
        <span>{left}</span>
        {label && <span className="text-label font-semibold">{label}</span>}
        <span>{right}</span>
      </div>
    </div>
  );
}

/* ───────── Head-to-head mirrored bars ───────── */

export function MirrorBars({ rows, leftName, rightName }: { rows: { label: string; a: number; b: number }[]; leftName: string; rightName: string }) {
  const reduce = useReducedMotion();
  const grow = (pct: number) =>
    reduce
      ? { initial: { width: `${pct}%`, opacity: 0 }, animate: { width: `${pct}%`, opacity: 1 }, transition: fade }
      : { initial: { width: "0%" }, animate: { width: `${pct}%` }, transition: springs.surface };
  return (
    <div>
      <div className="flex justify-between t-footnote font-semibold text-label mb-3">
        <span className="flex items-center gap-1.5 min-w-0">
          <i className="w-3 h-[3px] rounded-full bg-tint inline-block shrink-0" aria-hidden /> <span className="truncate">{leftName}</span>
        </span>
        <span className="flex items-center gap-1.5 min-w-0">
          <span className="truncate">{rightName}</span> <i className="w-3 h-[3px] rounded-full bg-label-3 inline-block shrink-0" aria-hidden />
        </span>
      </div>
      <div className="flex flex-col gap-3.5">
        {rows.map((r) => {
          const aWin = r.a > r.b;
          const bWin = r.b > r.a;
          return (
            <div key={r.label} aria-label={`${r.label}: ${leftName} ${r.a}, ${rightName} ${r.b}`} role="group">
              <div className="flex items-baseline justify-between mb-1.5">
                <span className={`t-score text-[17px] ${aWin ? "text-label" : "text-label-3"}`}>{r.a}</span>
                <span className="t-footnote text-label-2">{r.label}</span>
                <span className={`t-score text-[17px] ${bWin ? "text-label" : "text-label-3"}`}>{r.b}</span>
              </div>
              {/* bars grow out from a shared centre; rounded at the data end, square at the baseline */}
              <div className="flex gap-[2px] h-[6px]">
                <div className="flex-1 flex justify-end">
                  <motion.div className="h-full bg-tint rounded-l-full" {...grow(r.a)} />
                </div>
                <div className="flex-1">
                  <motion.div className="h-full bg-label-3 rounded-r-full" {...grow(r.b)} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
