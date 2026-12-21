"use client";
/**
 * Judge: the anonymous ballot, one stack of strangers' fits judged by hand.
 *
 * Each card behaves like a physical card. It follows the finger from wherever it
 * was grabbed and pivots around that point. On release the momentum is projected
 * forward to choose the vote, and the same velocity goes to the spring that
 * carries the card off, so dragging and flying join without a seam. Nothing
 * locks: a card snapping home can be caught mid-flight, the next card is
 * grabbable while the last one is still leaving, and undo brings a card back
 * along the path it left by.
 */
import { animate, motion, motionValue, AnimatePresence, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue, type Transition } from "framer-motion";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { useSnob, type Vote } from "../store";
import { DECK, person, type DeckItem } from "../data/world";
import { cityBoard, taste } from "../data/derive";
import { Avatar, FitImg } from "../components/Bits";
import { Down, Up } from "../components/Icons";
import { Screen } from "../apple/Screen";
import { Button, Group, Row } from "../apple/Controls";
import { SCheck, SFlame, SStar, SUndo, SXmark } from "../apple/Symbols";
import { fade, project, rubberband, springs, VelocityTracker } from "../apple/motion";
import { chime, haptic, swoosh, tap, thud } from "../lib/feedback";
import { hms, secondsToMidnight } from "../lib/time";
import { useNow } from "./Today";

/* ───────── Gesture constants ───────── */

/** Momentum projection. A little snappier than a scroll view (0.998): the commit line is only half a card away. */
const DECEL = 0.995;
/** Movement before a press becomes a drag. */
const HYSTERESIS = 10;
/** Tilt at one card-width of travel, signed by whether the card was grabbed above or below its centre. */
const TILT = 14;
const TILT_SPAN = 360;
/** Cards behind: each step back shrinks and drops; the next card rises as the top one is pulled. */
const DEPTH_SCALE = 0.05;
const DEPTH_DROP = 11;
const PEEK = 24;
const RISE = 0.85;
/** The throw: critically damped, so the release velocity carries straight through without a wobble. */
const FLY: Transition = { type: "spring", visualDuration: 0.42, bounce: 0 };
/** Buttons and keys throw the card with a synthetic flick along the same path. */
const SYNTHETIC: Record<Vote, { vx: number; vy: number }> = {
  yes: { vx: 1900, vy: -240 },
  no: { vx: -1900, vy: -240 },
  ovation: { vx: 0, vy: -2300 },
};
/** Buttons swell toward the verdict the drag is heading for. */
const FOLLOW = { visualDuration: 0.16, bounce: 0 };

type Pose = {
  x: MotionValue<number>;
  y: MotionValue<number>;
  /** pivot: +1 grabbed above the centre, -1 below */
  g: MotionValue<number>;
  /** opacity, for reduced-motion cross-fades */
  o: MotionValue<number>;
  /** place in the stack (0 = top), springs between whole numbers */
  depth: MotionValue<number>;
  /** 1 when the card rises with the top card's pull (every card but the top) */
  w: MotionValue<number>;
};
/** Stage geometry in the app's own pixels; k = on-screen scale of the app (the desktop device frame shrinks it). */
type Geo = { w: number; h: number; left: number; top: number; appW: number; k: number };
type Drag = { id: string; pid: number; sx: number; sy: number; x0: number; y0: number; live: boolean; caught: boolean; lastT: number };
type Flash = { id: number; text: string; tone: Vote | "bold" };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Photos already decoded this session: a card that remounts (after a reset) shows them at once instead of fading in again. */
const shownPhotos = new Set<string>();
const makePose = (depth: number): Pose => ({
  x: motionValue(0),
  y: motionValue(0),
  g: motionValue(1),
  o: motionValue(1),
  depth: motionValue(depth),
  w: motionValue(depth === 0 ? 0 : 1),
});
const thresholds = (g: { w: number; h: number }) => ({ xT: g.w * 0.5, yT: Math.min(g.h * 0.3, 190) });
const ovationTaken = () => Object.values(useSnob.getState().votes).includes("ovation");

/** Down is never a vote, and up stops being one once the ovation is spent: both resist. */
const resists = (y: number, ovationUsed: boolean) => y > 0 || (y < 0 && ovationUsed);
const toScreenY = (raw: number, ovationUsed: boolean, h: number) => (resists(raw, ovationUsed) ? rubberband(raw, h) : raw);
/** Inverse of rubberband(), so a card caught mid-resistance stays exactly under the finger. */
const toRawY = (shown: number, ovationUsed: boolean, h: number) => {
  if (!resists(shown, ovationUsed)) return shown;
  const c = 0.55;
  const r = Math.min(Math.abs(shown), h * 0.98);
  return (Math.sign(shown) * r * h) / (c * (h - r));
};

/** Which verdict the card is over right now (for the haptic tick); a zone is left only once clearly back inside. */
function zoneOf(x: number, y: number, prev: Vote | null, g: Geo, ovationUsed: boolean): Vote | null {
  const { xT, yT } = thresholds(g);
  const k = (z: Vote) => (z === prev ? 0.9 : 1);
  const nx = Math.abs(x) / xT;
  const ny = -y / yT;
  if (!ovationUsed && ny >= k("ovation") && ny > nx) return "ovation";
  if (x >= xT * k("yes")) return "yes";
  if (x <= -xT * k("no")) return "no";
  return null;
}

