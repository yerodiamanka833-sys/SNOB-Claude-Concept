"use client";
// Adapted from KokonutUI's Boarding Pass (https://github.com/kokonut-labs/kokonutui),
// components/kokonutui/boarding-pass.tsx. MIT License, Copyright (c) 2025
// kokonutUI — see ./LICENSE. SNOB changes: an invite ticket for the waitlist
// (no flights), SNOB colours, and a place-in-line that rolls in on arrival.
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
/** Radius of the notches on either side of the tear line, in px. */
const NOTCH = 10;

/** Remembers the value before the last change, so it can sit struck under the new one. */
function usePrevious(value: string) {
  const [state, setState] = useState({
    now: value,
    was: null as string | null,
  });
  if (state.now !== value) {
    setState({ now: value, was: state.now });
  }
  return state.was;
}

/**
 * A value where only the characters that changed roll over, one after
 * another, like a departures board updating one slot.
 */
function Flap({
  value,
  className,
  reduceMotion,
}: {
  value: string;
  className?: string;
  reduceMotion: boolean;
}) {
  const was = usePrevious(value);
  let changed = 0;
  return (
    <span className={cn("inline-flex", className)}>
      <span className="sr-only">{value}</span>
      {[...value].map((char, i) => {
        const moved = was !== null && was[i] !== char;
        const order = moved ? changed++ : 0;
        return (
          <span
            aria-hidden="true"
            className="relative inline-block overflow-hidden"
            key={`${i.toString()}-${value.length}`}
          >
            <AnimatePresence initial={false} mode="popLayout">
              <motion.span
                animate={{ y: "0%", opacity: 1 }}
                className="inline-block whitespace-pre"
                exit={{ y: "100%", opacity: 0 }}
                initial={{ y: "-100%", opacity: 0 }}
                key={char}
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { duration: 0.32, delay: order * 0.06, ease: EASE_OUT }
                }
              >
                {char}
              </motion.span>
            </AnimatePresence>
          </span>
        );
      })}
    </span>
  );
}

/** A barcode drawn from the passenger and flight, so each pass gets its own. */
function Barcode({ seed }: { seed: string }) {
  let n = 7;
  for (const c of seed) {
    n = (n * 31 + c.charCodeAt(0)) % 2_147_483_647;
  }
  const bars: { x: number; w: number }[] = [];
  let x = 0;
  while (x < 200) {
    n = (n * 16_807) % 2_147_483_647;
    const w = 1 + (n % 3);
    n = (n * 16_807) % 2_147_483_647;
    const gap = 1 + (n % 3);
    bars.push({ x, w });
    x += w + gap;
  }
  return (
    <svg
      aria-hidden="true"
      className="h-10 w-full"
      preserveAspectRatio="none"
      viewBox="0 0 200 40"
    >
      {bars.map((b) => (
        <rect fill="currentColor" height="40" key={b.x} width={b.w} x={b.x} />
      ))}
    </svg>
  );
}

export interface InvitePassProps {
  name: string;
  /** Place in line, if the server returned one. */
  position: number | null;
  /** e.g. "Diplomat" */
  critic: string;
  match: number;
  date: string;
  className?: string;
}

/**
 * The waitlist ticket. Your place in line flips in like a departures board,
 * the tear line has real notches, and the barcode is drawn from your name.
 */
