/**
 * Motion vocabulary for SNOB, after Apple's "Designing Fluid Interfaces".
 *
 * Springs, not timed curves: a spring starts from the current on-screen value,
 * takes the gesture's velocity, and can be re-targeted mid-flight. Apple's two
 * designer-facing knobs map onto framer-motion like this:
 *   damping ratio 1.0  → bounce 0   (critically damped, no overshoot)
 *   damping ratio 0.8  → bounce ~0.2
 *   response (s)       → visualDuration (s)
 */
import type { Transition } from "framer-motion";

const spring = (visualDuration: number, bounce = 0): Transition => ({ type: "spring", visualDuration, bounce });

export const springs = {
  /** default for anything that moves or resizes: no overshoot */
  ui: spring(0.38),
  /** quick state changes: toggles, selection thumbs, chips */
  snappy: spring(0.26),
  /** move / reposition (Apple: damping 1.0, response 0.4) */
  move: spring(0.4),
  /** drawers and sheets (Apple: damping 0.8, response 0.3); bounce only after a flick */
  sheet: spring(0.32),
  sheetFlick: spring(0.32, 0.18),
  /** something thrown: cards, momentum */
  flick: spring(0.4, 0.2),
  /** large surfaces arriving (recap, capture) */
  surface: spring(0.5),
} satisfies Record<string, Transition>;

/** Short opacity fade used in place of motion when the user asks for less of it. */
export const fade: Transition = { duration: 0.2, ease: [0.2, 0, 0, 1] };

/**
 * Where a flick will come to rest (Apple's sample code). decelerationRate 0.998
 * feels like a scroll view; 0.99 is snappier. Velocity in px/s.
 */
export function project(velocity: number, decelerationRate = 0.998) {
  return ((velocity / 1000) * decelerationRate) / (1 - decelerationRate);
}

/** Soft boundary: the further past the edge, the less the element follows. */
export function rubberband(overshoot: number, dimension: number, constant = 0.55) {
  const sign = Math.sign(overshoot);
  const o = Math.abs(overshoot);
  return (sign * (o * dimension * constant)) / (dimension + constant * o);
}

/** Pick the snap point nearest to a projected endpoint. */
export function nearest(points: number[], value: number) {
  return points.reduce((best, p) => (Math.abs(p - value) < Math.abs(best - value) ? p : best), points[0]);
}

/** Velocity from the last ~80ms of pointer samples (px/s). */
export class VelocityTracker {
  private samples: { t: number; v: number }[] = [];
  add(v: number, t = performance.now()) {
    this.samples.push({ t, v });
    const cutoff = t - 100;
    while (this.samples.length > 2 && this.samples[0].t < cutoff) this.samples.shift();
  }
  reset() {
    this.samples = [];
  }
  /** px/s over the last 100ms; 0 if the pointer has been still for 40ms (a held finger throws nothing) */
  get velocity() {
    const s = this.samples;
    if (s.length < 2) return 0;
    if (performance.now() - s[s.length - 1].t > 40) return 0;
    const a = s[0];
    const b = s[s.length - 1];
    const dt = (b.t - a.t) / 1000;
    return dt > 0 ? (b.v - a.v) / dt : 0;
  }
}