/** Where the release is heading: momentum projected forward, then the outcome that point lands in. */
function decide(x: number, y: number, vx: number, vy: number, g: Geo, ovationUsed: boolean): Vote | null {
  const { xT, yT } = thresholds(g);
  const px = x + project(vx, DECEL);
  const py = y + project(vy, DECEL);
  const nx = Math.abs(px) / xT;
  const ny = -py / yT;
  if (!ovationUsed && ny >= 1 && ny > nx) return "ovation";
  if (nx >= 1) return px > 0 ? "yes" : "no";
  return null;
}

/** An off-screen point along the throw, and the distance past which the card is out of sight. */
function exitFor(v: Vote, x: number, y: number, vx: number, vy: number, g: Geo) {
  if (v === "ovation") {
    const gone = g.top + g.h + 24;
    const ty = -(gone + 90);
    let dx = project(vx, DECEL);
    let dy = project(vy, DECEL);
    if (dy > -30) {
      dx = x;
      dy = Math.min(y, -1);
    }
    return { x: clamp(x + (dx / dy) * (ty - y), -g.w, g.w), y: ty, gone };
  }
  const s = v === "yes" ? 1 : -1;
  const spill = (g.w / 2) * 0.94 + (g.h / 2) * 0.36 + 24; // half-width of a tilted card, plus margin
  const gone = s > 0 ? g.appW - g.left - g.w / 2 + spill : g.left + g.w / 2 + spill;
  const tx = s * (gone + 90);
  let dx = project(vx, DECEL);
  let dy = project(vy, DECEL);
  if (Math.sign(dx) !== s || Math.abs(dx) < 30) {
    dx = x;
    dy = y;
  }
  if (Math.sign(dx) !== s || Math.abs(dx) < 1) {
    dx = s;
    dy = 0;
  }
  return { x: tx, y: clamp(y + (dy / dx) * (tx - x), -g.h * 0.8, g.h * 0.6), gone };
}

/* ───────── Screen ───────── */

