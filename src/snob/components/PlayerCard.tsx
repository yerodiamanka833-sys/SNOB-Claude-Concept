"use client";
/**
 * The player card: a trading card you can press and tilt.
 *
 * - The tilt follows the pointer 1:1 while it hovers or presses the card. If the
 *   card is resting somewhere else when you touch it, a very short spring
 *   closes the gap first (from the live angle), then tracking is direct.
 * - On release it springs back from wherever it is, carrying the pointer's
 *   velocity. Grab it again mid-spring and it follows you from there.
 * - Dragging past the edge rubber-bands instead of stopping hard.
 * - A specular highlight moves with the tilt, so the light reads as fixed.
 * - Reduced motion: no tilt, no highlight.
 */
import { animate, motion, useMotionValue, useReducedMotion, useTransform, type Transition } from "framer-motion";
import { useLayoutEffect, useRef, type PointerEvent as RPointerEvent } from "react";
import { getFit } from "../data/fits";
import { divisionFor } from "../data/world";
import { rubberband, springs } from "../apple/motion";
import { DivisionGlyph } from "./Brand";
import { FitImg } from "./Bits";

const BG: Record<string, [string, string]> = {
  elite: ["#ff5a2c", "#ff7a4f"],
  diamond: ["#0b1638", "#14285e"],
  platinum: ["#0b2a2c", "#12403f"],
  gold: ["#1d1608", "#33270e"],
  silver: ["#161b23", "#28303c"],
  bronze: ["#1d120a", "#3a2415"],
};

/** degrees at the card's edge */
const MAX_X = 9;
const MAX_Y = 12;
/** closes the gap between the resting angle and the pointer on first contact */
const CATCH: Transition = { type: "spring", visualDuration: 0.14, bounce: 0 };

