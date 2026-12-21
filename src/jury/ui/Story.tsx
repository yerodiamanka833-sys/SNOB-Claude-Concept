"use client";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react";
import { Wordmark } from "@/snob/components/Brand";
import Grainient from "@/vendor/react-bits/Grainient";
import DeskHero from "@/vendor/watermelon/desk-hero";

export const POWDER = "#c9d8ec";
export const ICE = "#dbe7f7";
export const FLARE = "#ff5a2c";
export const INK = "#0a1230";
export const MIDNIGHT = "#070c1f";
export const ease = [0.2, 0.8, 0.2, 1] as const;

/** Blend two #rrggbb colours: t=0 → a, t=1 → b. */
export function mix(a: string, b: string, t: number) {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("")}`;
}
/** A living grain gradient that stays close to one base colour. */
export const grainOf = (base: string, accent: string) => [
  mix(base, "#000000", 0.06),
  base,
  mix(base, accent, 0.16),
  mix(base, "#ffffff", 0.07),
  base,
];
export const FLARE_GRAIN = ["#f8481c", "#ff5a2c", "#ff6d3b", "#ff8455", "#ff5a2c"];

/**
 * The phone. Full-bleed on mobile (no page scroll at all); on desktop a
 * rounded device floating over the giant outlined tagline. The frame is a
 * size container, so everything inside sizes in cqw / cqh and looks the same
 * at any width.
 */
export function Frame({ bg, children }: { bg: string; children: ReactNode }) {
  return (
    <div className="fixed inset-0 overflow-hidden bg-bg-2 sm:grid sm:place-items-center">
      <div
        className="hidden sm:block lg:hidden absolute inset-0 pointer-events-none select-none"
        aria-hidden
      >
        <div
          className="absolute -left-[4vw] top-1/2 -translate-y-1/2 t-display whitespace-nowrap text-transparent"
          style={{
            fontSize: "17vw",
            WebkitTextStroke: "1.5px var(--line)",
            lineHeight: 0.82,
          }}
        >
          EVERYBODY&apos;S
          <br />A CRITIC.
        </div>
      </div>
      {/* Desktop: a Watermelon-style hero column beside the phone. */}
      <div className="contents lg:grid lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-[6vw] lg:w-full lg:max-w-[1320px] lg:h-full lg:px-[5vw]">
        <DeskHero className="hidden lg:flex" />
        <motion.main
          className="relative isolate overflow-hidden h-full w-full sm:h-[min(860px,calc(100dvh-56px))] lg:h-[min(840px,calc(100dvh-72px))] sm:w-auto sm:aspect-[430/860] sm:rounded-[38px] sm:shadow-[0_50px_120px_-40px_rgb(7_12_31/0.55),0_0_0_10px_rgb(7_12_31/0.9)]"
          style={{ containerType: "size" }}
          initial={false}
          animate={{ backgroundColor: bg }}
          transition={{ duration: 0.55, ease }}
        >
          {children}
        </motion.main>
      </div>
    </div>
  );
}

/** Instagram-style segments. The live one fills on a CSS clock we can pause. */
export function Bars({
  count,
  index,
  duration,
  paused,
  runKey,
  onDone,
  color,
}: {
  count: number;
  index: number;
  duration: number | null;
  paused: boolean;
  runKey: string;
  onDone?: () => void;
  color: string;
}) {
  return (
    <div className="flex gap-[3px]" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          className="relative h-[3px] flex-1 rounded-full overflow-hidden"
          style={{ background: `color-mix(in srgb, ${color} 22%, transparent)` }}
        >
          <div
            key={i === index ? runKey : undefined}
            className="absolute inset-0 origin-left rounded-full"
            style={{
              background: color,
              transform:
                i < index || (i === index && !duration)
                  ? "scaleX(1)"
                  : "scaleX(0)",
              animation:
                i === index && duration
                  ? `story-fill ${duration}ms linear forwards`
                  : undefined,
              animationPlayState: paused ? "paused" : "running",
            }}
            onAnimationEnd={i === index ? onDone : undefined}
          />
        </div>
      ))}
    </div>
  );
}

const INTERACTIVE = "button,a,input,label,textarea,select,[data-interactive]";

/**
 * One act of the story: progress bars, a small header, and the current scene.
 * Tap the right side for next, the left third for back, swipe either way,
 * hold anywhere to pause. Arrow keys work too.
 */
export function Story({
  count,
  index,
  sceneKey,
  duration,
  ink,
  bg,
  label,
  right,
  nav = true,
  gradient = null,
  onNext,
  onPrev,
  children,
}: {
  count: number;
  index: number;
  sceneKey: string;
  duration: number | null;
  ink: string;
  bg: string;
  label?: ReactNode;
  right?: ReactNode;
  nav?: boolean;
  /** colours for the React Bits grain gradient behind this scene */
  gradient?: string[] | null;
  onNext: () => void;
  onPrev: () => void;
  children: ReactNode;
}) {
  const reduce = useReducedMotion();
  const [held, setHeld] = useState(false);
  const [hidden, setHidden] = useState(false);
  const press = useRef<{
    x: number;
    y: number;
    held: boolean;
    timer: number;
  } | null>(null);

  useEffect(() => {
    const vis = () => setHidden(document.visibilityState === "hidden");
    document.addEventListener("visibilitychange", vis);
    return () => document.removeEventListener("visibilitychange", vis);
  }, []);

  useEffect(() => {
    if (!nav) return;
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t?.closest("input,textarea,select")) return;
      if (e.key === "ArrowRight") onNext();
      if (e.key === "ArrowLeft") onPrev();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [nav, onNext, onPrev]);

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (!nav || (e.target as Element).closest(INTERACTIVE)) return;
    const p = { x: e.clientX, y: e.clientY, held: false, timer: 0 };
    p.timer = window.setTimeout(() => {
      p.held = true;
      setHeld(true);
    }, 220);
    press.current = p;
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    const p = press.current;
    press.current = null;
    if (!p) return;
    clearTimeout(p.timer);
    if (p.held) return setHeld(false);
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) onNext();
      else onPrev();
      return;
    }
    if (Math.abs(dx) > 12 || Math.abs(dy) > 12) return;
    const r = e.currentTarget.getBoundingClientRect();
    if (e.clientX - r.left < r.width * 0.3) onPrev();
    else onNext();
  };
  const cancel = () => {
    if (press.current) clearTimeout(press.current.timer);
    press.current = null;
    setHeld(false);
  };

  // Reduced motion: nothing moves on its own; the reader taps.
  const auto = reduce ? null : duration;
  const ring = bg.toLowerCase() === FLARE ? ink : FLARE;

  return (
    <div
      className="absolute inset-0 touch-pan-y select-none"
      style={{ color: ink }}
      onPointerDown={down}
      onPointerUp={up}
      onPointerCancel={cancel}
      onPointerLeave={(e) => e.pointerType === "mouse" && cancel()}
      onContextMenu={(e) => nav && e.preventDefault()}
    >
      <AnimatePresence initial={false}>
        {gradient && (
          <motion.div
            key="grain"
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6, ease }}
            aria-hidden
          >
            <Grainient
              colors={gradient}
              angle={62}
              speed={0.9}
              flow={0.9}
              silk={0.45}
              softness={1}
              grainAmount={0.11}
              grainSize={1.3}
              stir={0.8}
              intro={false}
            />
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.div
          key={sceneKey}
          className="absolute inset-0"
          initial={{ opacity: 0, scale: 1.015 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.99 }}
          transition={{ duration: 0.32, ease }}
        >
          {children}
        </motion.div>
      </AnimatePresence>

      <motion.header
        className="absolute inset-x-0 top-0 z-20 px-3 pt-[calc(env(safe-area-inset-top)+10px)] pointer-events-none"
        animate={{ opacity: held ? 0 : 1 }}
        transition={{ duration: 0.2 }}
      >
        <Bars
          count={count}
          index={index}
          duration={auto}
          paused={held || hidden}
          runKey={sceneKey}
          onDone={onNext}
          color={ink}
        />
        <div className="flex items-center justify-between h-11 px-1">
          <div className="flex items-center gap-2.5">
            <Wordmark size={12} ring={ring} />
            {label && (
              <span className="t-label opacity-60" style={{ fontSize: 9.5 }}>
                {label}
              </span>
            )}
          </div>
          <div className="pointer-events-auto">{right}</div>
        </div>
      </motion.header>

      {nav && (
        <>
          <button
            className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:bottom-3 focus:z-30 t-label"
            onClick={onPrev}
          >
            Previous
          </button>
          <button
            className="sr-only focus:not-sr-only focus:absolute focus:right-3 focus:bottom-3 focus:z-30 t-label"
            onClick={onNext}
          >
            Next
          </button>
        </>
      )}
      {nav && reduce && duration && (
        <div
          className="absolute bottom-[calc(env(safe-area-inset-bottom)+14px)] inset-x-0 text-center t-label opacity-50 pointer-events-none"
          aria-hidden
        >
          Tap to continue
        </div>
      )}
    </div>
  );
}

/** Lines that rise out of a mask, one after another. */
export function Rise({
  lines,
  className = "",
  delay = 0,
  step = 0.08,
  as: Tag = "h2",
}: {
  lines: ReactNode[];
  className?: string;
  delay?: number;
  step?: number;
  as?: "h1" | "h2" | "p" | "div";
}) {
  return (
    <Tag className={className}>
      {lines.map((l, i) => (
        <span key={i} className="block overflow-hidden pb-[0.08em] -mb-[0.08em]">
          <motion.span
            className="block"
            initial={{ y: "110%" }}
            animate={{ y: 0 }}
            transition={{ duration: 0.75, delay: delay + i * step, ease }}
          >
            {l}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}

/** Counts up to a number once, on mount. */
export function Count({
  to,
  delay = 0,
  duration = 1.1,
  suffix = "",
  decimals = 0,
}: {
  to: number;
  delay?: number;
  duration?: number;
  suffix?: string;
  decimals?: number;
}) {
  const reduce = useReducedMotion();
  const [v, setV] = useState(reduce ? to : 0);
  useEffect(() => {
    if (reduce) return;
    let raf = 0;
    const t0 = performance.now() + delay * 1000;
    const step = (now: number) => {
      const k = Math.max(0, Math.min(1, (now - t0) / (duration * 1000)));
      setV(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, delay, duration, reduce]);
  return (
    <span className="t-num">
      {v.toFixed(decimals)}
      {suffix}
    </span>
  );
}