export default function Judge({ active }: { active: boolean }) {
  const votes = useSnob((s) => s.votes);
  const voteAct = useSnob((s) => s.vote);
  const undoAct = useSnob((s) => s.undo);
  const reduce = !!useReducedMotion();

  const remaining = useMemo(() => DECK.filter((d) => !votes[d.id]), [votes]);
  const ovationUsed = Object.values(votes).includes("ovation");
  const judged = DECK.length - remaining.length;

  // One pose per ballot, owned here so a card's motion outlives its place in the list.
  const [poses] = useState<Record<string, Pose>>(() =>
    Object.fromEntries(
      DECK.map((d) => {
        const i = remaining.indexOf(d);
        return [d.id, makePose(i < 0 ? 3 : Math.min(i, 3))];
      }),
    ),
  );
  const [tracker] = useState(() => ({ x: new VelocityTracker(), y: new VelocityTracker() }));
  const pull = useMotionValue(0);
  const yesP = useMotionValue(0);
  const noP = useMotionValue(0);
  const upP = useMotionValue(0);
  const [leaving, setLeaving] = useState<string[]>([]);
  const [flash, setFlash] = useState<Flash | null>(null);
  const [box, setBox] = useState({ w: 360, h: 520 });
  const [arrived, setArrived] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const geoRef = useRef<Geo>({ w: 360, h: 520, left: 20, top: 140, appW: 402, k: 1 });
  const topRef = useRef<string | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const zoneRef = useRef<Vote | null>(null);
  const leavingRef = useRef<string[]>([]);
  const flights = useRef<Record<string, number>>({});
  const exits = useRef<Record<string, { x: number; y: number }>>({});
  const returning = useRef<string | null>(null);
  const prevVisible = useRef<string[] | null>(null);
  const flashTimer = useRef(0);

  const visible = remaining.slice(0, 4).map((d) => d.id);
  const visibleKey = visible.join(" ");
  const showClosed = remaining.length === 0 && leaving.length === 0;

  const measure = useCallback((): Geo => {
    const el = stageRef.current;
    if (!el) return geoRef.current;
    const app = el.closest("#snob-app") as HTMLElement | null;
    const a = app?.getBoundingClientRect() ?? { left: 0, top: 0, width: window.innerWidth };
    const k = app && app.offsetWidth ? a.width / app.offsetWidth || 1 : 1;
    const r = el.getBoundingClientRect();
    const g: Geo = { w: el.clientWidth, h: Math.max(200, el.clientHeight - PEEK), left: (r.left - a.left) / k, top: (r.top - a.top) / k, appW: a.width / k, k };
    geoRef.current = g;
    return g;
  }, []);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const g = measure();
      setBox((b) => (b.w === g.w && b.h === g.h ? b : { w: g.w, h: g.h }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure, showClosed]);

  /** The stack and the buttons follow the top card: the next card rises, the matching button swells. */
  const syncPull = useCallback(
    (p?: Pose) => {
      const { xT, yT } = thresholds(geoRef.current);
      const x = p ? p.x.get() : 0;
      const y = p ? p.y.get() : 0;
      pull.set(RISE * clamp(Math.max(Math.abs(x) / xT, -y / yT), 0, 1));
      yesP.set(clamp(x / xT, 0, 1));
      noP.set(clamp(-x / xT, 0, 1));
      upP.set(clamp(-y / yT, 0, 1));
    },
    [pull, yesP, noP, upP],
  );

  useEffect(() => {
    const offs = DECK.flatMap((d) => {
      const p = poses[d.id];
      const follow = () => {
        if (topRef.current === d.id) syncPull(p);
      };
      return [p.x.on("change", follow), p.y.on("change", follow)];
    });
    return () => offs.forEach((off) => off());
  }, [poses, syncPull]);

  // When the top card changes (vote, undo, reset), every card springs to its new
  // place from exactly where it is on screen, pull included, so nothing jumps.
  useLayoutEffect(() => {
    const ids = visibleKey ? visibleKey.split(" ") : [];
    const prev = prevVisible.current;
    prevVisible.current = ids;
    const top = ids[0] ?? null;
    topRef.current = top;
    const oldPull = pull.get();
    syncPull(top ? poses[top] : undefined);
    const newPull = pull.get();
    ids.forEach((id, i) => {
      const p = poses[id];
      const isTop = i === 0;
      if (prev === null) {
        p.depth.jump(i);
        p.w.set(isTop ? 0 : 1);
        return;
      }
      let e: number;
      if (id === returning.current) {
        e = 0; // undo set its pose up before this render
      } else if (!prev.includes(id)) {
        // arriving from the back of the deck (or a fresh ballot): it rises into place.
        // Its pose is normally at rest already (see finish), so these are no-ops.
        p.x.jump(0);
        p.y.jump(0);
        p.o.jump(1);
        p.g.jump(1);
        e = 3;
      } else {
        e = Math.max(0, p.depth.get() - oldPull * p.w.get());
      }
      p.w.set(isTop ? 0 : 1);
      p.depth.jump(isTop ? e : e + newPull);
      if (reduce) p.depth.jump(i);
      else if (p.depth.get() !== i) animate(p.depth, i, springs.ui);
    });
    returning.current = null;
  }, [visibleKey, poses, pull, reduce, syncPull]);

  const settle = useCallback(
    (p: Pose, vx: number, vy: number) => {
      if (reduce) {
        animate(p.x, 0, fade);
        animate(p.y, 0, fade);
        return;
      }
      animate(p.x, 0, { ...springs.flick, velocity: vx });
      animate(p.y, 0, { ...springs.flick, velocity: vy });
    },
    [reduce],
  );

  const showFlash = useCallback((item: DeckItem, v: Vote) => {
    const agree = v === "no" ? 100 - item.approval : item.approval;
    const bold = agree < 40;
    window.clearTimeout(flashTimer.current);
    setFlash({
      id: Date.now(),
      tone: v === "ovation" ? "ovation" : bold ? "bold" : v,
      text: v === "ovation" ? `Standing ovation · ${item.approval}% liked it` : bold ? `Bold. Only ${agree}% agreed` : `You + ${agree}% of Chicago`,
    });
    flashTimer.current = window.setTimeout(() => setFlash(null), 1500);
  }, []);

  /** Cast the vote and throw the card, on the same frame as its sound. */
  const commit = useCallback(
    (id: string, v: Vote, vx: number, vy: number) => {
      const item = DECK.find((d) => d.id === id);
      if (!item) return;
      const p = poses[id];
      if (topRef.current === id) topRef.current = null; // the stack stops following this card
      if (dragRef.current?.id === id) dragRef.current = null;
      zoneRef.current = null;
      const token = (flights.current[id] ?? 0) + 1;
      flights.current[id] = token;
      leavingRef.current = [...leavingRef.current.filter((x) => x !== id), id];
      setLeaving(leavingRef.current);
      voteAct(id, v);
      if (v === "ovation") chime();
      else swoosh(v === "yes" ? 1 : -1);
      showFlash(item, v);

      let finished = false;
      const finish = () => {
        if (finished || flights.current[id] !== token) return;
        finished = true;
        // out of sight: back to the rear of the deck, at rest, ready to rise in again after a reset.
        // Its pose is correct before any later render mounts it (the exit point is kept in exits).
        p.depth.jump(3);
        p.w.set(1);
        p.x.jump(0);
        p.y.jump(0);
        p.o.jump(1);
        p.g.jump(1);
        leavingRef.current = leavingRef.current.filter((x) => x !== id);
        setLeaving(leavingRef.current);
        if (!leavingRef.current.length && DECK.every((d) => useSnob.getState().votes[d.id])) {
          setArrived(true);
          thud(); // the verdict lands with the summary
        }
      };
      window.setTimeout(finish, 1000);

      if (reduce) {
        animate(p.o, 0, { ...fade, onComplete: finish });
        return;
      }
      const t = exitFor(v, p.x.get(), p.y.get(), vx, vy, measure());
      exits.current[id] = { x: t.x, y: t.y };
      animate(p.x, t.x, {
        ...FLY,
        velocity: vx,
        onUpdate: (val) => {
          if (v !== "ovation" && Math.abs(val) >= t.gone) finish();
        },
        onComplete: finish,
      });
      animate(p.y, t.y, {
        ...FLY,
        velocity: vy,
        onUpdate: (val) => {
          if (v === "ovation" && val <= -t.gone) finish();
        },
      });
    },
    [poses, voteAct, reduce, measure, showFlash],
  );

  /** Buttons and keys: the same throw, with a synthetic flick. */
  const voteTop = useCallback(
    (v: Vote) => {
      const id = topRef.current;
      if (!id) return;
      const p = poses[id];
      if (v === "ovation" && ovationTaken()) {
        // already spent today: the card lifts a little and settles back
        if (!reduce) animate(p.y, -18, { ...springs.snappy, onComplete: () => void animate(p.y, 0, springs.flick) });
        return;
      }
      if (Math.abs(p.x.get()) < 1) p.g.jump(1);
      commit(id, v, SYNTHETIC[v].vx, SYNTHETIC[v].vy);
    },
    [poses, reduce, commit],
  );

  /** Undo: the last card comes back from the side it left, along the same path. */
  const undo = useCallback(() => {
    const st = useSnob.getState();
    const id = st.voteOrder[st.voteOrder.length - 1];
    if (!id) return;
    const v = st.votes[id];
    const p = poses[id];
    const d = dragRef.current;
    if (d) {
      dragRef.current = null;
      settle(poses[d.id], 0, 0);
    }
    flights.current[id] = (flights.current[id] ?? 0) + 1; // its flight no longer completes
    leavingRef.current = leavingRef.current.filter((x) => x !== id);
    setLeaving(leavingRef.current);
    // set the pose up before the card mounts again: on top, at the edge it left by
    p.depth.jump(0);
    p.w.set(0);
    if (reduce) {
      p.x.jump(0);
      p.y.jump(0);
      p.o.jump(0);
    } else {
      p.o.jump(1);
      if (!p.x.isAnimating() && !p.y.isAnimating()) {
        const off = exits.current[id] ?? exitFor(v, 0, 0, SYNTHETIC[v].vx, SYNTHETIC[v].vy, measure());
        p.x.jump(off.x);
        p.y.jump(off.y);
      }
    }
    returning.current = id;
    undoAct();
    tap();
    window.clearTimeout(flashTimer.current);
    setFlash(null);
    if (reduce) {
      animate(p.o, 1, fade);
      return;
    }
    // mid-flight it simply reverses, carrying its current velocity into the return
    animate(p.x, 0, springs.move);
    animate(p.y, 0, springs.move);
  }, [poses, undoAct, reduce, settle, measure]);

  /* ── Direct manipulation ── */

  const onDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>, id: string) => {
      if (e.button !== 0 || dragRef.current || topRef.current !== id) return;
      const p = poses[id];
      const moving = p.x.isAnimating() || p.y.isAnimating();
      p.x.stop(); // caught where it is, never where it was going
      p.y.stop();
      e.currentTarget.setPointerCapture(e.pointerId);
      const g = measure();
      const r = e.currentTarget.getBoundingClientRect();
      if (!moving || Math.abs(p.x.get()) < 20) p.g.jump(e.clientY < r.top + r.height / 2 ? 1 : -1);
      const ov = ovationTaken();
      dragRef.current = { id, pid: e.pointerId, sx: e.clientX, sy: e.clientY, x0: p.x.get(), y0: toRawY(p.y.get(), ov, g.h), live: moving, caught: moving, lastT: e.timeStamp };
      tracker.x.reset();
      tracker.y.reset();
      tracker.x.add(p.x.get(), e.timeStamp);
      tracker.y.add(p.y.get(), e.timeStamp);
      zoneRef.current = zoneOf(p.x.get(), p.y.get(), null, g, ov);
    },
    [poses, measure, tracker],
  );

  const onMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      const d = dragRef.current;
      if (!d || e.pointerId !== d.pid) return;
      const g = geoRef.current;
      const dx = (e.clientX - d.sx) / g.k;
      const dy = (e.clientY - d.sy) / g.k;
      if (!d.live) {
        if (dx * dx + dy * dy < HYSTERESIS * HYSTERESIS) return;
        d.live = true;
      }
      const ov = ovationTaken();
      const x = d.x0 + dx;
      const y = toScreenY(d.y0 + dy, ov, g.h);
      const p = poses[d.id];
      p.x.set(x);
      p.y.set(y);
      tracker.x.add(x, e.timeStamp);
      tracker.y.add(y, e.timeStamp);
      d.lastT = e.timeStamp;
      const z = zoneOf(x, y, zoneRef.current, g, ov);
      if (z !== zoneRef.current) {
        if (z) haptic(6);
        zoneRef.current = z;
      }
    },
    [poses, tracker],
  );

  const release = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>, cancelled: boolean) => {
      const d = dragRef.current;
      if (!d || e.pointerId !== d.pid) return;
      dragRef.current = null;
      zoneRef.current = null;
      const p = poses[d.id];
      if (!d.live) {
        // a tap does nothing; a card caught mid-flight and let go goes home
        if (d.caught) settle(p, 0, 0);
        return;
      }
      // a finger that has not moved for 40ms had stopped before it lifted (the usual velocity-tracker rule)
      const still = cancelled || e.timeStamp - d.lastT > 40;
      const vx = still ? 0 : tracker.x.velocity;
      const vy = still ? 0 : tracker.y.velocity;
      const v = decide(p.x.get(), p.y.get(), vx, vy, geoRef.current, ovationTaken());
      if (v) commit(d.id, v, vx, vy);
      else settle(p, vx, vy);
    },
    [poses, tracker, settle, commit],
  );

  useEffect(() => {
    if (!active) return;
    const k = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (DECK.every((d) => useSnob.getState().votes[d.id])) return;
      if (e.key === "ArrowRight") voteTop("yes");
      else if (e.key === "ArrowLeft") voteTop("no");
      else if (e.key === "ArrowUp") voteTop("ovation");
      else if (e.key === "Backspace" || e.key.toLowerCase() === "z") undo();
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [active, voteTop, undo]);

  const passScale = useSpring(useTransform(noP, [0, 1], [1, 1.14]), FOLLOW);
  const yesScale = useSpring(useTransform(yesP, [0, 1], [1, 1.14]), FOLLOW);
  const upScale = useSpring(useTransform(upP, [0, 1], [1, 1.18]), FOLLOW);

  if (showClosed) {
    // an opaque midnight floor under the fade, so the arrival never flashes the light canvas behind
    return (
      <div className="absolute inset-0 bg-bg text-label">
        <motion.div
          className="absolute inset-0"
          initial={arrived ? (reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97 }) : false}
          animate={{ opacity: 1, scale: 1 }}
          transition={reduce ? fade : springs.surface}
        >
          <Closed reduce={reduce} />
        </motion.div>
      </div>
    );
  }

  const { xT, yT } = thresholds(box);
  const flying = leaving.filter((id) => !visible.includes(id));
  const order = [...[...visible].reverse(), ...flying];
  const current = Math.min(judged + 1, DECK.length);

  return (
    <div
      className="absolute inset-0 bg-bg text-label flex flex-col overflow-hidden"
      style={{ paddingTop: "var(--sat)", paddingBottom: "calc(max(var(--sab), 12px) + 80px)" }}
    >
      <header className="shrink-0 px-5 pt-3">
        <div className="flex items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="t-footnote font-semibold text-label-2">Anonymous ballot · Chicago</p>
            <h1 className="t-large-title text-label">Judge</h1>
          </div>
          <p className="pb-[5px] whitespace-nowrap" aria-label={`Ballot ${current} of ${DECK.length}`}>
            <span className="t-score text-[28px] text-label">{current}</span>
            <span className="t-subhead font-semibold text-label-2"> of {DECK.length}</span>
          </p>
        </div>
        <Progress votes={votes} judged={judged} reduce={reduce} />
      </header>

      <div ref={stageRef} className="relative flex-1 min-h-0 mx-4 mt-4">
        <div className="absolute inset-x-0 top-0" style={{ bottom: PEEK }}>
          {order.map((id) => {
            const item = DECK.find((d) => d.id === id)!;
            const i = visible.indexOf(id);
            const isFlying = i < 0;
            return (
              <BallotCard
                key={id}
                item={item}
                pose={poses[id]}
                pull={pull}
                interactive={i === 0}
                z={isFlying ? 20 + flying.indexOf(id) : 10 - i}
                reduce={reduce}
                ovationOpen={isFlying ? votes[id] === "ovation" : !ovationUsed}
                xT={xT}
                yT={yT}
                onDown={onDown}
                onMove={onMove}
                onRelease={release}
              />
            );
          })}
        </div>
        <FlashHud flash={flash} reduce={reduce} />
      </div>

      <div className="shrink-0 mt-3 flex items-center justify-center gap-5">
        <RoundButton label="Pass" size={66} look="glass" scale={passScale} onPress={() => voteTop("no")}>
          <SXmark size={28} />
        </RoundButton>
        <RoundButton label="Undo" size={48} look="glass" onPress={undo} disabled={judged === 0}>
          <SUndo size={21} />
        </RoundButton>
        <RoundButton label={ovationUsed ? "Ovation used" : "Standing ovation (1 per day)"} size={48} look="glass-tint" scale={upScale} onPress={() => voteTop("ovation")} disabled={ovationUsed}>
          <SStar size={22} />
        </RoundButton>
        <RoundButton label="Approve" size={66} look="filled" scale={yesScale} onPress={() => voteTop("yes")}>
          <SCheck size={30} />
        </RoundButton>
      </div>
      <p className="shrink-0 t-caption-1 text-label-3 text-center mt-2.5 px-6">
        {ovationUsed ? "Swipe right to approve, left to pass. Ovation used today" : "Swipe right to approve, left to pass, up for your one ovation"}
      </p>
    </div>
  );
}

