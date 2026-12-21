"use client";
/* eslint-disable @next/next/no-img-element */
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { haptic, tap, tick } from "@/snob/lib/feedback";
import { LOOK, tierName } from "../looks";
import Counter from "@/vendor/react-bits/Counter";
import TiltedCard from "@/vendor/react-bits/TiltedCard";
import { img } from "./bits";
import { Bars, FLARE, INK, ease } from "./Story";
import type { JState } from "./JuryApp";

/**
 * Act two: the jury. One card, one slider. Let go of the slider and the score
 * locks itself — the card gets stamped and flies off. Touch the slider again
 * within a beat to keep adjusting.
 */
export function Jury({
  s,
  patch,
  onBack,
}: {
  s: JState;
  patch: (p: Partial<JState>) => void;
  onBack: () => void;
}) {
  const reduce = useReducedMotion();
  const id = s.order[s.idx];
  const next = s.order[s.idx + 1];
  const [dir, setDir] = useState(1);
  const [stamp, setStamp] = useState<{ id: string; v: number } | null>(null);
  const busy = useRef(false);

  // Warm the photo after next, so the stack never shows a blank card.
  useEffect(() => {
    const after = s.order[s.idx + 2];
    if (after) new Image().src = img(LOOK[after].fit);
  }, [s.idx, s.order]);

  const lock = (v: number) => {
    if (busy.current) return;
    busy.current = true;
    tap();
    haptic(14);
    setStamp({ id, v });
    setTimeout(
      () => {
        const ratings = { ...s.ratings, [id]: v };
        setDir(1);
        setStamp(null);
        busy.current = false;
        if (s.idx >= s.order.length - 1)
          patch({
            ratings,
            step: "deliberate",
            ms: s.startedAt ? Date.now() - s.startedAt : null,
          });
        else patch({ ratings, idx: s.idx + 1 });
      },
      reduce ? 120 : 340,
    );
  };
  const back = () => {
    if (busy.current) return;
    setDir(-1);
    if (s.idx === 0) onBack();
    else patch({ idx: s.idx - 1 });
  };

  const cards = [id, next].filter(Boolean) as string[];
  return (
    <div className="absolute inset-0 flex flex-col" style={{ color: INK }}>
      <header className="px-3 pt-[calc(env(safe-area-inset-top)+10px)]">
        <Bars
          count={s.order.length}
          index={s.idx}
          duration={null}
          paused
          runKey={id}
          color={INK}
        />
        <div className="flex items-center justify-between h-11 px-1">
          <button
            onClick={back}
            className="tap -ml-1 h-10 pl-1 pr-3 flex items-center gap-1.5 t-label opacity-70"
            aria-label={s.idx === 0 ? "Back to the trailer" : "Previous look"}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
              <path
                d="M10 3L5 8l5 5"
                stroke="currentColor"
                strokeWidth="2"
                fill="none"
              />
            </svg>
            Back
          </button>
          <span className="t-label opacity-60" aria-live="polite">
            Look {String(s.idx + 1).padStart(2, "0")} of {s.order.length}
          </span>
        </div>
      </header>

      <div
        className="relative flex-1 min-h-0 mx-5 mt-1"
        style={{ containerType: "size" }}
      >
        <AnimatePresence initial={false} custom={dir}>
          {cards
            .slice()
            .reverse()
            .map((cid) => {
              const front = cid === id;
              return (
                <motion.div
                  key={cid}
                  custom={dir}
                  className="absolute inset-0 m-auto"
                  style={{
                    width: "min(100cqw, 62.06cqh)",
                    height: "min(161.1cqw, 100cqh)",
                    zIndex: front ? 2 : 1,
                  }}
                  initial={
                    front && dir < 0
                      ? { x: "-120%", rotate: -10, opacity: 0, scale: 1, y: 0 }
                      : { opacity: 0, scale: 0.9, y: "4%", x: 0, rotate: 0 }
                  }
                  animate={
                    front
                      ? { opacity: 1, scale: 1, y: 0, x: 0, rotate: 0 }
                      : {
                          opacity: 0.55,
                          scale: 0.93,
                          y: "3.2%",
                          x: 0,
                          rotate: 0,
                        }
                  }
                  variants={{
                    gone: (d: number) =>
                      d > 0
                        ? {
                            x: "-125%",
                            rotate: -14,
                            opacity: 0,
                            transition: {
                              duration: reduce ? 0.12 : 0.42,
                              ease: [0.5, 0, 0.75, 0],
                            },
                          }
                        : {
                            opacity: 0,
                            scale: 0.9,
                            transition: { duration: 0.2 },
                          },
                  }}
                  exit="gone"
                  transition={{ duration: reduce ? 0.12 : 0.45, ease }}
                >
                  {front ? (
                    // React Bits TiltedCard: the photo leans toward your
                    // pointer (or finger) with a soft glare, like a print.
                    <TiltedCard
                      imageSrc={img(LOOK[cid].fit)}
                      altText={`Look ${s.idx + 1} of 10. An outfit photographed from the collar down.`}
                      containerWidth="100%"
                      containerHeight="100%"
                      imageWidth="100%"
                      imageHeight="100%"
                      radius={24}
                      rotateAmplitude={8}
                      scaleOnHover={1.02}
                      glare={0.28}
                      shadow={0.35}
                      parallax={0.6}
                      showTooltip={false}
                      flipOnClick={false}
                      gyroscope={false}
                      intro={false}
                    />
                  ) : (
                    <div className="absolute inset-0 rounded-[24px] overflow-hidden bg-surface shadow-[0_30px_70px_-30px_rgb(10_18_48/0.55)]">
                      <img
                        src={img(LOOK[cid].fit)}
                        alt=""
                        className="w-full h-full object-cover"
                        draggable={false}
                      />
                    </div>
                  )}
                  {front && stamp?.id === cid && <ScoreStamp v={stamp.v} />}
                </motion.div>
              );
            })}
        </AnimatePresence>
      </div>

      <Scorer
        key={id}
        initial={s.ratings[id] ?? null}
        first={s.idx === 0 && Object.keys(s.ratings).length === 0}
        locked={stamp?.id === id}
        label={`Score for look ${s.idx + 1}`}
        onLock={lock}
      />
    </div>
  );
}

