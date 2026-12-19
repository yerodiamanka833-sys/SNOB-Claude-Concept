"use client";
import { AnimatePresence, motion, useDragControls, useReducedMotion } from "framer-motion";
import { useEffect, useState, useSyncExternalStore, type ReactNode, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { getFit, type Fit } from "../data/fits";
import { tierFor } from "../data/critic";
import { Down, Up } from "./Icons";
import { tap } from "../lib/feedback";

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

export function Label({ children, className = "", style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div className={`t-label text-ink-2 ${className}`} style={style}>
      {children}
    </div>
  );
}

export function SectionHead({ title, kicker, action, className = "" }: { title: string; kicker?: string; action?: ReactNode; className?: string }) {
  return (
    <div className={`flex items-end justify-between gap-4 px-5 mb-4 ${className}`}>
      <div>
        {kicker && <Label className="mb-1.5">{kicker}</Label>}
        <h3 className="t-wide text-[19px] leading-none uppercase tracking-tight">{title}</h3>
      </div>
      {action}
    </div>
  );
}

export function ScoreNum({ score, size = 44, className = "", flareAbove = 90, color }: { score: number; size?: number; className?: string; flareAbove?: number; color?: string }) {
  return (
    <span className={`t-cond inline-block ${className}`} style={{ fontSize: size, color: color ?? (score >= flareAbove ? "var(--flare)" : undefined) }}>
      {score}
    </span>
  );
}

export function TierTag({ score, className = "" }: { score: number; className?: string }) {
  const t = tierFor(score);
  const hot = score >= 90;
  return (
    <span
      className={`t-label inline-flex items-center px-1.5 py-[3px] ${className}`}
      style={{ background: hot ? "var(--flare)" : "transparent", color: hot ? "var(--midnight)" : "var(--ink-2)", boxShadow: hot ? undefined : "inset 0 0 0 1px var(--line)" }}
    >
      {t.name}
    </span>
  );
}

export function Delta({ v, suffix = "", className = "" }: { v: number; suffix?: string; className?: string }) {
  if (!v) return <span className={`t-label text-ink-3 ${className}`}>—</span>;
  const up = v > 0;
  return (
    <span className={`inline-flex items-center gap-1 t-num font-semibold ${up ? "text-up" : "text-flare"} ${className}`}>
      {up ? <Up /> : <Down />}
      {Math.abs(v)}
      {suffix}
    </span>
  );
}

/* ─────────── Controls ─────────── */

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  className = "",
  size = "md",
}: {
  options: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
  size?: "sm" | "md";
}) {
  return (
    <div className={`flex gap-5 ${className}`} role="tablist">
      {options.map((o) => {
        const active = o.id === value;
        return (
          <button
            key={o.id}
            role="tab"
            aria-selected={active}
            onClick={() => {
              tap();
              onChange(o.id);
            }}
            className={`tap relative pb-2 ${size === "sm" ? "t-label" : "t-wide text-[13px] uppercase tracking-[0.04em]"} transition-colors ${active ? "text-ink" : "text-ink-3"}`}
          >
            {o.label}
            {active && <motion.span layoutId={`seg-${options.map((x) => x.id).join("")}`} className="absolute left-0 right-0 -bottom-px h-[2px] bg-ink" />}
          </button>
        );
      })}
    </div>
  );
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
  const styles: Record<string, string> = {
    ink: "bg-ink text-bg",
    flare: "bg-flare text-midnight",
    paper: "bg-paper text-midnight",
    ghost: "bg-transparent text-ink",
    line: "bg-transparent text-ink shadow-[inset_0_0_0_1.5px_var(--ink)]",
  };
  return (
    <motion.button
      type={type}
      whileTap={disabled ? undefined : { scale: 0.97 }}
      onClick={() => {
        if (disabled) return;
        tap();
        onClick?.();
      }}
      disabled={disabled}
      className={`tap h-[52px] px-6 rounded-full t-wide text-[13px] uppercase tracking-[0.06em] inline-flex items-center justify-center gap-2 disabled:opacity-35 ${styles[variant]} ${className}`}
    >
      {children}
    </motion.button>
  );
}

export function Hair({ className = "" }: { className?: string }) {
  return <div className={`h-px bg-line ${className}`} />;
}

/* ─────────── Overlay root (keeps sheets inside the phone frame) ─────────── */

export function Portal({ children }: { children: ReactNode }) {
  const [el, setEl] = useState<HTMLElement | null>(null);
  useEffect(() => setEl(document.getElementById("snob-overlay")), []);
  return el ? createPortal(children, el) : null;
}

export function Sheet({
  open,
  onClose,
  children,
  height = "88%",
  dark,
  label,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  height?: string;
  dark?: boolean;
  label?: string;
}) {
  const reduce = useReducedMotion();
  const controls = useDragControls();
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, onClose]);
  return (
    <Portal>
      <AnimatePresence>
        {open && (
          <div className="absolute inset-0 z-50 pointer-events-auto" role="dialog" aria-modal="true" aria-label={label}>
            <motion.div
              className="absolute inset-0 bg-[rgb(7_12_31/0.45)]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduce ? 0 : 0.25 }}
              onClick={onClose}
            />
            <motion.div
              data-theme={dark ? "dark" : undefined}
              className="absolute left-0 right-0 bottom-0 flex flex-col bg-bg text-ink rounded-t-[28px] overflow-hidden shadow-[0_-20px_60px_rgb(7_12_31/0.25)]"
              style={{ height }}
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={reduce ? { duration: 0 } : { type: "spring", damping: 34, stiffness: 340, mass: 0.9 }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.6 }}
              dragListener={false}
              dragControls={controls}
              onDragEnd={(_, i) => {
                if (i.offset.y > 120 || i.velocity.y > 700) onClose();
              }}
            >
              <div className="tap shrink-0 h-7 grid place-items-center cursor-grab touch-none" onPointerDown={(e) => controls.start(e)}>
                <div className="w-10 h-[5px] rounded-full bg-ink-4" />
              </div>
              <div className="flex-1 overflow-y-auto overscroll-contain no-scrollbar">{children}</div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </Portal>
  );
}

/* ─────────── Toasts ─────────── */

type ToastT = { id: number; text: string; tone?: "ink" | "flare" };
let toasts: ToastT[] = [];
const subs = new Set<() => void>();
const emit = () => subs.forEach((s) => s());
export function toast(text: string, tone: "ink" | "flare" = "ink") {
  const t = { id: Date.now() + Math.random(), text, tone };
  toasts = [...toasts, t];
  emit();
  setTimeout(() => {
    toasts = toasts.filter((x) => x.id !== t.id);
    emit();
  }, 2600);
}
export function Toasts() {
  const list = useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => toasts,
    () => toasts,
  );
  return (
    <div className="absolute left-0 right-0 top-[max(env(safe-area-inset-top),58px)] z-[70] flex flex-col items-center gap-2 pointer-events-none">
      <AnimatePresence>
        {list.map((t) => (
          <motion.div
            key={t.id}
            initial={{ y: -20, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -12, opacity: 0 }}
            className={`px-4 py-2.5 rounded-full t-wide text-[12px] uppercase tracking-[0.05em] shadow-lg ${t.tone === "flare" ? "bg-flare text-midnight" : "bg-ink text-bg"}`}
            role="status"
          >
            {t.text}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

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