/* ───────── The card ───────── */

function BallotCard({
  item,
  pose,
  pull,
  interactive,
  z,
  reduce,
  ovationOpen,
  xT,
  yT,
  onDown,
  onMove,
  onRelease,
}: {
  item: DeckItem;
  pose: Pose;
  pull: MotionValue<number>;
  interactive: boolean;
  z: number;
  reduce: boolean;
  ovationOpen: boolean;
  xT: number;
  yT: number;
  onDown: (e: ReactPointerEvent<HTMLDivElement>, id: string) => void;
  onMove: (e: ReactPointerEvent<HTMLDivElement>) => void;
  onRelease: (e: ReactPointerEvent<HTMLDivElement>, cancelled: boolean) => void;
}) {
  const number = DECK.indexOf(item) + 1;
  const photoRef = useRef<HTMLDivElement>(null);
  const [instant] = useState(() => shownPhotos.has(item.fitId));
  useEffect(() => {
    const img = photoRef.current?.querySelector("img");
    if (!img) return;
    const mark = () => shownPhotos.add(item.fitId);
    if (img.complete && img.naturalWidth) mark();
    else img.addEventListener("load", mark, { once: true });
    return () => img.removeEventListener("load", mark);
  }, [item.fitId]);
  // depth: its place in the stack, less however far the top card has been pulled
  const depth = useTransform(() => Math.max(0, pose.depth.get() - pull.get() * pose.w.get()));
  const scale = useTransform(depth, (e) => (reduce ? 1 : 1 - e * DEPTH_SCALE));
  const drop = useTransform(depth, (e) => (reduce ? 0 : e * DEPTH_DROP));
  const shade = useTransform(depth, (e) => Math.min(e, 2) * 0.32);
  const present = useTransform(depth, (e) => clamp(3 - e, 0, 1));
  // the card pivots around the finger: grabbed high it leans into the throw, grabbed low it trails
  const rotate = useTransform(() => clamp(pose.x.get() / TILT_SPAN, -1.6, 1.6) * TILT * pose.g.get());

  // verdict hints grow with the drag, toward the side it is heading
  const upWins = (x: number, y: number) => ovationOpen && -y / yT > Math.abs(x) / xT;
  const yes = useTransform(() => {
    const x = pose.x.get();
    const y = pose.y.get();
    return upWins(x, y) ? 0 : clamp((x - 10) / (xT - 10), 0, 1);
  });
  const no = useTransform(() => {
    const x = pose.x.get();
    const y = pose.y.get();
    return upWins(x, y) ? 0 : clamp((-x - 10) / (xT - 10), 0, 1);
  });
  const up = useTransform(() => {
    const x = pose.x.get();
    const y = pose.y.get();
    return upWins(x, y) ? clamp((-y - 10) / (yT - 10), 0, 1) : 0;
  });
  const yesX = useTransform(yes, [0, 1], [-14, 0]);
  const noX = useTransform(no, [0, 1], [14, 0]);
  const upY = useTransform(up, [0, 1], [12, 0]);
  const yesS = useTransform(yes, [0, 1], [0.86, 1]);
  const noS = useTransform(no, [0, 1], [0.86, 1]);
  const upS = useTransform(up, [0, 1], [0.86, 1]);

  return (
    <motion.div className="absolute inset-0" style={{ scale, y: drop, opacity: present, zIndex: z, transformOrigin: "50% 100%" }} aria-hidden={!interactive}>
      <motion.div
        className={`absolute inset-0 rounded-[22px] overflow-hidden bg-card select-none shadow-[0_30px_60px_-28px_rgb(0_0_0/0.9)] ${interactive ? "touch-none cursor-grab active:cursor-grabbing" : "pointer-events-none"}`}
        style={{ x: pose.x, y: pose.y, rotate, opacity: pose.o }}
        role={interactive ? "group" : undefined}
        aria-label={interactive ? `Ballot ${number} of ${DECK.length}, anonymous outfit` : undefined}
        onPointerDown={interactive ? (e) => onDown(e, item.id) : undefined}
        onPointerMove={interactive ? onMove : undefined}
        onPointerUp={interactive ? (e) => onRelease(e, false) : undefined}
        onPointerCancel={interactive ? (e) => onRelease(e, true) : undefined}
        onLostPointerCapture={interactive ? (e) => onRelease(e, true) : undefined}
      >
        <div ref={photoRef} className="absolute inset-0 pointer-events-none">
          <FitImg fit={item.fitId} className="w-full h-full" eager alt="Anonymous outfit" style={instant ? { opacity: 1, transition: "none" } : undefined} />
        </div>

        {/* a wash from the edge it is heading for */}
        <motion.div className="absolute inset-0 pointer-events-none bg-[linear-gradient(to_left,rgb(255_255_255/0.34),transparent_58%)]" style={{ opacity: yes }} />
        <motion.div className="absolute inset-0 pointer-events-none bg-[linear-gradient(to_right,rgb(7_12_31/0.62),transparent_58%)]" style={{ opacity: no }} />
        <motion.div className="absolute inset-0 pointer-events-none bg-[linear-gradient(to_bottom,color-mix(in_srgb,var(--tint)_46%,transparent),transparent_52%)]" style={{ opacity: up }} />

        <div className="absolute inset-x-0 bottom-0 h-32 pointer-events-none bg-gradient-to-t from-[rgb(7_12_31/0.74)] to-transparent" />
        <div className="absolute left-4 right-4 bottom-3.5 flex items-end justify-between gap-3 text-white pointer-events-none">
          <span className="t-headline">Ballot {number}</span>
          <span className="t-caption-1 text-white/70">No names · no scores</span>
        </div>

        {/* the verdict, on the side that stays on screen as it goes */}
        <motion.div className="absolute left-4 top-4 pointer-events-none" style={{ opacity: yes, x: yesX, scale: yesS, transformOrigin: "0% 50%" }}>
          <span className="h-10 pl-3 pr-4 rounded-full bg-white text-[#070c1f] flex items-center gap-1.5 t-headline shadow-[0_8px_24px_-8px_rgb(0_0_0/0.5)]">
            <SCheck size={18} />
            Approve
          </span>
        </motion.div>
        <motion.div className="absolute right-4 top-4 pointer-events-none" style={{ opacity: no, x: noX, scale: noS, transformOrigin: "100% 50%" }}>
          <span className="h-10 pl-3 pr-4 rounded-full material-thick material-edge text-label flex items-center gap-1.5 t-headline">
            <SXmark size={17} />
            Pass
          </span>
        </motion.div>
        <motion.div className="absolute inset-x-0 bottom-16 flex justify-center pointer-events-none" style={{ opacity: up, y: upY, scale: upS }}>
          <span className="h-10 pl-3 pr-4 rounded-full bg-tint text-on-tint flex items-center gap-1.5 t-headline shadow-[0_8px_24px_-8px_rgb(0_0_0/0.5)]">
            <SStar size={18} filled />
            Standing ovation
          </span>
        </motion.div>

        {/* cards further back sit in shadow */}
        <motion.div className="absolute inset-0 bg-black pointer-events-none" style={{ opacity: shade }} />
      </motion.div>
    </motion.div>
  );
}

