"use client";
import { useReducedMotion } from "framer-motion";
import { useEffect, useState, type ReactNode, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { getFit, type Fit } from "../data/fits";
import { tierFor } from "../data/critic";
import { Down, Up } from "./Icons";
import { Button as AppleButton, SegmentedControl } from "../apple/Controls";

/* ─────────── Photography ─────────── */

export function FitImg({
  fit,
  thumb = false,
  cutout = false,
  className = "",
  style,
  position = "50% 40%",
  alt,
  eager,
}: {
  fit: Fit | string;
  thumb?: boolean;
  cutout?: boolean;
  className?: string;
  style?: CSSProperties;
  position?: string;
  alt?: string;
  eager?: boolean;
}) {
  const f = typeof fit === "string" ? getFit(fit) : fit;
  const [loaded, setLoaded] = useState(false);
  const src = cutout && f.cutout ? f.cutout : thumb ? f.thumb || f.src : f.src;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt ?? (f.description ? `Outfit: ${f.description}` : "Outfit photo")}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
      onLoad={() => setLoaded(true)}
      ref={(el) => {
        if (el?.complete && el.naturalWidth && !loaded) setLoaded(true);
      }}
      className={`block select-none transition-opacity duration-500 ${cutout && f.cutout ? "object-contain" : "object-cover"} ${loaded ? "opacity-100" : "opacity-0"} ${className}`}
      style={{ objectPosition: position, backgroundColor: cutout ? "transparent" : undefined, ...style }}
    />
  );
}

/** Placeholder tone behind photos while they load (fit's own dominant color). */
export function Frame({ fit, className = "", children, style }: { fit: Fit | string; className?: string; children?: ReactNode; style?: CSSProperties }) {
  const f = typeof fit === "string" ? getFit(fit) : fit;
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ backgroundColor: f.palette?.[1] ?? "var(--bg-2)", ...style }}>
      {children}
    </div>
  );
}

/** Everyone's avatar is a crop of their latest fit — no faces anywhere in SNOB. */
export function Avatar({ fitId, size = 36, ring, className = "" }: { fitId: string; size?: number; ring?: string; className?: string }) {
  return (
    <div
      className={`relative shrink-0 rounded-full overflow-hidden ${className}`}
      style={{ width: size, height: size, boxShadow: ring ? `0 0 0 2px var(--bg), 0 0 0 3.5px ${ring}` : undefined, backgroundColor: getFit(fitId).palette?.[0] }}
    >
      <FitImg fit={fitId} thumb className="w-full h-full" position="50% 22%" alt="" />
    </div>
  );
}

/* ─────────── Type ─────────── */

/** Small secondary label (was a mono uppercase kicker; now the system footnote voice). */
export function Label({ children, className = "", style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div className={`t-footnote font-semibold text-label-2 ${className}`} style={style}>
      {children}
    </div>
  );
}

export function SectionHead({ title, kicker, action, className = "" }: { title: string; kicker?: string; action?: ReactNode; className?: string }) {
  return (
    <div className={`flex items-end justify-between gap-4 px-5 mb-3 ${className}`}>
      <div className="min-w-0">
        {kicker && <div className="t-footnote font-semibold text-label-2 mb-0.5">{kicker}</div>}
        <h3 className="t-title-2 text-label">{title}</h3>
      </div>
      {action}
    </div>
  );
}

export function ScoreNum({ score, size = 44, className = "", flareAbove = 90, color }: { score: number; size?: number; className?: string; flareAbove?: number; color?: string }) {
  return (
    <span className={`t-score inline-block ${className}`} style={{ fontSize: size, color: color ?? (score >= flareAbove ? "var(--tint-text)" : undefined) }}>
      {score}
    </span>
  );
}

export function TierTag({ score, className = "" }: { score: number; className?: string }) {
  const t = tierFor(score);
  const hot = score >= 90;
  return (
    <span
      className={`t-caption-2 font-semibold inline-flex items-center h-[20px] px-2 rounded-full ${className}`}
      style={{ background: hot ? "var(--tint)" : "var(--fill)", color: hot ? "var(--on-tint)" : "var(--label-2)" }}
    >
      {t.name}
    </span>
  );
}

export function Delta({ v, suffix = "", className = "" }: { v: number; suffix?: string; className?: string }) {
  if (!v) return <span className={`t-footnote text-label-3 ${className}`}>—</span>;
  const up = v > 0;
  return (
    <span className={`inline-flex items-center gap-0.5 t-num font-semibold ${up ? "text-positive" : "text-tint-text"} ${className}`}>
      {up ? <Up /> : <Down />}
      {Math.abs(v)}
      {suffix}
    </span>
  );
}

/* ─────────── Controls (Apple idiom; see ../apple/Controls) ─────────── */

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  className = "",
}: {
  options: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
  size?: "sm" | "md";
}) {
  return <SegmentedControl options={options} value={value} onChange={onChange} className={className} />;
}

export function Button({
  children,
  onClick,
  variant = "ink",
  className = "",
  disabled,
  type = "button",
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "ink" | "flare" | "ghost" | "paper" | "line";
  className?: string;
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  const map = { ink: "ink", flare: "filled", ghost: "plain", paper: "gray", line: "gray" } as const;
  return (
    <AppleButton variant={map[variant]} onClick={onClick} className={className} disabled={disabled} type={type}>
      {children}
    </AppleButton>
  );
}

export function Hair({ className = "" }: { className?: string }) {
  return <div className={`h-px bg-separator ${className}`} />;
}

/* ─────────── Overlay root (keeps sheets inside the phone frame) ─────────── */

export function Portal({ children }: { children: ReactNode }) {
  const [el, setEl] = useState<HTMLElement | null>(null);
  useEffect(() => setEl(document.getElementById("snob-overlay")), []);
  return el ? createPortal(children, el) : null;
}

export { Sheet } from "../apple/Sheet";
export { toast, Toasts } from "../apple/Controls";

/* ─────────── Count-up number ─────────── */

export function useCountUp(target: number, duration = 1200, deps: unknown[] = []) {
  const reduce = useReducedMotion();
  const [v, setV] = useState(reduce ? target : 0);
  useEffect(() => {
    if (reduce) {
      setV(target);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / duration);
      const e = 1 - Math.pow(1 - p, 4);
      setV(target * e);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, duration, reduce, ...deps]);
  return v;
}

export function Swatches({ colors, size = 14, className = "" }: { colors: string[]; size?: number; className?: string }) {
  return (
    <div className={`flex ${className}`}>
      {colors.map((c, i) => (
        <span key={i} className="block" style={{ width: size, height: size, background: c, boxShadow: "inset 0 0 0 0.5px rgb(0 0 0 / 0.15)" }} />
      ))}
    </div>
  );
}
