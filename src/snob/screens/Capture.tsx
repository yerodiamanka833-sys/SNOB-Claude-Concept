"use client";
/**
 * Today's fit: camera → critic → prediction → commit → the critic looks → reveal.
 *
 * Presentation, after iOS zoom transitions: the surface grows out of the camera
 * button (bottom right) and folds back into it along the same path. Drag down
 * anywhere on the chrome to dismiss: the surface follows the finger 1:1 from
 * where you grabbed it and shrinks as it goes, rubber-bands upward, and on
 * release the flick is projected to decide dismiss vs. stay, with the release
 * velocity handed to the spring. It can be caught mid-flight while closing.
 */
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  usePresence,
  useReducedMotion,
  useScroll,
  useTransform,
  type AnimationPlaybackControls,
  type MotionValue,
  type Transition,
} from "framer-motion";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type SVGProps } from "react";
import { useSnob } from "../store";
import { useUI } from "../ui";
import { getFit, registerFit, type Fit } from "../data/fits";
import { CATEGORIES, INTENSITIES, PROCESSING_LINES, critique, scoreFromPalette, tierFor, type Intensity } from "../data/critic";
import { myStats } from "../data/derive";
import { DEMO_DATE, fmtShort } from "../lib/time";
import { chime, shutter, swoosh, tap, thud, tick } from "../lib/feedback";
import { FitImg } from "../components/Bits";
import { IGavel } from "../components/Icons";
import { Button, GlassButton, SegmentedControl, toast } from "../apple/Controls";
import { SCamera, SCheck, SChevronLeft, SShare, SXmark } from "../apple/Symbols";
import { VelocityTracker, fade, project, rubberband, springs } from "../apple/motion";
import { BoxScore, CriticNotes, MarkedPhoto, useContain } from "./Breakdown";

type Step = "camera" | "critic" | "predict" | "commit" | "processing" | "reveal";
const SETUP: Step[] = ["camera", "critic", "predict", "commit"];

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const titleCase = (s: string) => s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
const TODAY = titleCase(fmtShort(DEMO_DATE));
/** Bars over the reveal: a material, frosted nearly opaque so text never fights what scrolls under it. */
const FROST = "color-mix(in srgb, var(--bg) 92%, transparent)";
/** How much the surface shrinks per screen-height of downward drag. */
const SHRINK = 0.5;

/* ───────────────────────── Local symbols (SF manner) ───────────────────────── */

type SP = SVGProps<SVGSVGElement> & { size?: number };
const sym = (size = 24): SVGProps<SVGSVGElement> => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
});
const STimer = ({ size, ...p }: SP) => (
  <svg {...sym(size)} {...p}>
    <circle cx="12" cy="13.2" r="7.6" />
    <path d="M12 9.4v3.8l2.4 1.6M9.6 2.8h4.8M18.6 6.4l1.3-1.3" />
  </svg>
);
const SFlip = ({ size, ...p }: SP) => (
  <svg {...sym(size)} {...p}>
    <path d="M4.6 11.2A7.5 7.5 0 0117.6 7l1.8 1.9" />
    <path d="M19.4 4.6v4.3h-4.3" />
    <path d="M19.4 12.8A7.5 7.5 0 016.4 17l-1.8-1.9" />
    <path d="M4.6 19.4v-4.3h4.3" />
  </svg>
);
const SPhotos = ({ size, ...p }: SP) => (
  <svg {...sym(size)} {...p}>
    <rect x="3.4" y="6.6" width="14.2" height="11.6" rx="2.6" />
    <path d="M7 3.6h10.6a3 3 0 013 3V14" />
    <path d="M3.6 15.4l3.7-3.4a1.5 1.5 0 012 0l4.1 3.8" />
    <circle cx="13.4" cy="10.2" r="1.35" fill="currentColor" stroke="none" />
  </svg>
);
const SChevronDown = ({ size, ...p }: SP) => (
  <svg {...sym(size)} strokeWidth={2.2} {...p}>
    <path d="M5.5 9.5L12 16l6.5-6.5" />
  </svg>
);

/* ───────────────────────── Where the surface comes from ───────────────────────── */

type Geo = { W: number; H: number; cx: number; cy: number; w: number; h: number; r: number; cap: boolean; fill: string; ink: string };

const tabButton = () => document.querySelector<HTMLElement>('#snob-app nav[aria-label="Primary"] > button');

/** The control that opened the surface, if it still has focus (the camera button, or Today's card). */
function pickTrigger(): HTMLElement | null {
  const a = typeof document !== "undefined" ? document.activeElement : null;
  return a instanceof HTMLElement && /shoot today/i.test(a.getAttribute("aria-label") || a.textContent || "") ? a : null;
}

/** The origin's centre, size and corner radius in app coordinates (the device frame may be scaled). */
function measure(trigger: HTMLElement | null): Geo {
  const app = document.getElementById("snob-app");
  const W = app?.offsetWidth || window.innerWidth;
  const H = app?.offsetHeight || window.innerHeight;
  const tab = tabButton();
  const el = trigger && trigger.isConnected && trigger.offsetWidth > 0 ? trigger : tab;
  if (!app || !el) return { W, H, cx: W - 47, cy: H - 47, w: 62, h: 62, r: 31, cap: true, fill: "var(--tint)", ink: "var(--on-tint)" };
  const a = app.getBoundingClientRect();
  const k = a.width / W || 1;
  const b = el.getBoundingClientRect();
  const w = el.offsetWidth;
  const h = el.offsetHeight;
  const cs = getComputedStyle(el);
  return {
    W,
    H,
    cx: (b.left + b.width / 2 - a.left) / k,
    cy: (b.top + b.height / 2 - a.top) / k,
    w,
    h,
    r: Math.min(parseFloat(cs.borderTopLeftRadius) || 0, Math.min(w, h) / 2),
    cap: el === tab,
    fill: cs.backgroundColor,
    ink: cs.color,
  };
}

/** The surface's transform (origin top-left) when folded into its origin. */
function folded(g: Geo) {
  const s = g.w / g.W;
  return { tx: g.cx - (s * g.W) / 2, ty: g.cy - (s * g.H) / 2, sc: s, crop: Math.max(0, (g.H - g.h / s) / 2) };
}

type Pose = { tx: number; ty: number; sc: number };

/**
 * Motion values + gesture handling for the presented surface. Everything
 * animates from the current on-screen value, so any transition can be
 * interrupted by a new one or by the finger.
 */