/* ───────── Chrome ───────── */

function Progress({ votes, judged, reduce }: { votes: Record<string, Vote>; judged: number; reduce: boolean }) {
  return (
    <div className="flex gap-[3px] mt-3" aria-hidden>
      {DECK.map((d, i) => {
        const v = votes[d.id];
        return (
          <span key={d.id} className={`relative flex-1 h-1 rounded-full overflow-hidden ${i === judged ? "bg-label-4" : "bg-fill-2"}`}>
            <motion.span
              className="absolute inset-0 rounded-full origin-left"
              style={{ background: v === "ovation" ? "var(--tint)" : "var(--label)" }}
              initial={false}
              animate={{ scaleX: v ? 1 : 0 }}
              transition={reduce ? { duration: 0 } : springs.ui}
            />
          </span>
        );
      })}
    </div>
  );
}

function RoundButton({
  label,
  size,
  look,
  onPress,
  disabled,
  scale,
  children,
}: {
  label: string;
  size: number;
  look: "filled" | "glass" | "glass-tint";
  onPress: () => void;
  disabled?: boolean;
  scale?: MotionValue<number>;
  children: ReactNode;
}) {
  const skin = {
    filled: "bg-label text-bg shadow-[var(--mat-shadow)]",
    glass: "material-regular material-edge text-label",
    "glass-tint": "material-regular material-edge text-tint-text",
  }[look];
  return (
    <motion.div className="shrink-0" style={{ scale }}>
      <button
        type="button"
        aria-label={label}
        title={label}
        disabled={disabled}
        onClick={onPress}
        className={`grid place-items-center rounded-full select-none touch-manipulation [-webkit-tap-highlight-color:transparent] transition-[scale,opacity] duration-150 ease-out active:scale-[0.88] active:duration-75 disabled:opacity-30 disabled:active:scale-100 motion-reduce:active:scale-100 motion-reduce:active:opacity-70 ${skin}`}
        style={{ width: size, height: size }}
      >
        {children}
      </button>
    </motion.div>
  );
}