export default function InvitePass({ name, position, critic, match, date, className }: InvitePassProps) {
  const reduceMotion = Boolean(useReducedMotion());
  const seat = position ? `#${String(position).padStart(4, "0")}` : "#----";
  const [shown, setShown] = useState("#----");
  useEffect(() => {
    const t = window.setTimeout(() => setShown(seat), reduceMotion ? 0 : 450);
    return () => window.clearTimeout(t);
  }, [seat, reduceMotion]);
  const cardRef = useRef<HTMLDivElement>(null);
  const tearRef = useRef<HTMLDivElement>(null);
  const [tearY, setTearY] = useState(0);
  useLayoutEffect(() => {
    const measure = () => {
      if (tearRef.current) setTearY(tearRef.current.offsetTop);
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (cardRef.current) observer.observe(cardRef.current);
    return () => observer.disconnect();
  }, []);
  const notches = `radial-gradient(circle ${NOTCH}px at 0 ${tearY}px, #0000 97%, #000 100%), radial-gradient(circle ${NOTCH}px at 100% ${tearY}px, #0000 97%, #000 100%)`;
  const first = name.split(" ")[0];
  return (
    <div className={cn("relative w-full", className)}>
      <div
        className="rounded-3xl bg-white text-[#0a1230] shadow-[0_30px_60px_-30px_rgb(10_18_48/0.45)]"
        ref={cardRef}
        style={{
          maskImage: notches,
          WebkitMaskImage: notches,
          maskComposite: "intersect",
          WebkitMaskComposite: "source-in",
        }}
      >
        <div className="p-5 pb-4">
          <div className="flex items-center justify-between">
            <p className="flex items-center gap-2 t-label">
              <span
                aria-hidden
                className="inline-block size-4 rounded-full border-[3px] border-[#ff5a2c]"
              />
              SNOB · Jury No. 001
            </p>
            <AnimatePresence>
              <motion.span
                className="inline-flex h-6 items-center rounded-full bg-[#ff5a2c]/12 px-2.5 t-label text-[#d23d12]"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reduceMotion ? 0 : 0.3, delay: reduceMotion ? 0 : 0.9, ease: EASE_OUT }}
                style={{ fontSize: 9.5 }}
              >
                Confirmed
              </motion.span>
            </AnimatePresence>
          </div>
          <div className="mt-4 flex items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="t-display text-[34px] leading-none">JURY</p>
              <p className="truncate text-[12px] opacity-55 mt-1">Ballot cast</p>
            </div>
            <div className="mb-4 flex flex-1 items-center gap-1.5 opacity-30">
              <span className="h-px flex-1 border-current border-t border-dashed" />
              <span aria-hidden className="inline-block size-2.5 rounded-full border-2 border-current" />
              <span className="h-px flex-1 border-current border-t border-dashed" />
            </div>
            <div className="min-w-0 text-right">
              <p className="t-display text-[34px] leading-none">LIST</p>
              <p className="truncate text-[12px] opacity-55 mt-1">Invite-only launch</p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-[auto_1fr_auto] gap-4">
            <div className="min-w-0">
              <p className="t-label opacity-55" style={{ fontSize: 9.5 }}>Place</p>
              <Flap className="t-cond text-[30px] leading-none tabular-nums text-[#ff5a2c]" reduceMotion={reduceMotion} value={shown} />
            </div>
            <div className="min-w-0">
              <p className="t-label opacity-55" style={{ fontSize: 9.5 }}>Critic type</p>
              <p className="t-wide text-[15px] uppercase leading-[30px] truncate">{critic}</p>
            </div>
            <div className="min-w-0 text-right">
              <p className="t-label opacity-55" style={{ fontSize: 9.5 }}>Match</p>
              <p className="t-cond text-[30px] leading-none tabular-nums">{match}%</p>
            </div>
          </div>
        </div>
        {/* The tear line, between the notches. */}
        <div className="relative mx-4" ref={tearRef}>
          <div className="border-[#0a1230]/15 border-t-2 border-dashed" />
        </div>
        <div className="flex items-center gap-4 p-5 pt-4">
          <div className="min-w-0 flex-1 text-[#0a1230]">
            <Barcode seed={`${name}${seat}`} />
          </div>
          <div className="shrink-0 text-right leading-tight">
            <p className="t-label opacity-55" style={{ fontSize: 9.5 }}>Admit one</p>
            <p className="t-wide text-[15px] uppercase mt-0.5">{first}</p>
            <p className="mt-1 text-[11px] opacity-50 tabular-nums">{date}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