function ScoreStamp({ v }: { v: number }) {
  const hot = v >= 90;
  return (
    <motion.div
      className="absolute right-4 top-5 z-10 rounded-2xl px-4 pt-2 pb-2.5 text-center"
      style={{
        background: hot ? FLARE : "rgb(255 255 255 / 0.92)",
        color: INK,
        boxShadow: `inset 0 0 0 3px ${hot ? INK : FLARE}, 0 16px 40px -16px rgb(10 18 48 / 0.6)`,
      }}
      initial={{ scale: 2.2, opacity: 0, rotate: -24 }}
      animate={{ scale: 1, opacity: 1, rotate: -9 }}
      transition={{ type: "spring", stiffness: 600, damping: 26 }}
    >
      <div className="t-cond text-[52px] leading-[0.9] t-num">{v}</div>
      <div className="t-label" style={{ fontSize: 9.5 }}>
        {tierName(v)}
      </div>
    </motion.div>
  );
}

/** The big number, the tier, and the slider that locks on release. */
function Scorer({
  initial,
  first,
  locked,
  label,
  onLock,
}: {
  initial: number | null;
  first: boolean;
  locked: boolean;
  label: string;
  onLock: (v: number) => void;
}) {
  const reduce = useReducedMotion();
  const [v, setV] = useState<number | null>(initial);
  const [arming, setArming] = useState(false);
  const [pressed, setPressed] = useState(false);
  const latest = useRef<number | null>(initial);
  const timer = useRef<number>(0);
  const track = useRef<HTMLDivElement>(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const set = (x: number) => {
    const p = latest.current;
    if (p !== null && Math.floor(x / 10) !== Math.floor(p / 10)) tick(x / 100);
    latest.current = x;
    setV(x);
  };
  const fromX = (x: number) => {
    const r = track.current!.getBoundingClientRect();
    return Math.round(Math.max(0, Math.min(1, (x - r.left) / r.width)) * 100);
  };
  const disarm = () => {
    clearTimeout(timer.current);
    setArming(false);
  };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    disarm();
    setPressed(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    set(fromX(e.clientX));
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (pressed) set(fromX(e.clientX));
  };
  const up = () => {
    if (!pressed) return;
    setPressed(false);
    if (latest.current == null) return;
    setArming(true);
    timer.current = window.setTimeout(
      () => {
        setArming(false);
        if (latest.current != null) onLock(latest.current);
      },
      reduce ? 900 : 720,
    );
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" && latest.current != null) {
      e.preventDefault();
      disarm();
      return onLock(latest.current);
    }
    const cur = latest.current ?? 50;
    const stp = e.shiftKey ? 10 : 1;
    const map: Record<string, number> = {
      ArrowRight: cur + stp,
      ArrowUp: cur + stp,
      ArrowLeft: cur - stp,
      ArrowDown: cur - stp,
      PageUp: cur + 10,
      PageDown: cur - 10,
      Home: 0,
      End: 100,
    };
    if (e.key in map) {
      e.preventDefault();
      disarm();
      set(
        Math.max(
          0,
          Math.min(
            100,
            latest.current == null && e.key.startsWith("Arrow")
              ? 50
              : map[e.key],
          ),
        ),
      );
    }
  };

  const hot = v != null && v >= 90;
  const pct = v ?? 50;
  return (
    <div className="px-5 pt-4 pb-[calc(env(safe-area-inset-bottom)+22px)]">
      <div className="flex items-end justify-between gap-3">
        <div className="h-[19.5cqw] flex items-end" aria-hidden>
          {v == null ? (
            <span className="t-critic text-[8.4cqw] leading-none opacity-55 pb-1 whitespace-nowrap">
              Your verdict?
            </span>
          ) : (
            // React Bits Counter: digits roll like a scoreboard as you drag.
            <Counter
              value={v}
              duration={0.32}
              bounce={0.15}
              stagger={0.02}
              motionBlur
              fade={0.12}
              intro={false}
              tabular
              className={`t-cond text-[25cqw] leading-[0.78] ${hot ? "text-flare" : ""}`}
            />
          )}
        </div>
        {v == null ? (
          <div
            className="text-right pb-1.5 t-label opacity-55 leading-relaxed whitespace-nowrap"
            style={{ fontSize: 9.5 }}
          >
            {first ? (
              <>
                Drag the dot,
                <br />
                let go to lock.
              </>
            ) : (
              "Drag to score"
            )}
          </div>
        ) : (
          <div className="text-right pb-1 min-w-0">
            <div
              className={`t-wide text-[5.4cqw] uppercase leading-none ${hot ? "text-flare" : ""}`}
            >
              {tierName(v)}
            </div>
            <div className="relative h-[3px] w-[30cqw] ml-auto mt-3 rounded-full overflow-hidden bg-current/10">
              <div
                className="absolute inset-0 origin-left rounded-full bg-current"
                style={{
                  transform: arming ? "scaleX(1)" : "scaleX(0)",
                  transition: arming
                    ? `transform ${reduce ? 900 : 720}ms linear`
                    : "transform 120ms",
                }}
              />
            </div>
            <div
              className="mt-1.5 h-6 flex justify-end items-center"
              aria-live="polite"
            >
              {locked ? (
                <span className="t-label" style={{ fontSize: 9.5 }}>
                  Locked ✓
                </span>
              ) : arming ? (
                <span className="t-label opacity-55" style={{ fontSize: 9.5 }}>
                  Locking in…
                </span>
              ) : v != null && !pressed ? (
                <button
                  onClick={() => onLock(v)}
                  className="tap t-label h-6 px-2.5 -mr-1 rounded-full bg-current/10"
                  style={{ fontSize: 9.5 }}
                >
                  Lock {v} →
                </button>
              ) : (
                <span className="t-label opacity-55" style={{ fontSize: 9.5 }}>
                  {pressed ? "Let go to lock" : ""}
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      <div
        ref={track}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={v ?? undefined}
        aria-valuetext={
          v == null
            ? "Not scored yet"
            : `${v}, ${tierName(v)}. Press Enter to lock.`
        }
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onKeyDown={key}
        className="tap relative h-16 mt-3 cursor-pointer touch-none select-none outline-none focus-visible:[&>.thumb]:ring-4 focus-visible:[&>.thumb]:ring-flare/60"
      >
        <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[6px] rounded-full bg-current/12" />
        <div
          className="absolute left-0 top-1/2 -translate-y-1/2 h-[6px] rounded-full bg-flare"
          style={{ width: `${pct}%`, opacity: v == null ? 0 : 1 }}
        />
        {Array.from({ length: 11 }, (_, i) => (
          <div
            key={i}
            className="absolute top-[calc(50%+9px)] w-[2px] h-[5px] -translate-x-1/2 rounded-full bg-current opacity-25"
            style={{ left: `${i * 10}%` }}
          />
        ))}
        {[0, 50, 100].map((t) => (
          <div
            key={t}
            className="absolute top-[calc(50%+17px)] -translate-x-1/2 t-label opacity-45"
            style={{ left: `${t}%`, fontSize: 9 }}
          >
            {t}
          </div>
        ))}
        <motion.div
          className="thumb absolute top-1/2 w-[34px] h-[34px] -ml-[17px] -mt-[17px] rounded-full bg-ink shadow-[0_0_0_5px_var(--bg),0_10px_24px_-8px_rgb(10_18_48/0.6)]"
          style={{ left: `${pct}%` }}
          animate={
            v == null && !reduce
              ? { x: [-28, 28, -28], opacity: [0.35, 0.6, 0.35] }
              : { x: 0, opacity: 1, scale: pressed ? 1.18 : 1 }
          }
          transition={
            v == null && !reduce
              ? { duration: 2.4, repeat: Infinity, ease: "easeInOut" }
              : { type: "spring", stiffness: 500, damping: 30 }
          }
        />
      </div>
    </div>
  );
}
