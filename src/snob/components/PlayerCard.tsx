"use client";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { getFit } from "../data/fits";
import { divisionFor } from "../data/world";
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
  const div = divisionFor(rating);
  const [c1, c2] = BG[div.id];
  const ink = div.id === "elite" ? "#070c1f" : "#eef3fb";
  const accent = div.id === "elite" ? "#070c1f" : div.color;
  const fit = getFit(fitId);
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const rx = useSpring(useTransform(my, [0, 1], [9, -9]), { stiffness: 180, damping: 18 });
  const ry = useSpring(useTransform(mx, [0, 1], [-11, 11]), { stiffness: 180, damping: 18 });
  const sheenX = useTransform(mx, (v) => `${v * 100}%`);
  const sheenY = useTransform(my, (v) => `${v * 100}%`);
  const sheen = useTransform([sheenX, sheenY], ([x, y]) => `radial-gradient(circle at ${x} ${y}, rgba(255,255,255,.28), rgba(255,255,255,0) 55%)`);
  const h = width * 1.4;

  return (
    <div style={{ perspective: 900, width, height: h }} className="mx-auto">
      <motion.div
        className="relative w-full h-full rounded-[20px] overflow-hidden tap"
        style={{
          rotateX: interactive && !reduce ? rx : 0,
          rotateY: interactive && !reduce ? ry : 0,
          transformStyle: "preserve-3d",
          background: `linear-gradient(160deg, ${c1} 0%, ${c2} 100%)`,
          color: ink,
          boxShadow: `0 30px 60px -20px rgb(7 12 31 / .55), inset 0 0 0 1px ${accent}55`,
        }}
        onPointerMove={(e) => {
          if (!interactive) return;
          const r = e.currentTarget.getBoundingClientRect();
          mx.set((e.clientX - r.left) / r.width);
          my.set((e.clientY - r.top) / r.height);
        }}
        onPointerLeave={() => {
          mx.set(0.5);
          my.set(0.5);
        }}
      >
        {/* giant rating, set behind the figure */}
        <div className="absolute -right-2 top-6 t-cond leading-none" style={{ fontSize: width * 0.62, color: accent, opacity: div.id === "elite" ? 0.16 : 0.2 }}>
          {Math.floor(rating / 100)}
        </div>
        <div className="absolute inset-x-0 bottom-[22%] top-[12%]">
          {fit.cutout ? (
            <FitImg fit={fit} cutout className="w-full h-full drop-shadow-[0_18px_24px_rgba(0,0,0,.35)]" position="50% 100%" alt="" />
          ) : (
            <div className="w-full h-full" style={{ WebkitMaskImage: "linear-gradient(to bottom, #000 70%, transparent)" }}>
              <FitImg fit={fit} className="w-full h-full" alt="" />
            </div>
          )}
        </div>
        <div className="absolute left-4 top-4 right-4 flex items-start justify-between">
          <div className="flex items-center gap-2">
            <DivisionGlyph div={div} size={18} />
            <div>
              <div className="t-label" style={{ color: ink, letterSpacing: "0.16em" }}>
                {div.name} {div.step}
              </div>
              <div className="t-label mt-0.5" style={{ color: ink, opacity: 0.6 }}>
                {rank ?? city}
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="t-cond leading-none" style={{ fontSize: 30 }}>
              {rating.toLocaleString()}
            </div>
            <div className="t-label" style={{ opacity: 0.6, color: ink }}>
              Rating
            </div>
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-0 pt-10 px-4 pb-4" style={{ background: `linear-gradient(to top, ${c1} 55%, transparent)` }}>
          <div className="t-display leading-[0.85]" style={{ fontSize: width * 0.13 }}>
            {name}
          </div>
          <div className="t-label mt-1.5" style={{ color: ink, opacity: 0.65 }}>
            {hood ? `${hood} · ` : ""}
            {city}
          </div>
          <div className="flex mt-3 pt-3" style={{ borderTop: `1px solid ${ink}22` }}>
            {stats.map((s, i) => (
              <div key={s.k} className="flex-1" style={{ borderLeft: i ? `1px solid ${ink}22` : undefined, paddingLeft: i ? 10 : 0 }}>
                <div className="t-cond text-[22px] leading-none">{s.v}</div>
                <div className="t-label mt-1" style={{ color: ink, opacity: 0.6, fontSize: 9 }}>
                  {s.k}
                </div>
              </div>
            ))}
          </div>
        </div>
        {interactive && !reduce && <motion.div className="absolute inset-0 pointer-events-none mix-blend-soft-light" style={{ background: sheen }} />}
      </motion.div>
    </div>
  );
}