/** After each vote: a HUD capsule that materialises over the card, then dissolves. */
function FlashHud({ flash, reduce }: { flash: Flash | null; reduce: boolean }) {
  const badge: Record<Flash["tone"], { cls: string; icon: ReactNode }> = {
    yes: { cls: "bg-label text-bg", icon: <SCheck size={16} /> },
    no: { cls: "bg-fill-2 text-label", icon: <SXmark size={15} /> },
    bold: { cls: "bg-tint text-on-tint", icon: <SFlame size={16} filled /> },
    ovation: { cls: "bg-tint text-on-tint", icon: <SStar size={16} filled /> },
  };
  return (
    <>
      <p className="sr-only" role="status" aria-live="polite">
        {flash?.text ?? ""}
      </p>
      <AnimatePresence>
        {flash && (
          <motion.div
            key={flash.id}
            className="absolute inset-x-0 top-4 z-[60] flex justify-center pointer-events-none"
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.86, y: -8, filter: "blur(10px)" }}
            animate={reduce ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: -4, filter: "blur(6px)" }}
            transition={reduce ? fade : springs.ui}
            aria-hidden
          >
            <div className="material-thick material-edge rounded-full h-11 pl-1.5 pr-4 flex items-center gap-2.5">
              <span className={`w-8 h-8 rounded-full grid place-items-center ${badge[flash.tone].cls}`}>{badge[flash.tone].icon}</span>
              <span className="t-subhead font-semibold text-label whitespace-nowrap">{flash.text}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

/* ───────── Ballot closed ───────── */

function Closed({ reduce }: { reduce: boolean }) {
  const votes = useSnob((s) => s.votes);
  const reset = useSnob((s) => s.resetBallot);
  const set = useSnob((s) => s.set);
  const sub = useSnob((s) => s.submission);
  const name = useSnob((s) => s.name);
  const handle = useSnob((s) => s.handle);
  useNow(1000); // keeps the countdown ticking
  const t = taste(votes);
  const board = useMemo(() => cityBoard(votes, sub, { name, handle }), [votes, sub, name, handle]);
  const moved = DECK.filter((d) => votes[d.id])
    .map((d) => board.find((b) => b.id === d.ownerId)!)
    .filter(Boolean)
    .filter((r, i, a) => a.findIndex((x) => x.id === r.id) === i)
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
    .slice(0, 3);
  const ov = DECK.find((d) => votes[d.id] === "ovation");
  const align = [...t.align.slice(0, 3), t.align[t.align.length - 1]];

  return (
    <Screen title="Judge" eyebrow="Anonymous ballot · Chicago" tabId="judge">
      <section className="px-4 pt-3 pb-8 flex flex-col items-center text-center">
        <motion.div
          role="img"
          aria-label="Counted"
          className="w-[76px] h-[76px] rounded-full bg-tint text-on-tint grid place-items-center shadow-[0_14px_34px_-12px_var(--tint)]"
          initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={reduce ? fade : { ...springs.flick, delay: 0.12 }}
        >
          <SCheck size={40} />
        </motion.div>
        <h2 className="t-title-1 text-label mt-4">Ballot closed</h2>
        <p className="t-subhead text-label-2 mt-1">Today&apos;s ballot · 14 of 14 counted</p>
      </section>

      <Group header="Your taste" className="mb-8">
        <div className="px-4 pt-4 pb-5">
          <div className="t-title-2 text-tint-text">{t.archetype}</div>
          <p className="t-subhead text-label-2 mt-1.5">
            You agreed with the crowd {t.agreement}% of the time{ov ? `, and spent your ovation on Ballot ${DECK.indexOf(ov) + 1}` : ""}.
          </p>
          <TasteBar value={t.contrarian} reduce={reduce} />
        </div>
      </Group>

      <Group header="Your votes moved the Chicago board" className="mb-8">
        {moved.map((r, i) => (
          <Row
            key={r.id}
            leading={<span className="t-score text-[20px] text-label inline-block min-w-11">#{r.rank}</span>}
            title={`@${r.handle}`}
            trailing={<Moved delta={r.delta} />}
            last={i === moved.length - 1}
          />
        ))}
      </Group>

      <Group header="Taste alignment" className="mb-8">
        {align.map((a, i) => (
          <Row
            key={a.pid}
            leading={<Avatar fitId={DECK[(i * 3) % DECK.length].fitId} size={32} />}
            title={person(a.pid).name}
            subtitle={i === 3 ? "Your opposite" : undefined}
            detail={`${a.pct}%`}
            last={i === align.length - 1}
          />
        ))}
      </Group>

      <Group className="mb-6">
        <Row title="New ballot in" detail={hms(secondsToMidnight())} last />
      </Group>

      <div className="px-4 flex flex-col gap-2.5">
        <Button variant="filled" className="w-full" onClick={() => set({ tab: "ranks" })}>
          Chicago board
        </Button>
        <Button variant="gray" className="w-full" onClick={reset}>
          Reset ballot (demo)
        </Button>
      </div>
    </Screen>
  );
}

function Moved({ delta }: { delta: number }) {
  if (!delta) return <span className="t-subhead text-label-2">Held</span>;
  const rose = delta > 0;
  return (
    <span className={`inline-flex items-center gap-1 t-subhead font-semibold t-num ${rose ? "text-positive" : "text-tint-text"}`} aria-label={rose ? `Up ${delta}` : `Down ${-delta}`}>
      {rose ? <Up /> : <Down />}
      {Math.abs(delta)}
    </span>
  );
}

function TasteBar({ value, reduce }: { value: number; reduce: boolean }) {
  return (
    <div className="mt-5" role="img" aria-label={`${value} on a scale from mainstream (0) to contrarian (100)`}>
      <div className="relative h-11">
        <div className="absolute inset-x-0 bottom-[11px] h-1.5 rounded-full bg-fill-2" />
        <div className="absolute left-1/2 bottom-[8px] w-px h-3 bg-label-4" />
        <motion.div
          className="absolute bottom-[14px]"
          initial={{ left: reduce ? `${value}%` : "50%" }}
          animate={{ left: `${value}%` }}
          transition={reduce ? { duration: 0 } : { ...springs.move, delay: 0.3 }}
        >
          <div className="absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-white shadow-[0_3px_10px_rgb(0_0_0/0.35)]" />
          <div className="absolute left-0 bottom-[14px] -translate-x-1/2 t-score text-[17px] text-label">{value}</div>
        </motion.div>
      </div>
      <div className="flex justify-between t-caption-1 text-label-2 mt-1">
        <span>Mainstream</span>
        <span>Contrarian</span>
      </div>
    </div>
  );
}