export function PlayerCard({
  name,
  hood,
  city = "Chicago",
  rating,
  fitId,
  stats,
  width = 260,
  rank,
  interactive = true,
}: {
  name: string;
  hood?: string;
  city?: string;
  rating: number;
  fitId: string;
  stats: { k: string; v: string }[];
  width?: number;
  rank?: string;
  interactive?: boolean;
}) {
  const reduce = useReducedMotion();
  const live = interactive && !reduce;
  const div = divisionFor(rating);
  const [c1, c2] = BG[div.id];
  const ink = div.id === "elite" ? "#070c1f" : "#eef3fb";
  const accent = div.id === "elite" ? "#070c1f" : div.color;
  const fit = getFit(fitId);
  const h = Math.round(width * 1.4);

  const frame = useRef<HTMLDivElement>(null);
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const scale = useMotionValue(1);
  const mode = useRef<"idle" | "catch" | "track">("idle");
  const pressed = useRef(false);

  // Pan the page vertically from the card on touch, tilt with horizontal drags.
  // Inside a horizontal carousel, leave both pan directions to the scroller.
  useLayoutEffect(() => {
    const el = frame.current;
    if (!el) return;
    let p = el.parentElement;
    let action = "pan-y";
    while (p) {
      const ox = getComputedStyle(p).overflowX;
      if ((ox === "auto" || ox === "scroll") && p.scrollWidth > p.clientWidth + 1) {
        action = "manipulation";
        break;
      }
      p = p.parentElement;
    }
    el.style.touchAction = action;
  }, []);

  // Highlight sits where the card dips toward the pointer, and brightens with the tilt.
  const shine = useTransform([rx, ry], ([x, y]: number[]) => {
    const px = 50 + (y / MAX_Y) * 46;
    const py = 50 - (x / MAX_X) * 46;
    return `radial-gradient(110% 80% at ${px}% ${py}%, rgba(255,255,255,0.42), rgba(255,255,255,0.12) 32%, rgba(255,255,255,0) 60%)`;
  });
  const shineOpacity = useTransform([rx, ry], ([x, y]: number[]) => Math.min(1, Math.hypot(x / MAX_X, y / MAX_Y)));

  const target = (e: RPointerEvent) => {
    const r = frame.current!.getBoundingClientRect(); // the untransformed frame, not the tilting card
    const soft = (v: number) => {
      const over = Math.abs(v) - 0.5;
      return over > 0 ? Math.sign(v) * (0.5 + rubberband(over, 0.5)) : v;
    };
    const nx = soft((e.clientX - r.left) / r.width - 0.5);
    const ny = soft((e.clientY - r.top) / r.height - 0.5);
    // the side under the pointer dips away, as if pressed
    return { x: -ny * 2 * MAX_X, y: nx * 2 * MAX_Y };
  };

  const engage = (e: RPointerEvent) => {
    const t = target(e);
    rx.stop();
    ry.stop();
    if (Math.abs(rx.get() - t.x) < 1 && Math.abs(ry.get() - t.y) < 1) {
      mode.current = "track";
      rx.set(t.x);
      ry.set(t.y);
    } else {
      mode.current = "catch";
      animate(rx, t.x, CATCH);
      animate(ry, t.y, CATCH);
    }
  };

  const follow = (e: RPointerEvent) => {
    if (mode.current === "idle") return;
    const t = target(e);
    if (mode.current === "catch") {
      if (Math.abs(rx.get() - t.x) < 0.75 && Math.abs(ry.get() - t.y) < 0.75) {
        mode.current = "track";
        rx.stop();
        ry.stop();
        rx.set(t.x);
        ry.set(t.y);
      } else {
        animate(rx, t.x, CATCH);
        animate(ry, t.y, CATCH);
      }
      return;
    }
    rx.set(t.x);
    ry.set(t.y);
  };

  // From the live angle, with the velocity the pointer left it (framer reads it off the value).
  const settle = () => {
    mode.current = "idle";
    animate(rx, 0, springs.ui);
    animate(ry, 0, springs.ui);
  };

  const handlers = live
    ? {
        onPointerEnter: (e: RPointerEvent<HTMLDivElement>) => {
          if (e.pointerType === "mouse" && e.buttons === 0) engage(e);
        },
        onPointerDown: (e: RPointerEvent<HTMLDivElement>) => {
          if (e.pointerType === "mouse" && e.button !== 0) return;
          pressed.current = true;
          e.currentTarget.setPointerCapture?.(e.pointerId);
          engage(e);
          animate(scale, 0.98, springs.snappy);
        },
        onPointerMove: (e: RPointerEvent<HTMLDivElement>) => follow(e),
        onPointerUp: (e: RPointerEvent<HTMLDivElement>) => {
          pressed.current = false;
          animate(scale, 1, springs.snappy);
          if (e.currentTarget.hasPointerCapture?.(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
          const r = frame.current!.getBoundingClientRect();
          const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
          // a mouse that lets go over the card keeps hovering it; a finger lifting is a release
          if (e.pointerType !== "mouse" || !inside) settle();
        },
        onPointerLeave: () => {
          if (!pressed.current) settle();
        },
        onPointerCancel: () => {
          pressed.current = false;
          animate(scale, 1, springs.snappy);
          settle();
        },
      }
    : {};

  const statSize = Math.max(17, Math.round(width * 0.08));

  return (
    <div
      ref={frame}
      {...handlers}
      style={{ perspective: 900, width, height: h }}
      className="mx-auto select-none"
      role="img"
      aria-label={`Player card: ${name}, ${div.name} ${div.step}, rating ${rating.toLocaleString()}${rank ? `, ${rank}` : ""}. ${stats.map((s) => `${s.k} ${s.v}`).join(", ")}.`}
    >
      <motion.div
        className="relative w-full h-full rounded-[24px] overflow-hidden"
        style={{
          rotateX: live ? rx : 0,
          rotateY: live ? ry : 0,
          scale: live ? scale : 1,
          background: `linear-gradient(160deg, ${c1} 0%, ${c2} 100%)`,
          color: ink,
          boxShadow: `0 28px 56px -22px rgb(7 12 31 / .55), 0 2px 6px rgb(7 12 31 / .12), inset 0 0 0 0.5px ${accent}66, inset 0 1px 0 rgb(255 255 255 / .14)`,
        }}
      >
        {/* the division's hundreds, set behind the figure */}
        <div aria-hidden className="absolute -right-1 top-8 t-score leading-none" style={{ fontSize: width * 0.58, color: accent, opacity: div.id === "elite" ? 0.14 : 0.18 }}>
          {Math.floor(rating / 100)}
        </div>

        <div className="absolute inset-x-0 bottom-[22%] top-[13%]">
          {fit.cutout ? (
            <FitImg fit={fit} cutout className="w-full h-full drop-shadow-[0_18px_24px_rgba(0,0,0,.35)]" position="50% 100%" alt="" />
          ) : (
            <div className="w-full h-full" style={{ WebkitMaskImage: "linear-gradient(to bottom, #000 70%, transparent)", maskImage: "linear-gradient(to bottom, #000 70%, transparent)" }}>
              <FitImg fit={fit} className="w-full h-full" alt="" />
            </div>
          )}
        </div>

        <div className="absolute left-4 top-4 right-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <DivisionGlyph div={div.id === "elite" ? { ...div, color: ink } : div} size={20} className="shrink-0" />
            <div className="min-w-0">
              <div className="t-caption-1 font-semibold leading-tight truncate">
                {div.name} {div.step}
              </div>
              <div className="t-caption-1 leading-tight truncate" style={{ opacity: 0.72 }}>
                {rank ?? city}
              </div>
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="t-score" style={{ fontSize: Math.round(width * 0.11) }}>
              {rating.toLocaleString()}
            </div>
            <div className="t-caption-1 mt-0.5" style={{ opacity: 0.72 }}>
              Rating
            </div>
          </div>
        </div>

        <div className="absolute inset-x-0 bottom-0 pt-12 px-4 pb-4" style={{ background: `linear-gradient(to top, ${c1} 56%, ${c1}00)` }}>
          <div className="font-bold leading-[1.02] tracking-[-0.03em] break-words" style={{ fontSize: Math.round(width * 0.12) }}>
            {name}
          </div>
          <div className="t-footnote mt-1" style={{ opacity: 0.72 }}>
            {hood ? `${hood}, ` : ""}
            {city}
          </div>
          <div className="flex mt-3 pt-3" style={{ boxShadow: `inset 0 0.5px 0 ${ink}33` }}>
            {stats.map((s, i) => (
              <div key={s.k} className="flex-1 min-w-0" style={{ boxShadow: i ? `inset 0.5px 0 0 ${ink}33` : undefined, paddingLeft: i ? 10 : 0 }}>
                <div className="t-score" style={{ fontSize: statSize }}>
                  {s.v}
                </div>
                <div className="t-caption-1 mt-1 truncate" style={{ opacity: 0.72 }}>
                  {s.k}
                </div>
              </div>
            ))}
          </div>
        </div>

        {live && <motion.div aria-hidden className="absolute inset-0 pointer-events-none" style={{ background: shine, opacity: shineOpacity }} />}
      </motion.div>
    </div>
  );
}
