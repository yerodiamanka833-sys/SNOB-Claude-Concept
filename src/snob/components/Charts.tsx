"use client";
import { motion, useReducedMotion } from "framer-motion";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { fmtShort } from "../lib/time";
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

/* ───────── Form line: daily AI score with scrubbing crosshair ───────── */

export type Point = { date: string; score: number; fitId?: string };

export function FormChart({ data, height = 180, min = 60, max = 100, onPick }: { data: Point[]; height?: number; min?: number; max?: number; onPick?: (p: Point) => void }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const reduce = useReducedMotion();
  const [hover, setHover] = useState<number | null>(null);
  const pad = { l: 26, r: 10, t: 16, b: 22 };
  const iw = Math.max(10, w - pad.l - pad.r);
  const ih = height - pad.t - pad.b;
  const x = (i: number) => pad.l + (data.length <= 1 ? iw / 2 : (i / (data.length - 1)) * iw);
  const y = (v: number) => pad.t + ih - ((Math.max(min, Math.min(max, v)) - min) / (max - min)) * ih;
  const path = useMemo(() => {
    if (!data.length) return "";
    // monotone-ish smoothing (Catmull–Rom → Bézier, low tension)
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
  const area = path ? `${path} L${x(data.length - 1)},${pad.t + ih} L${x(0)},${pad.t + ih} Z` : "";
  const best = data.reduce((b, d, i) => (d.score > (data[b]?.score ?? -1) ? i : b), 0);

  const onMove = (clientX: number) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const rel = clientX - r.left - pad.l;
    const i = Math.round((rel / iw) * (data.length - 1));
    const ci = Math.max(0, Math.min(data.length - 1, i));
    if (ci !== hover) {
      setHover(ci);
      tick(0.2);
    }
  };
  const h = hover != null ? data[hover] : null;

  return (
    <div ref={ref} className="relative select-none touch-pan-y" style={{ height }}>
      <svg
        width={w}
        height={height}
        className="block overflow-visible"
        onPointerMove={(e) => onMove(e.clientX)}
        onPointerDown={(e) => onMove(e.clientX)}
        onPointerLeave={() => setHover(null)}
        onClick={() => h && onPick?.(h)}
        role="img"
        aria-label={`Daily score, ${data.length} fits. Best ${data[best]?.score}.`}
      >
        <defs>
          <linearGradient id="form-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="var(--ink)" stopOpacity="0.12" />
            <stop offset="1" stopColor="var(--ink)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[70, 80, 90].map((g) => (
          <g key={g}>
            <line x1={pad.l} x2={pad.l + iw} y1={y(g)} y2={y(g)} stroke="var(--line)" strokeDasharray={g === 90 ? "0" : "2 4"} />
            <text x={pad.l - 6} y={y(g) + 3} textAnchor="end" className="t-label" style={{ fontSize: 9, fill: "var(--ink-3)", letterSpacing: 0 }}>
              {g}
            </text>
          </g>
        ))}
        <text x={pad.l + iw} y={y(90) - 5} textAnchor="end" className="t-label" style={{ fontSize: 8.5, fill: "var(--ink-3)" }}>
          ELITE
        </text>
        <motion.path d={area} fill="url(#form-fill)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: reduce ? 0 : 0.8 }} />
        <motion.path
          d={path}
          fill="none"
          stroke="var(--ink)"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
          initial={{ pathLength: reduce ? 1 : 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: reduce ? 0 : 1.4, ease: [0.3, 0.7, 0.2, 1] }}
        />
        {data.map((d, i) =>
          d.score >= 90 ? <circle key={d.date} cx={x(i)} cy={y(d.score)} r={4} fill="var(--flare)" stroke="var(--bg)" strokeWidth={2} /> : null,
        )}
        {/* direct label on the personal best (relief for flare's contrast) */}
        {data[best] && hover == null && (
          <text x={Math.min(x(best), pad.l + iw - 14)} y={y(data[best].score) - 9} textAnchor="middle" className="t-cond" style={{ fontSize: 15, fill: "var(--ink)" }}>
            {data[best].score}
          </text>
        )}
        {h && hover != null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={pad.t - 6} y2={pad.t + ih} stroke="var(--ink)" strokeWidth={1} />
            <circle cx={x(hover)} cy={y(h.score)} r={5} fill={h.score >= 90 ? "var(--flare)" : "var(--ink)"} stroke="var(--bg)" strokeWidth={2} />
          </g>
        )}
        <text x={pad.l} y={height - 4} className="t-label" style={{ fontSize: 9, fill: "var(--ink-3)" }}>
          {data[0] ? fmtShort(data[0].date) : ""}
        </text>
        <text x={pad.l + iw} y={height - 4} textAnchor="end" className="t-label" style={{ fontSize: 9, fill: "var(--ink-3)" }}>
          {data.length ? fmtShort(data[data.length - 1].date) : ""}
        </text>
      </svg>
      {h && hover != null && (
        <div
          className="absolute pointer-events-none flex items-center gap-2 bg-ink text-bg pl-1 pr-3 py-1 rounded-full shadow-lg"
          style={{ left: Math.max(0, Math.min(w - 150, x(hover) - 70)), top: -30 }}
        >
          {h.fitId && (
            <div className="w-6 h-6 rounded-full overflow-hidden">
              <FitImg fit={h.fitId} thumb className="w-full h-full" position="50% 25%" alt="" />
            </div>
          )}
          <span className="t-label text-bg/70" style={{ color: "inherit", opacity: 0.7 }}>
            {fmtShort(h.date)}
          </span>
          <span className="t-cond text-[18px]">{h.score}</span>
        </div>
      )}
    </div>
  );
}