function useSurface(reduce: boolean, canDrag: boolean) {
  const [isPresent, safeToRemove] = usePresence();
  const [init] = useState(() => {
    const trigger = pickTrigger();
    const g = measure(trigger);
    return { trigger, g, f: folded(g) };
  });
  const trigger = useRef(init.trigger);
  const geo = useRef(init.g);
  const tx = useMotionValue(reduce ? 0 : init.f.tx);
  const ty = useMotionValue(reduce ? 0 : init.f.ty);
  const sc = useMotionValue(reduce ? 1 : init.f.sc);
  const m = useMotionValue(reduce ? 1 : 0); // morph: 0 = shaped like the origin, 1 = full screen
  const op = useMotionValue(reduce ? 0 : 1);
  const crop = useMotionValue(init.f.crop);
  const r0 = useMotionValue(init.g.r);
  const capOn = useMotionValue(init.g.cap ? 1 : 0);
  const fill = useMotionValue(init.g.fill);
  const ink = useMotionValue(init.g.ink);

  const clipPath = useTransform([m, sc, tx, ty, crop, r0], ([mm, s, x, y, c0, r]: number[]) => {
    // corners round as soon as the surface leaves rest, and match the origin's shape when folded
    const lift = clamp01(Math.max((1 - s) / 0.03, (Math.abs(x) + Math.abs(y)) / 30));
    const rv = r * (1 - mm) + 38 * lift * mm;
    const c = c0 * (1 - mm);
    const rl = rv / Math.max(s, 0.02);
    return c < 0.25 && rl < 0.25 ? "none" : `inset(${c.toFixed(2)}px 0px ${c.toFixed(2)}px 0px round ${rl.toFixed(2)}px)`;
  });
  const opacity = useTransform([op, m, capOn], ([o, mm, c]: number[]) => o * (c ? 1 : clamp01(mm / 0.3)));
  const scrim = useTransform([m, sc, op], ([mm, s, o]: number[]) => 0.5 * o * mm * clamp01((s - 0.35) / 0.65));
  const capOpacity = useTransform([m, capOn], ([mm, c]: number[]) => (c ? 1 - clamp01(mm / 0.4) : 0));
  const inv = useTransform(sc, (s) => 1 / Math.max(s, 0.05));

  const anims = useRef<AnimationPlaybackControls[]>([]);
  const token = useRef(0);
  const phase = useRef<"opening" | "open" | "drag" | "closing" | "closed">("opening");
  const remove = useRef<(() => void) | null>(null);
  const present = useRef(isPresent);

  const stop = () => {
    anims.current.forEach((a) => a.stop());
    anims.current = [];
    token.current++;
  };

  const run = (to: Pose & { m: number }, t: Transition, vel?: Pose, done?: () => void) => {
    stop();
    const id = token.current;
    let left = 4;
    const finish = () => {
      if (id === token.current && --left === 0) done?.();
    };
    const go = (mv: MotionValue<number>, target: number, v?: number) =>
      animate(mv, target, v === undefined ? { ...t, onComplete: finish } : { ...t, velocity: v, onComplete: finish });
    anims.current = [go(tx, to.tx, vel?.tx), go(ty, to.ty, vel?.ty), go(sc, to.sc, vel?.sc), go(m, to.m)];
  };

  const open = (vel?: Pose) => {
    phase.current = "opening";
    const done = () => (phase.current = "open");
    if (reduce) {
      stop();
      anims.current = [animate(op, 1, fade), animate(ty, 0, { ...fade, onComplete: done })];
      return;
    }
    const flicked = !!vel && Math.abs(vel.ty) > 900;
    run({ tx: 0, ty: 0, sc: 1, m: 1 }, flicked ? springs.flick : springs.surface, vel, done);
  };

  const close = (vel?: Pose) => {
    phase.current = "closing";
    const done = () => {
      phase.current = "closed";
      remove.current?.();
    };
    if (reduce) {
      stop();
      anims.current = [animate(op, 0, { ...fade, onComplete: done })];
      return;
    }
    // re-aim at the origin (after a submission, that is always the tab bar's score button)
    if (m.get() > 0.9) {
      const g = measure(useSnob.getState().submission ? null : trigger.current);
      geo.current = g;
      crop.set(folded(g).crop);
      r0.set(g.r);
      capOn.set(g.cap ? 1 : 0);
      fill.set(g.fill);
      ink.set(g.ink);
    }
    const f = folded(geo.current);
    run({ tx: f.tx, ty: f.ty, sc: f.sc, m: 0 }, springs.surface, vel, done);
  };

  // grow out of the origin on mount
  useLayoutEffect(() => {
    open();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // AnimatePresence: fold back into the origin, or re-open if presented again mid-close
  useEffect(() => {
    present.current = isPresent;
    if (isPresent) {
      remove.current = null;
      if (phase.current === "closing" || phase.current === "closed") open();
    } else {
      remove.current = safeToRemove ?? null;
      if (phase.current === "closed") safeToRemove?.();
      else if (phase.current !== "closing" && phase.current !== "drag") close();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPresent]);

  /* ── drag to dismiss ── */
  const drag = useRef<null | { id: number; x0: number; y0: number; live: boolean; gx: number; gy: number; s0: number; py0: number; k: number; left: number; top: number; vt: VelocityTracker }>(null);
  const suppress = useRef(false);

  const local = (e: React.PointerEvent) => {
    const d = drag.current!;
    return { x: (e.clientX - d.left) / d.k, y: (e.clientY - d.top) / d.k };
  };

  const grab = (e: React.PointerEvent) => {
    const d = drag.current!;
    stop();
    phase.current = "drag";
    suppress.current = true;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const p = local(e);
    const s = sc.get();
    d.gx = (p.x - tx.get()) / s; // respect where it was grabbed
    d.gy = (p.y - ty.get()) / s;
    d.s0 = s;
    d.py0 = p.y;
    d.live = true;
    d.vt.reset();
    d.vt.add(p.y);
    if (!reduce && m.get() < 1) anims.current.push(animate(m, 1, springs.ui)); // caught mid-close: it opens back up in your hand
    if (!present.current) useUI.getState().open("capture");
  };

  const onPointerDown = (e: React.PointerEvent) => {
    suppress.current = false;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const catching = phase.current === "closing";
    if (!catching && (!canDrag || (e.target as HTMLElement).closest("[data-no-drag], input, textarea, select"))) return;
    const app = document.getElementById("snob-app");
    const a = app?.getBoundingClientRect();
    const k = a && app?.offsetWidth ? a.width / app.offsetWidth : 1;
    drag.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, live: false, gx: 0, gy: 0, s0: 1, py0: 0, k, left: a?.left ?? 0, top: a?.top ?? 0, vt: new VelocityTracker() };
    if (catching) grab(e);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (!d.live) {
      const dx = e.clientX - d.x0;
      const dy = e.clientY - d.y0;
      if (Math.hypot(dx, dy) < 10 * d.k) return; // hysteresis before committing to a direction
      if (Math.abs(dx) > Math.abs(dy)) {
        drag.current = null; // horizontal: not ours (the roll scrolls)
        return;
      }
      grab(e);
    }
    const p = local(e);
    d.vt.add(p.y);
    const { H } = geo.current;
    const dy = p.y - d.py0;
    if (reduce) {
      ty.set(dy >= 0 ? dy : rubberband(dy, H));
      return;
    }
    let s = d.s0 - (SHRINK * dy) / H;
    let push = 0;
    if (s > 1) {
      // pulled up past full size: soft boundary
      const over = ((s - 1) * H) / SHRINK;
      s = 1;
      push = over - rubberband(over, H);
    }
    s = Math.max(0.35, s);
    tx.set(p.x - s * d.gx);
    ty.set(p.y + push - s * d.gy);
    sc.set(s);
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (d.live) d.vt.add(local(e).y); // a finger held still before letting go has no velocity
    drag.current = null;
    if (!d.live) return;
    const v = d.vt.velocity;
    const { H } = geo.current;
    if (reduce) {
      if (ty.get() + project(v) > H * 0.2) {
        close();
        useUI.getState().close("capture");
      } else open();
      return;
    }
    const vel = { tx: tx.getVelocity(), ty: ty.getVelocity(), sc: sc.getVelocity() };
    const projected = sc.get() - (SHRINK * project(v)) / H; // where the flick would leave it
    if (projected < 1 - SHRINK * 0.26 || !present.current) {
      close(vel);
      useUI.getState().close("capture");
    } else open(vel);
  };

  const onClickCapture = (e: React.MouseEvent) => {
    if (!suppress.current) return;
    suppress.current = false;
    e.stopPropagation();
    e.preventDefault();
  };

  return {
    style: { x: tx, y: ty, scale: sc, originX: 0, originY: 0, clipPath, opacity },
    scrim,
    cap: { opacity: capOpacity, background: fill, color: ink, inv },
    handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp, onClickCapture },
    trigger,
  };
}

/* ───────────────────────── The flow ───────────────────────── */

export default function Capture({ roll }: { roll: Fit[] }) {
  const submit = useSnob((s) => s.submit);
  const existing = useSnob((s) => s.submission);
  const criticDefault = useSnob((s) => s.criticDefault);
  const reduce = !!useReducedMotion();
  const [step, setStep] = useState<Step>(existing ? "reveal" : "camera");
  const [dir, setDir] = useState(1);
  const [fit, setFit] = useState<Fit | null>(null);
  const [intensity, setIntensity] = useState<Intensity>(criticDefault);
  const [prediction, setPrediction] = useState(82);
  const close = useCallback(() => useUI.getState().close("capture"), []);
  const surface = useSurface(reduce, step !== "processing");
  const surfaceRef = useRef<HTMLDivElement>(null);

  const go = useCallback((s: Step, d = 1) => {
    setDir(d);
    setStep(s);
  }, []);
  const toReveal = useCallback(() => go("reveal"), [go]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape" && step !== "processing") close();
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [step, close]);

  // focus the dialog; hand focus back to whatever opened it
  const trigger = surface.trigger;
  useEffect(() => {
    surfaceRef.current?.focus({ preventScroll: true });
    const opener = trigger.current;
    return () => {
      const back = opener?.isConnected ? opener : tabButton();
      back?.focus({ preventScroll: true });
    };
  }, [trigger]);

  const commit = () => {
    if (!fit) return;
    if (fit.user) registerFit(fit);
    submit({ fitId: fit.id, score: fit.suggestedScore, intensity, prediction, userFit: fit.user ? fit : undefined });
    go("processing");
  };

  const back = () => go(step === "commit" ? "predict" : step === "predict" ? "critic" : "camera", -1);
  const setupIndex = SETUP.indexOf(step);
  const sub = existing;

  return (
    <div className="absolute inset-0 z-40 pointer-events-none">
      <motion.div className="absolute inset-0 bg-black" style={{ opacity: surface.scrim }} aria-hidden />
      <motion.div
        ref={surfaceRef}
        data-theme="dark"
        role="dialog"
        aria-modal="true"
        aria-label="Today's fit"
        tabIndex={-1}
        className="absolute inset-0 overflow-hidden bg-black text-label pointer-events-auto outline-none select-none"
        style={{ ...surface.style, touchAction: "none" }}
        {...surface.handlers}
      >
        {setupIndex >= 0 && (
          <TopBar
            index={setupIndex}
            onClose={close}
            onBack={back}
            right={step === "camera" ? <TimerSlot /> : null}
          />
        )}
        <AnimatePresence initial={false} custom={dir}>
          <motion.div
            key={step}
            custom={dir}
            variants={pageVariants(reduce, step === "processing" || step === "reveal")}
            initial="enter"
            animate="center"
            exit="exit"
            transition={reduce ? fade : springs.move}
            className="absolute inset-0 bg-black"
          >
            {step === "camera" && <CameraStep roll={roll} fit={fit} setFit={setFit} onNext={() => go("critic")} />}
            {step === "critic" && <CriticStep value={intensity} onChange={setIntensity} onNext={() => go("predict")} />}
            {step === "predict" && <PredictStep value={prediction} onChange={setPrediction} onNext={() => go("commit")} />}
            {step === "commit" && fit && <CommitStep fit={fit} intensity={intensity} prediction={prediction} onCommit={commit} />}
            {step === "processing" && fit && <Processing fit={fit} onDone={toReveal} />}
            {step === "reveal" && sub && <Reveal onClose={close} />}
          </motion.div>
        </AnimatePresence>

        {/* while folded, the surface wears the button it came from */}
        <motion.div className="absolute inset-0 grid place-items-center pointer-events-none" style={{ opacity: surface.cap.opacity, background: surface.cap.background, color: surface.cap.color }} aria-hidden>
          <motion.div style={{ scale: surface.cap.inv }}>
            {sub ? (
              <span className="t-score text-[22px] leading-none">{sub.score}</span>
            ) : (
              <SCamera size={27} filled style={{ ["--sym-cut" as string]: "var(--tint)" }} />
            )}
          </motion.div>
        </motion.div>
      </motion.div>
    </div>
  );
}

/** iOS navigation push/pop: the new page slides in over the old, which steps back a little. */
function pageVariants(reduce: boolean, crossfade: boolean) {
  if (reduce || crossfade) {
    return { enter: { opacity: 0, x: 0 }, center: { opacity: 1, x: 0, zIndex: 1 }, exit: { opacity: 0, x: 0, zIndex: 0 } };
  }
  return {
    enter: (d: number) => ({ x: d > 0 ? "100%" : "-28%", opacity: d > 0 ? 1 : 0.5, zIndex: d > 0 ? 1 : 0 }),
    center: { x: "0%", opacity: 1 },
    exit: (d: number) => ({ x: d > 0 ? "-28%" : "100%", opacity: d > 0 ? 0.5 : 1, zIndex: d > 0 ? 0 : 1 }),
  };
}

/* ───────────────────────── Chrome ───────────────────────── */

/** Glass circle for camera chrome on a black canvas. */
function ChromeButton({ icon: Icon, label, onClick, size = 44, children, active, className = "" }: { icon: (p: SP) => ReactNode; label: string; onClick: () => void; size?: number; children?: ReactNode; active?: boolean; className?: string }) {
  return (
    <button
      aria-label={label}
      title={label}
      onClick={() => {
        tap();
        onClick();
      }}
      className={`press material-thin material-edge rounded-full flex items-center justify-center gap-1.5 ${children ? "px-3.5" : ""} ${active ? "text-tint-text" : "text-label"} ${className}`}
      style={{ height: size, minWidth: size, background: "var(--fill-2)" }}
    >
      <Icon size={Math.round(size * 0.5)} />
      {children}
    </button>
  );
}

function TopBar({ index, onClose, onBack, right }: { index: number; onClose: () => void; onBack: () => void; right: ReactNode }) {
  return (
    <div className="absolute left-0 right-0 z-20 px-4 h-11 grid grid-cols-[1fr_auto_1fr] items-center" style={{ top: "calc(var(--sat) + 8px)" }}>
      <div className="justify-self-start">
        {index === 0 ? <ChromeButton icon={SXmark} label="Close" onClick={onClose} /> : <ChromeButton icon={SChevronLeft} label="Back" onClick={onBack} />}
      </div>
      <PageDots i={index} n={4} />
      <div className="justify-self-end">{right}</div>
    </div>
  );
}

function PageDots({ i, n }: { i: number; n: number }) {
  return (
    <div className="flex items-center gap-1.5" role="img" aria-label={`Step ${i + 1} of ${n}`}>
      {Array.from({ length: n }, (_, k) => (
        <motion.span
          key={k}
          className="h-1.5 rounded-full bg-label"
          initial={false}
          animate={{ width: k === i ? 18 : 6, opacity: k <= i ? 1 : 0.32 }}
          transition={springs.snappy}
        />
      ))}
    </div>
  );
}

/* Timer lives in the top bar but belongs to the camera step: a tiny shared store. */
let timerValue: 0 | 3 | 10 = 0;
const timerSubs = new Set<() => void>();
function useTimer() {
  const [t, setT] = useState(timerValue);
  useEffect(() => {
    const f = () => setT(timerValue);
    timerSubs.add(f);
    return () => {
      timerSubs.delete(f);
    };
  }, []);
  const set = (v: 0 | 3 | 10) => {
    timerValue = v;
    timerSubs.forEach((f) => f());
  };
  return [t, set] as const;
}

function TimerSlot() {
  const [timer, setTimer] = useTimer();
  return (
    <ChromeButton icon={STimer} label={timer ? `Timer: ${timer} seconds` : "Timer: off"} active={timer > 0} onClick={() => setTimer(timer === 0 ? 3 : timer === 3 ? 10 : 0)}>
      {timer > 0 && <span className="t-subhead font-semibold t-num">{timer}s</span>}
    </ChromeButton>
  );
}

/* ───────────────────────── 1. Camera ───────────────────────── */

function CameraStep({ roll, fit, setFit, onNext }: { roll: Fit[]; fit: Fit | null; setFit: (f: Fit) => void; onNext: () => void }) {
  const reduce = useReducedMotion();
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [facing, setFacing] = useState<"user" | "environment">("user");
  const [timer] = useTimer();
  const [count, setCount] = useState<number | null>(null);
  const flash = useMotionValue(0);
  const timers = useRef<number[]>([]);

  useEffect(() => () => stream?.getTracks().forEach((t) => t.stop()), [stream]);
  useEffect(() => () => timers.current.forEach((t) => clearTimeout(t)), []);

  const startCam = async (face = facing) => {
    try {
      stream?.getTracks().forEach((t) => t.stop());
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: face, width: { ideal: 1080 }, height: { ideal: 1920 } }, audio: false });
      setStream(s);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = s;
          void videoRef.current.play();
        }
      });
    } catch {
      toast("Camera unavailable here. Use the roll or upload a photo");
    }
  };

  const stopCam = () => {
    stream?.getTracks().forEach((t) => t.stop());
    setStream(null);
  };

  const snapVideo = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const ratio = 2 / 3;
    let sw = v.videoWidth;
    let sh = v.videoHeight;
    if (sw / sh > ratio) sw = sh * ratio;
    else sh = sw / ratio;
    const c = document.createElement("canvas");
    c.width = Math.round(Math.min(720, sw));
    c.height = Math.round(c.width / ratio);
    const ctx = c.getContext("2d")!;
    if (facing === "user") {
      ctx.translate(c.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(v, (v.videoWidth - sw) / 2, (v.videoHeight - sh) / 2, sw, sh, 0, 0, c.width, c.height);
    const f = userFitFromCanvas(c);
    stopCam();
    setFit(f);
  };

  const fire = () => {
    // sound, haptic and flash on the same frame
    shutter();
    flash.set(reduce ? 0.55 : 1);
    animate(flash, 0, { duration: 0.42, ease: [0.2, 0, 0, 1] });
    if (stream) snapVideo();
    timers.current.push(window.setTimeout(onNext, stream ? 450 : 380));
  };

  const shoot = () => {
    if (count != null) return;
    if (!stream && !fit) {
      toast("Pick a fit from the roll, upload one, or start the camera");
      return;
    }
    if (!timer) return fire();
    let n: number = timer;
    setCount(n);
    const id = window.setInterval(() => {
      n -= 1;
      if (n <= 0) {
        clearInterval(id);
        setCount(null);
        fire();
      } else {
        setCount(n);
        tick(0.4);
      }
    }, 1000);
    timers.current.push(id);
  };

  const onFile = (file?: File | null) => {
    if (!file) return;
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, 1000 / img.height, 800 / img.width);
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      setFit(userFitFromCanvas(c));
      stopCam();
      tap();
    };
    img.src = url;
  };

  return (
    <div className="absolute inset-0 flex flex-col" style={{ paddingTop: "calc(var(--sat) + 60px)", paddingBottom: "var(--sab)" }}>
      {/* viewfinder */}
      <div className="relative flex-1 min-h-0 mx-3 rounded-[22px] overflow-hidden bg-bg">
        {stream ? (
          <video ref={videoRef} playsInline muted className="absolute inset-0 w-full h-full object-cover" style={{ transform: facing === "user" ? "scaleX(-1)" : undefined }} />
        ) : fit ? (
          <AnimatePresence initial={false}>
            <motion.div
              key={fit.id}
              className="absolute inset-0"
              style={{ backgroundColor: fit.palette?.[1] }}
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={reduce ? fade : springs.ui}
            >
              <FitImg fit={fit} className="absolute inset-0 w-full h-full" eager />
            </motion.div>
          </AnimatePresence>
        ) : (
          <EmptyViewfinder onCamera={() => startCam()} />
        )}

        {/* framing guide: collar to shoes (photos stay collar-down) */}
        {(stream || !fit) && (
          <>
            <div className="absolute inset-x-4 top-[7%] h-px bg-white/30 pointer-events-none">
              <span className="absolute left-0 -top-[18px] t-caption-2 font-semibold text-white/70">Collar</span>
            </div>
            <div className="absolute inset-x-4 bottom-[5%] h-px bg-white/30 pointer-events-none">
              <span className="absolute left-0 top-1.5 t-caption-2 font-semibold text-white/70">Shoes</span>
            </div>
          </>
        )}

        <AnimatePresence>
          {count != null && (
            <motion.div
              key={count}
              className="absolute inset-0 grid place-items-center pointer-events-none"
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.35 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={reduce ? fade : springs.snappy}
            >
              <span className="t-score text-[160px] text-white drop-shadow-[0_4px_24px_rgb(0_0_0/0.45)]" aria-live="assertive">
                {count}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
        <motion.div className="absolute inset-0 bg-white pointer-events-none" style={{ opacity: flash }} aria-hidden />
      </div>

      {/* roll */}
      <div className="pt-3">
        <div className="px-5 pb-1.5 t-footnote font-semibold text-label-2">Demo roll</div>
        <div className="flex gap-2.5 overflow-x-auto no-scrollbar snap-x snap-mandatory scroll-px-5 px-5 py-1.5" style={{ touchAction: "pan-x" }}>
          {roll.map((r) => {
            const on = fit?.id === r.id;
            return (
              <button
                key={r.id}
                onClick={() => {
                  tap();
                  stopCam();
                  setFit(r);
                }}
                className="press relative shrink-0 snap-start w-[52px] h-[70px]"
                aria-label={`Select fit: ${r.description}`}
                aria-pressed={on}
              >
                <span className="absolute inset-0 rounded-[12px] overflow-hidden" style={{ backgroundColor: r.palette?.[1] }}>
                  <FitImg fit={r} thumb className="w-full h-full" />
                </span>
                <motion.span
                  className="absolute -inset-[4px] rounded-[15px] border-[2.5px] border-white pointer-events-none"
                  initial={false}
                  animate={{ opacity: on ? 1 : 0, scale: on ? 1 : 0.88 }}
                  transition={reduce ? fade : springs.snappy}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* controls: library · shutter · camera */}
      <div className="flex items-center justify-between px-9 pt-3 pb-4">
        <ChromeButton icon={SPhotos} label="Upload a photo" size={50} onClick={() => fileRef.current?.click()} />
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
        <Shutter onFire={shoot} />
        {stream ? (
          <ChromeButton
            icon={SFlip}
            label="Flip camera"
            size={50}
            onClick={() => {
              const nf = facing === "user" ? "environment" : "user";
              setFacing(nf);
              void startCam(nf);
            }}
          />
        ) : (
          <ChromeButton icon={SCamera} label="Start camera" size={50} onClick={() => void startCam()} />
        )}
      </div>
    </div>
  );
}

/** The classic shutter: the disc gives under your finger, and fires on release. */
function Shutter({ onFire }: { onFire: () => void }) {
  const s = useMotionValue(1);
  const press = (down: boolean) => animate(s, down ? 0.86 : 1, springs.snappy);
  return (
    <button
      aria-label="Take photo"
      onPointerDown={() => press(true)}
      onPointerUp={() => press(false)}
      onPointerLeave={() => press(false)}
      onPointerCancel={() => press(false)}
      onClick={onFire}
      className="tap relative w-[78px] h-[78px] rounded-full grid place-items-center"
    >
      <span className="absolute inset-0 rounded-full border-[4px] border-white" />
      <motion.span className="w-[62px] h-[62px] rounded-full bg-white" style={{ scale: s }} />
    </button>
  );
}

function EmptyViewfinder({ onCamera }: { onCamera: () => void }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-10">
      <span className="w-16 h-16 rounded-full grid place-items-center bg-fill-2 text-label mb-5">
        <SCamera size={30} />
      </span>
      <div className="t-title-2 text-label">Show us the fit.</div>
      <div className="t-subhead text-label-2 mt-2 max-w-[30ch]">Collar to shoes. Start the camera, upload a photo, or pick one from the roll.</div>
      <Button variant="gray" size="md" icon={SCamera} className="mt-6" onClick={onCamera}>
        Start camera
      </Button>
    </div>
  );
}

/** Build a scorable fit from a captured/uploaded image (palette from real pixels). */
function userFitFromCanvas(c: HTMLCanvasElement): Fit {
  const ctx = c.getContext("2d")!;
  const { width: w, height: h } = c;
  const data = ctx.getImageData(Math.floor(w * 0.2), Math.floor(h * 0.12), Math.floor(w * 0.6), Math.floor(h * 0.82)).data;
  const buckets: Record<string, { n: number; r: number; g: number; b: number }> = {};
  for (let i = 0; i < data.length; i += 4 * 9) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const k = `${r >> 5}-${g >> 5}-${b >> 5}`;
    const e = (buckets[k] ??= { n: 0, r: 0, g: 0, b: 0 });
    e.n++;
    e.r += r;
    e.g += g;
    e.b += b;
  }
  const cols = Object.values(buckets)
    .sort((a, b) => b.n - a.n)
    .map((e) => [e.r / e.n, e.g / e.n, e.b / e.n]);
  const pal: number[][] = [];
  for (const col of cols) {
    if (pal.every((p) => Math.hypot(p[0] - col[0], p[1] - col[1], p[2] - col[2]) > 48)) pal.push(col);
    if (pal.length === 4) break;
  }
  const palette = pal.map((p) => "#" + p.map((v) => Math.round(v).toString(16).padStart(2, "0")).join(""));
  const url = c.toDataURL("image/jpeg", 0.82);
  const id = "u" + Date.now().toString(36);
  const s = scoreFromPalette(palette, id);
  const f: Fit = {
    id,
    src: url,
    thumb: url,
    cutout: null,
    w,
    h,
    palette,
    garments: [],
    description: "Your fit",
    styleTags: [],
    standout: s.standout,
    weakness: s.weakness,
    fix: s.fix,
    destination: "Somewhere you clearly planned for",
    standoutIdx: null,
    weaknessIdx: null,
    quality: 3,
    suggestedScore: s.score,
    season: "winter",
    user: true,
  };
  registerFit(f);
  return f;
}

/* ───────────────────────── Shared page bits ───────────────────────── */

function Page({ children }: { children: ReactNode }) {
  return (
    <div className="absolute inset-0 flex flex-col px-5" style={{ paddingTop: "calc(var(--sat) + 76px)", paddingBottom: "calc(max(var(--sab), 12px) + 12px)" }}>
      {children}
    </div>
  );
}

/** Cross-fades content in place when `k` changes (both states share one grid cell). */
function Crossfade({ k, children, className = "" }: { k: string; children: ReactNode; className?: string }) {
  return (
    <div className={`grid ${className}`}>
      <AnimatePresence initial={false}>
        <motion.div key={k} style={{ gridArea: "1 / 1" }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
          {children}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function TierCapsule({ score }: { score: number }) {
  const hot = score >= 90;
  return (
    <span
      className="inline-flex items-center h-7 px-3 rounded-full t-subhead font-semibold"
      style={{ background: hot ? "var(--tint)" : "var(--fill-2)", color: hot ? "var(--on-tint)" : "var(--label)" }}
    >
      {tierFor(score).name}
    </span>
  );
}

/* ───────────────────────── 2. Critic ───────────────────────── */

const SAMPLES: Record<Intensity, string> = {
  supportive: "Brave choices! Let one piece lead and you're there.",
  honest: "You have taste. You've chosen to exercise about 76% of it.",
  ruthless: "The jacket has requested a transfer. Approved.",
};

function CriticStep({ value, onChange, onNext }: { value: Intensity; onChange: (v: Intensity) => void; onNext: () => void }) {
  const it = INTENSITIES.find((x) => x.id === value)!;
  return (
    <Page>
      <h1 className="t-large-title text-label">Pick your critic.</h1>
      <p className="t-body text-label-2 mt-1.5">Same standard. Same score. Different delivery.</p>
      <SegmentedControl className="mt-8" ariaLabel="Critic" options={INTENSITIES.map((i) => ({ id: i.id, label: i.name }))} value={value} onChange={onChange} />
      <Crossfade k={value} className="mt-2.5 text-center t-subhead text-label-2">
        {it.blurb}
      </Crossfade>
      <figure className="mt-7 rounded-[22px] bg-card px-5 pt-4 pb-5">
        <figcaption className="t-footnote font-semibold text-label-2">Sounds like</figcaption>
        <Crossfade k={value} className="mt-2">
          <blockquote className="t-critic text-[1.5rem] leading-[1.18] text-label">“{SAMPLES[value]}”</blockquote>
        </Crossfade>
      </figure>
      <div className="flex-1" />
      <Button size="lg" className="w-full" onClick={onNext}>
        Continue
      </Button>
    </Page>
  );
}

/* ───────────────────────── 3. Predict ───────────────────────── */

function PredictStep({ value, onChange, onNext }: { value: number; onChange: (v: number) => void; onNext: () => void }) {
  return (
    <Page>
      <h1 className="t-large-title text-label">Call your shot.</h1>
      <p className="t-body text-label-2 mt-1.5">Land within two and you earn Called It. Miss by twenty and we&apos;ll all know.</p>
      <div className="flex-1 min-h-0 flex flex-col items-center justify-center">
        <span className="t-score text-[120px] leading-none" style={{ color: value >= 90 ? "var(--tint-text)" : "var(--label)" }} aria-hidden>
          {value}
        </span>
        <Crossfade k={tierFor(value).id} className="mt-4 justify-items-center">
          <TierCapsule score={value} />
        </Crossfade>
      </div>
      <Slider value={value} onChange={onChange} min={30} max={100} label="Predicted score" />
      <Button size="lg" className="w-full mt-8" onClick={onNext}>
        Lock prediction
      </Button>
    </Page>
  );
}

/** A large iOS slider: 1:1 drag from where you grabbed the thumb, a tick on every whole number. */
function Slider({ value, onChange, min, max, label }: { value: number; onChange: (v: number) => void; min: number; max: number; label: string }) {
  const R = 15; // thumb radius
  const track = useRef<HTMLDivElement>(null);
  const frac = useMotionValue((value - min) / (max - min));
  const width = useMotionValue(0);
  const lift = useMotionValue(1);
  const last = useRef(value);
  const drag = useRef<{ id: number; off: number } | null>(null);
  const anim = useRef<AnimationPlaybackControls | null>(null);
  const thumbX = useTransform([frac, width], ([f, w]: number[]) => f * Math.max(0, w - 2 * R));
  const fillX = useTransform([frac, width], ([f, w]: number[]) => R + f * Math.max(0, w - 2 * R) - w);

  useLayoutEffect(() => {
    const el = track.current;
    if (!el) return;
    const ro = new ResizeObserver(() => width.set(el.offsetWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  const geom = (clientX: number) => {
    const el = track.current!;
    const r = el.getBoundingClientRect();
    const k = r.width / el.offsetWidth || 1;
    return { x: (clientX - r.left) / k, w: el.offsetWidth };
  };
  const toFrac = (x: number, w: number) => clamp01((x - R) / Math.max(1, w - 2 * R));
  const set = (v: number) => {
    if (v === last.current) return;
    last.current = v;
    tick(v >= 90 ? 0.6 : 0);
    onChange(v);
  };
  const settle = () => {
    anim.current?.stop();
    anim.current = animate(frac, (last.current - min) / (max - min), springs.snappy);
  };

  return (
    <div data-no-drag>
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={`${value}, ${tierFor(value).name}`}
        className="relative h-11 cursor-pointer outline-none rounded-full"
        style={{ touchAction: "none" }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          anim.current?.stop();
          const { x, w } = geom(e.clientX);
          const center = R + frac.get() * Math.max(0, w - 2 * R);
          const onThumb = Math.abs(x - center) <= R + 8;
          drag.current = { id: e.pointerId, off: onThumb ? x - center : 0 };
          if (!onThumb) {
            const f = toFrac(x, w);
            anim.current = animate(frac, f, springs.snappy);
            set(Math.round(min + f * (max - min)));
          }
          animate(lift, 1.12, springs.snappy);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || d.id !== e.pointerId) return;
          anim.current?.stop();
          const { x, w } = geom(e.clientX);
          const f = toFrac(x - d.off, w);
          frac.set(f);
          set(Math.round(min + f * (max - min)));
        }}
        onPointerUp={() => {
          drag.current = null;
          animate(lift, 1, springs.snappy);
          settle();
        }}
        onPointerCancel={() => {
          drag.current = null;
          animate(lift, 1, springs.snappy);
          settle();
        }}
        onKeyDown={(e) => {
          const step: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 };
          let v = value;
          if (e.key in step) v = value + step[e.key];
          else if (e.key === "Home") v = min;
          else if (e.key === "End") v = max;
          else return;
          e.preventDefault();
          set(Math.max(min, Math.min(max, v)));
          settle();
        }}
      >
        <div ref={track} className="absolute left-0 right-0 top-1/2 -mt-[3px] h-[6px] rounded-full bg-fill-2 overflow-hidden">
          <motion.div className="absolute inset-0 rounded-full bg-tint" style={{ x: fillX }} />
        </div>
        <motion.div
          className="absolute left-0 top-1/2 -mt-[15px] w-[30px] h-[30px] rounded-full bg-white shadow-[0_3px_8px_rgb(0_0_0/0.3),0_0.5px_1.5px_rgb(0_0_0/0.25)]"
          style={{ x: thumbX, scale: lift }}
        />
      </div>
      <div className="flex justify-between t-caption-1 text-label-3 t-num px-1" aria-hidden>
        <span>{min}</span>
        <span>{max}</span>
      </div>
    </div>
  );
}

/* ───────────────────────── 4. Commit (hold) ───────────────────────── */

function CommitStep({ fit, intensity, prediction, onCommit }: { fit: Fit; intensity: Intensity; prediction: number; onCommit: () => void }) {
  const name = INTENSITIES.find((i) => i.id === intensity)!.name;
  const rows: [string, ReactNode][] = [
    ["Date", TODAY],
    ["Critic", name],
    ["You called", <span key="p" className="t-num">{prediction}</span>],
  ];
  return (
    <Page>
      <h1 className="t-large-title text-label">Make it official.</h1>
      <p className="t-body text-label-2 mt-1.5">No take-backs.</p>
      <div className="flex-1 min-h-0 py-5 flex items-center justify-center">
        <div className="relative h-full max-h-[340px] rounded-[22px] overflow-hidden" style={{ aspectRatio: `${fit.w || 2}/${fit.h || 3}`, backgroundColor: fit.palette?.[1] ?? "var(--card)" }}>
          <FitImg fit={fit} className="absolute inset-0 w-full h-full" />
        </div>
      </div>
      <div className="rounded-[18px] bg-card overflow-hidden">
        {rows.map(([k, v], i) => (
          <div key={k} className="pl-4">
            <div className={`flex items-center justify-between pr-4 min-h-[44px] ${i < rows.length - 1 ? "shadow-[inset_0_-0.5px_0_var(--separator)]" : ""}`}>
              <span className="t-body text-label">{k}</span>
              <span className="t-body text-label-2">{v}</span>
            </div>
          </div>
        ))}
      </div>
      <p className="t-footnote text-label-2 px-4 pt-2">One official fit per day. It counts toward every league you&apos;re in and the Chicago board.</p>
      <div className="mt-5">
        <HoldButton onDone={onCommit} label="Hold to commit" />
      </div>
    </Page>
  );
}

/** Hold to confirm an irreversible action. The fill follows the hold and springs back if you let go early. */
function HoldButton({ onDone, label }: { onDone: () => void; label: string }) {
  const reduce = useReducedMotion();
  const p = useMotionValue(0);
  const [phase, setPhase] = useState<"idle" | "holding" | "done">("idle");
  const ctl = useRef<AnimationPlaybackControls | null>(null);
  const done = useRef(false);
  const lastQ = useRef(0);
  const holding = useRef(false);
  const DUR = reduce ? 0.5 : 1.1;
  const fillX = useTransform(p, (v) => `${(v - 1) * 100}%`);
  const clip = useTransform(p, (v) => `inset(0 ${((1 - v) * 100).toFixed(2)}% 0 0)`);

  useMotionValueEvent(p, "change", (v) => {
    if (done.current) return;
    if (v >= 1) {
      done.current = true;
      thud(); // lands on the frame the fill completes
      setPhase("done");
      onDone();
      return;
    }
    const q = Math.floor(v * 6);
    if (holding.current && q > lastQ.current) {
      lastQ.current = q;
      tick(v);
    }
  });

  const begin = () => {
    if (done.current) return;
    ctl.current?.stop();
    holding.current = true;
    lastQ.current = Math.floor(p.get() * 6);
    setPhase("holding");
    ctl.current = animate(p, 1, { duration: DUR * (1 - p.get()), ease: "linear" });
  };
  const end = () => {
    if (done.current || !holding.current) return;
    holding.current = false;
    ctl.current?.stop();
    setPhase("idle");
    ctl.current = animate(p, 0, springs.ui);
  };

  const text = phase === "done" ? "Committed" : phase === "holding" ? "Keep holding…" : label;
  const content = (
    <span className="flex items-center justify-center gap-2 t-headline">
      {phase === "done" && <SCheck size={19} />}
      {text}
    </span>
  );
  return (
    <button
      data-no-drag
      onPointerDown={begin}
      onPointerUp={end}
      onPointerLeave={end}
      onPointerCancel={end}
      onKeyDown={(e) => (e.key === " " || e.key === "Enter") && !e.repeat && begin()}
      onKeyUp={end}
      onContextMenu={(e) => e.preventDefault()}
      className="tap relative w-full h-[56px] rounded-full overflow-hidden bg-[color-mix(in_srgb,var(--tint)_20%,transparent)]"
      style={{ touchAction: "none", WebkitTouchCallout: "none" }}
      aria-label={label}
    >
      <motion.span className="absolute inset-0 rounded-full bg-tint" style={{ x: fillX }} aria-hidden />
      <span className="absolute inset-0 grid place-items-center text-tint-text" aria-hidden>
        {content}
      </span>
      {/* the same label in ink, revealed exactly where the fill has passed */}
      <motion.span className="absolute inset-0 grid place-items-center text-on-tint" style={{ clipPath: clip }} aria-hidden>
        {content}
      </motion.span>
    </button>
  );
}

/* ───────────────────────── 5. The critic looks ───────────────────────── */

function Processing({ fit, onDone }: { fit: Fit; onDone: () => void }) {
  const reduce = useReducedMotion();
  const TOTAL = reduce ? 2600 : 7600;
  const [t, setT] = useState(0);
  const [msg, setMsg] = useState(0);
  const [boxRef, box] = useContain((fit.w || 2) / (fit.h || 3));
  const prog = useMotionValue(0);
  const progX = useTransform(prog, (v) => `${(v - 1) * 100}%`);

  useEffect(() => {
    const t0 = performance.now();
    const bar = animate(prog, 1, { duration: TOTAL / 1000, ease: "linear" });
    const id = setInterval(() => {
      const el = performance.now() - t0;
      setT(el);
      if (el >= TOTAL) {
        clearInterval(id);
        onDone();
      }
    }, 80);
    const m = setInterval(() => setMsg((x) => Math.min(PROCESSING_LINES.length - 1, x + 1)), reduce ? 300 : 780);
    return () => {
      bar.stop();
      clearInterval(id);
      clearInterval(m);
    };
  }, [TOTAL, onDone, reduce, prog]);

  const k = t / TOTAL;
  const cut = !!fit.cutout && k > 0.14;
  const garmentsShown = fit.garments?.length ? Math.floor(Math.max(0, (k - 0.22) / 0.4) * fit.garments.length + (k > 0.22 ? 1 : 0)) : 0;
  const cats = critique(fit, fit.suggestedScore, "honest").cats;

  useEffect(() => {
    if (garmentsShown > 0) tick(0.3);
  }, [garmentsShown]);

  return (
    <div className="absolute inset-0 flex flex-col" style={{ paddingTop: "calc(var(--sat) + 16px)", paddingBottom: "calc(max(var(--sab), 12px) + 12px)" }}>
      <div className="px-5" role="status" aria-live="polite">
        <div className="h-1 rounded-full bg-fill-2 overflow-hidden" aria-hidden>
          <motion.div className="h-full w-full rounded-full bg-tint" style={{ x: progX }} />
        </div>
        <Crossfade k={String(msg)} className="mt-3 t-subhead font-semibold text-label min-h-[1.4em]">
          {PROCESSING_LINES[msg]}
        </Crossfade>
      </div>

      <div ref={boxRef} className="relative flex-1 min-h-0 mx-5 my-4 grid place-items-center">
        {box.w > 0 && (
          <div className="relative rounded-[22px] overflow-hidden" style={{ width: box.w, height: box.h, background: cut ? "#c9d8ec" : (fit.palette?.[1] ?? "var(--card)") }}>
            <motion.div className="absolute inset-0" initial={false} animate={{ opacity: cut ? 0 : 1 }} transition={{ duration: 0.6 }}>
              <FitImg fit={fit} className="w-full h-full" eager />
            </motion.div>
            {fit.cutout && (
              <motion.div className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: cut ? 1 : 0 }} transition={{ duration: 0.6 }}>
                <FitImg fit={fit} cutout className="w-full h-full" eager position="50% 50%" />
              </motion.div>
            )}
            {fit.garments?.slice(0, garmentsShown).map((g, i) => (
              <GarmentPin key={i} g={g} reduce={!!reduce} />
            ))}
          </div>
        )}
      </div>

      <div className="px-5">
        <div className="flex items-center gap-2.5 mb-3 h-5">
          {k > 0.3 && fit.palette?.length > 0 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-2.5">
              <span className="flex -space-x-1">
                {fit.palette.map((c, i) => (
                  <span key={i} className="w-[18px] h-[18px] rounded-full shadow-[0_0_0_2px_#000]" style={{ background: c }} />
                ))}
              </span>
              <span className="t-footnote text-label-2">Palette</span>
            </motion.div>
          )}
        </div>
        <div className="grid grid-cols-5 gap-2.5">
          {CATEGORIES.map((c, i) => {
            const start = 0.5 + i * 0.07;
            const f = clamp01((k - start) / 0.18) * (cats[c.id] / 100);
            return (
              <div key={c.id} className="min-w-0">
                <div className="h-1 rounded-full bg-fill-2 overflow-hidden">
                  <motion.div className="h-full w-full rounded-full bg-label" initial={false} animate={{ x: `${(f - 1) * 100}%` }} transition={reduce ? { duration: 0 } : springs.ui} />
                </div>
                <div className="t-caption-2 mt-1.5 text-label-2 truncate">{c.name.split(" ")[0]}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function GarmentPin({ g, reduce }: { g: Fit["garments"][number]; reduce: boolean }) {
  const [x, y, w, h] = g.box;
  const cx = clamp01(x + w / 2);
  const cy = Math.max(0.05, Math.min(0.95, y + h / 2));
  const left = cx > 0.5;
  return (
    <motion.div
      className="absolute inset-0 pointer-events-none"
      initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={reduce ? fade : springs.snappy}
    >
      <span className="absolute w-3 h-3 -ml-1.5 -mt-1.5 rounded-full bg-white shadow-[0_1px_4px_rgb(0_0_0/0.4)]" style={{ left: `${cx * 100}%`, top: `${cy * 100}%` }} />
      <span
        className="absolute -translate-y-1/2 material-thick material-edge rounded-full h-[26px] px-2.5 flex items-center t-caption-1 font-semibold text-label whitespace-nowrap"
        style={{ top: `${cy * 100}%`, ...(left ? { right: `calc(${(1 - cx) * 100}% + 12px)` } : { left: `calc(${cx * 100}% + 12px)` }) }}
      >
        {g.label.charAt(0).toUpperCase() + g.label.slice(1)}
      </span>
    </motion.div>
  );
}

/* ───────────────────────── 6. Reveal ───────────────────────── */

function ScoreRing({ value, size, stroke, children }: { value: MotionValue<number>; size: number; stroke: number; children: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = useTransform(value, (v) => c * (1 - Math.max(0, Math.min(100, v)) / 100));
  const visible = useTransform(value, (v) => (v > 0.5 ? 1 : 0));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90 block" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--fill-2)" strokeWidth={stroke} fill="none" />
        <motion.circle cx={size / 2} cy={size / 2} r={r} stroke="var(--tint)" strokeWidth={stroke} strokeLinecap="round" fill="none" strokeDasharray={c} style={{ strokeDashoffset: offset, opacity: visible }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  );
}

function Reveal({ onClose }: { onClose: () => void }) {
  const sub = useSnob((s) => s.submission)!;
  const reduce = !!useReducedMotion();
  const fit = sub.userFit ?? getFit(sub.fitId);
  const c = critique(fit, sub.score, sub.intensity, fit.id);
  const [st] = useState(() => myStats(null));
  const scrollRef = useRef<HTMLDivElement>(null);
  const { scrollY } = useScroll({ container: scrollRef });
  const barOpacity = useTransform(scrollY, [0, 24], [0, 1]);

  // the count: rendered straight from a motion value, so the thud lands on the frame the number does
  const count = useMotionValue(reduce ? sub.score : 0);
  const shown = useTransform(count, (v) => Math.round(v));
  const [landed, setLanded] = useState(reduce);
  const landedRef = useRef(reduce);
  const target = useRef(sub.score);

  const land = useCallback((score: number) => {
    if (score >= 90) chime();
    else thud();
  }, []);

  useEffect(() => {
    if (reduce) {
      land(sub.score); // no roll, but keep the feedback
      return;
    }
    const ctl = animate(count, sub.score, { duration: 2.4, delay: 0.35, ease: [0.12, 0.8, 0.2, 1] });
    return () => ctl.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // a jury verdict can change the official score while this is open
  useEffect(() => {
    if (landedRef.current && sub.score !== target.current) {
      target.current = sub.score;
      count.set(sub.score);
    }
  }, [sub.score, count]);

  useMotionValueEvent(shown, "change", (v) => {
    if (landedRef.current) return;
    const goal = target.current;
    if (v >= goal) {
      landedRef.current = true;
      land(goal);
      setLanded(true);
      return;
    }
    const p = v / goal;
    if (p > 0.6 || v % 3 === 0) tick(p);
  });

  const diff = Math.round((sub.score - st.avg30) * 10) / 10;
  const signed = `${diff >= 0 ? "+" : "\u2212"}${Math.abs(diff).toFixed(1)}`;
  const off = Math.abs(sub.prediction - sub.score);
  const better = st.history.filter((h) => h.date >= "2026-12-01" && h.score > sub.score).length;
  const versus: [string, string][] = [
    [signed, "vs 30-day avg"],
    [sub.score >= st.pb ? "New PB" : `${st.pb - sub.score}`, sub.score >= st.pb ? "Personal best" : "Below your PB"],
    [`${better + 1}${["st", "nd", "rd"][better] ?? "th"}`, "Best in December"],
  ];
  const intensityName = INTENSITIES.find((i) => i.id === sub.intensity)?.name ?? sub.intensity;
  const after = (i: number): Transition => (reduce ? { duration: 0.2, delay: 0.05 * i } : { ...springs.ui, delay: 0.12 * i });
  const rise = reduce ? { opacity: 0 } : { opacity: 0, y: 12 };

  return (
    <div className="absolute inset-0 bg-bg">
      <div ref={scrollRef} data-no-drag className="absolute inset-0 overflow-y-auto overscroll-contain no-scrollbar" style={{ touchAction: "pan-y" }}>
        {/* hero */}
        <section className="flex flex-col items-center text-center px-6" style={{ paddingTop: "calc(var(--sat) + 72px)", minHeight: "calc(100% - max(var(--sab), 12px) - 130px)" }}>
          <ScoreRing value={count} size={236} stroke={9}>
            <div className="flex flex-col items-center">
              <motion.span className="t-score text-[96px] leading-none text-label">{shown}</motion.span>
              <span className="t-footnote font-semibold text-label-2 mt-1">of 100</span>
            </div>
          </ScoreRing>
          <div className="sr-only" aria-live="polite">
            {landed ? `Score ${sub.score}, ${c.tier.name}. ${c.headline}` : ""}
          </div>
          <div className="w-full">
            {landed && (
              <>
                <motion.p className="t-critic text-[1.75rem] leading-[1.14] text-label mt-7 mx-auto max-w-[19ch]" initial={rise} animate={{ opacity: 1, y: 0 }} transition={after(0)}>
                  {c.headline}
                </motion.p>
                <motion.div className="mt-4 flex flex-col items-center gap-2" initial={rise} animate={{ opacity: 1, y: 0 }} transition={after(1)}>
                  <TierCapsule score={sub.score} />
                  {sub.score >= 95 && <span className="t-footnote text-label-2">Fewer than 1 in 300 fits score 95+</span>}
                </motion.div>
                <motion.div className="mt-6 grid grid-cols-2 rounded-[18px] bg-card text-left" initial={rise} animate={{ opacity: 1, y: 0 }} transition={after(2)}>
                  <div className="px-4 py-3.5">
                    {off <= 2 ? (
                      <div className="flex items-center gap-1.5 h-[34px] t-title-3 text-positive">
                        <SCheck size={20} /> Called it
                      </div>
                    ) : (
                      <div className="t-score text-[30px] h-[34px] flex items-center text-label">{off} off</div>
                    )}
                    <div className="t-footnote text-label-2 mt-0.5">You called {sub.prediction}</div>
                  </div>
                  <div className="px-4 py-3.5 shadow-[inset_0.5px_0_0_var(--separator)]">
                    <div className={`t-score text-[30px] h-[34px] flex items-center ${diff >= 0 ? "text-positive" : "text-tint-text"}`}>
                      {signed}
                    </div>
                    <div className="t-footnote text-label-2 mt-0.5">vs your 30-day</div>
                  </div>
                </motion.div>
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={after(3)}>
                  <Button
                    variant="plain"
                    size="md"
                    className="mt-3"
                    onClick={() => {
                      swoosh();
                      document.getElementById("breakdown")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
                    }}
                  >
                    See the breakdown <SChevronDown size={17} />
                  </Button>
                </motion.div>
              </>
            )}
          </div>
        </section>

        {/* breakdown */}
        <section id="breakdown" className="pt-8 scroll-mt-[calc(var(--sat)+56px)]" style={{ paddingBottom: "calc(max(var(--sab), 12px) + 150px)" }}>
          <div className="px-5 mb-3">
            <h2 className="t-title-2 text-label">The notes</h2>
            <div className="t-footnote text-label-2 mt-0.5">
              {intensityName} critic · {TODAY}
            </div>
          </div>
          <div className="px-4">
            <MarkedPhoto fit={fit} maxHeight={460} />
          </div>
          <div className="px-4 mt-8">
            <h3 className="t-title-3 text-label px-1 pb-2">Box score</h3>
            <BoxScore cats={c.cats} />
          </div>
          <div className="px-4 mt-8">
            <h3 className="t-title-3 text-label px-1 pb-2">Notes</h3>
            <CriticNotes c={c} intensity={sub.intensity} fit={fit} />
          </div>
          <div className="px-4 mt-8">
            <h3 className="t-title-3 text-label px-1 pb-2">Versus you</h3>
            <div className="grid grid-cols-3 rounded-[18px] bg-card">
              {versus.map(([v, k], i) => (
                <div key={k} className={`px-3.5 py-3 ${i ? "shadow-[inset_0.5px_0_0_var(--separator)]" : ""}`}>
                  <div className="t-score text-[24px] text-label">{v}</div>
                  <div className="t-caption-1 text-label-2 mt-1">{k}</div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* nav bar: transparent at the top, materialises as content scrolls under it */}
      <div className="absolute left-0 right-0 top-0 z-10" style={{ paddingTop: "calc(var(--sat) + 8px)" }}>
        <motion.div className="absolute inset-0 material-thick" style={{ opacity: barOpacity, background: FROST }} aria-hidden />
        <div className="relative h-11 px-4 pb-2 box-content grid grid-cols-[1fr_auto_1fr] items-center">
          <div className="justify-self-start">
            <GlassButton icon={SXmark} label="Close" size={44} onClick={onClose} />
          </div>
          <div className="t-footnote font-semibold text-label-2">{TODAY} · Official</div>
          <div />
        </div>
      </div>

      {/* actions: one filled primary, secondaries in gray and tinted */}
      <div className="absolute left-0 right-0 bottom-0 z-10 material-thick px-4 pt-3" style={{ paddingBottom: "calc(max(var(--sab), 12px) + 6px)", background: FROST }}>
        <div className="flex gap-2.5 mb-2.5">
          {!sub.appeal && (
            <Button variant="gray" size="md" icon={IGavel} className="flex-1" onClick={() => useUI.getState().open("appeal")}>
              Appeal
            </Button>
          )}
          <Button variant="tinted" size="md" icon={SShare} className="flex-1" onClick={() => useUI.getState().open("share")}>
            Share
          </Button>
        </div>
        <Button variant="filled" size="lg" className="w-full" onClick={onClose}>
          Done
        </Button>
      </div>
    </div>
  );
}