/* ───────── Day of week: range (min–max) + average dot ───────── */

export function DayRange({ days, height = 150 }: { days: { label: string; avg: number; min: number; max: number; n: number }[]; height?: number }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const min = 60;
  const max = 100;
  const pad = { t: 22, b: 22 };
  const ih = height - pad.t - pad.b;
  const y = (v: number) => pad.t + ih - ((Math.max(min, Math.min(max, v)) - min) / (max - min)) * ih;
  const gutter = 40; // right gutter holds the AVG label so it never collides with a data point
  const col = (w - gutter) / days.length;
  const top = days.reduce((b, d, i) => (d.avg > days[b].avg ? i : b), 0);
  const overall = days.reduce((a, d) => a + d.avg * d.n, 0) / Math.max(1, days.reduce((a, d) => a + d.n, 0));
  return (
    <div ref={ref} style={{ height }} className="relative">
      <svg width={w} height={height} className="block" role="img" aria-label="Average score by day of week">
        <line x1={0} x2={w - gutter + 4} y1={y(overall)} y2={y(overall)} stroke="var(--ink-3)" strokeDasharray="2 4" />
        <text x={w} y={y(overall) - 2} textAnchor="end" className="t-label" style={{ fontSize: 8.5, fill: "var(--ink-3)" }}>
          AVG
        </text>
        <text x={w} y={y(overall) + 9} textAnchor="end" className="t-label" style={{ fontSize: 8.5, fill: "var(--ink-2)" }}>
          {overall.toFixed(1)}
        </text>
        {days.map((d, i) => {
          const cx = col * i + col / 2;
          const hot = i === top;
          return (
            <g key={d.label}>
              {d.n > 0 && (
                <>
                  <line x1={cx} x2={cx} y1={y(d.max)} y2={y(d.min)} stroke={hot ? "var(--flare)" : "var(--ink-4)"} strokeWidth={2} strokeLinecap="round" />
                  <circle cx={cx} cy={y(d.avg)} r={hot ? 6 : 4.5} fill={hot ? "var(--flare)" : "var(--ink)"} stroke="var(--bg)" strokeWidth={2} />
                  <text x={cx} y={y(d.max) - 8} textAnchor="middle" className="t-cond" style={{ fontSize: hot ? 17 : 14, fill: "var(--ink)" }}>
                    {Math.round(d.avg)}
                  </text>
                </>
              )}
              <text x={cx} y={height - 5} textAnchor="middle" className="t-label" style={{ fontSize: 9, fill: hot ? "var(--ink)" : "var(--ink-3)", fontWeight: hot ? 700 : 500 }}>
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/* ───────── Category pentagon ───────── */

export function Radar({ values, labels, size = 230 }: { values: number[]; labels: string[]; size?: number }) {
  const reduce = useReducedMotion();
  const cx = size / 2;
  const cy = size / 2 + 6;
  const R = size / 2 - 38;
  const ang = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / values.length;
  const pt = (i: number, v: number) => [cx + Math.cos(ang(i)) * R * (v / 100), cy + Math.sin(ang(i)) * R * (v / 100)];
  const poly = (v: number) => values.map((_, i) => pt(i, v).join(",")).join(" ");
  const shape = values.map((v, i) => pt(i, v).join(",")).join(" ");
  return (
    <svg width={size} height={size + 10} className="block mx-auto overflow-visible" role="img" aria-label={labels.map((l, i) => `${l} ${values[i]}`).join(", ")}>
      {[25, 50, 75, 100].map((g) => (
        <polygon key={g} points={poly(g)} fill="none" stroke="var(--line)" strokeWidth={1} />
      ))}
      {values.map((_, i) => {
        const [x2, y2] = pt(i, 100);
        return <line key={i} x1={cx} y1={cy} x2={x2} y2={y2} stroke="var(--line)" />;
      })}
      <motion.polygon
        points={shape}
        fill="var(--flare)"
        fillOpacity={0.16}
        stroke="var(--flare)"
        strokeWidth={2}
        strokeLinejoin="round"
        initial={{ scale: reduce ? 1 : 0.2, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        style={{ transformOrigin: `${cx}px ${cy}px` }}
        transition={{ duration: reduce ? 0 : 0.9, ease: [0.2, 0.8, 0.2, 1] }}
      />
      {values.map((v, i) => {
        const [lx, ly] = pt(i, 128);
        const anchor = Math.abs(lx - cx) < 8 ? "middle" : lx > cx ? "start" : "end";
        return (
          <g key={i}>
            <text x={lx} y={ly - 4} textAnchor={anchor} className="t-label" style={{ fontSize: 8.5, fill: "var(--ink-2)" }}>
              {labels[i].toUpperCase()}
            </text>
            <text x={lx} y={ly + 13} textAnchor={anchor} className="t-cond" style={{ fontSize: 17, fill: "var(--ink)" }}>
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
  const x = (i: number) => 2 + (i / (values.length - 1)) * (width - 6);
  const y = (v: number) => 3 + (1 - (v - lo) / (hi - lo)) * (height - 6);
  const d = values.map((v, i) => `${i ? "L" : "M"}${x(i)},${y(v)}`).join(" ");
  const last = values[values.length - 1];
  return (
    <svg width={width} height={height} className="block overflow-visible" aria-hidden>
      <path d={d} fill="none" stroke="var(--ink-2)" strokeWidth={1.6} strokeLinejoin="round" />
      {highlightLast && <circle cx={x(values.length - 1)} cy={y(last)} r={3.5} fill={last >= 90 ? "var(--flare)" : "var(--ink)"} stroke="var(--bg)" strokeWidth={1.5} />}
    </svg>
  );
}

/* ───────── Spectrum meter (taste) ───────── */

export function Spectrum({ value, left, right, label }: { value: number; left: string; right: string; label?: string }) {
  const reduce = useReducedMotion();
  return (
    <div>
      <div className="relative h-8">
        <div className="absolute left-0 right-0 top-1/2 h-px bg-ink-4" />
        {[0, 25, 50, 75, 100].map((t) => (
          <div key={t} className="absolute top-1/2 -translate-y-1/2 w-px h-2.5 bg-ink-4" style={{ left: `${t}%` }} />
        ))}
        <motion.div
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 flex flex-col items-center"
          initial={{ left: reduce ? `${value}%` : "50%" }}
          animate={{ left: `${value}%` }}
          transition={{ type: "spring", stiffness: 120, damping: 16 }}
        >
          <div className="w-3.5 h-3.5 rounded-full bg-flare shadow-[0_0_0_3px_var(--bg)]" />
        </motion.div>
      </div>
      <div className="flex justify-between t-label text-ink-3 mt-1">
        <span>{left}</span>
        {label && <span className="text-ink">{label}</span>}
        <span>{right}</span>
      </div>
    </div>
  );
}

/* ───────── Head-to-head mirrored bars ───────── */

export function MirrorBars({ rows, leftName, rightName }: { rows: { label: string; a: number; b: number }[]; leftName: string; rightName: string }) {
  const reduce = useReducedMotion();
  return (
    <div>
      <div className="flex justify-between t-label text-ink-2 mb-3">
        <span className="flex items-center gap-1.5">
          <i className="w-2 h-2 bg-ink inline-block" /> {leftName}
        </span>
        <span className="flex items-center gap-1.5">
          {rightName} <i className="w-2 h-2 bg-ink-3 inline-block" />
        </span>
      </div>
      <div className="flex flex-col gap-3.5">
        {rows.map((r) => {
          const aWin = r.a > r.b;
          const bWin = r.b > r.a;
          return (
            <div key={r.label}>
              <div className="flex items-baseline justify-between mb-1.5">
                <span className={`t-cond text-[20px] ${aWin ? "" : "text-ink-3"}`}>{r.a}</span>
                <span className="t-label text-ink-2">{r.label}</span>
                <span className={`t-cond text-[20px] ${bWin ? "" : "text-ink-3"}`}>{r.b}</span>
              </div>
              <div className="flex gap-[2px] h-[6px]">
                <div className="flex-1 flex justify-end">
                  <motion.div className="h-full bg-ink rounded-l-[3px]" initial={{ width: reduce ? `${r.a}%` : 0 }} animate={{ width: `${r.a}%` }} transition={{ duration: reduce ? 0 : 0.8 }} />
                </div>
                <div className="flex-1">
                  <motion.div className="h-full bg-ink-3 rounded-r-[3px]" initial={{ width: reduce ? `${r.b}%` : 0 }} animate={{ width: `${r.b}%` }} transition={{ duration: reduce ? 0 : 0.8 }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
