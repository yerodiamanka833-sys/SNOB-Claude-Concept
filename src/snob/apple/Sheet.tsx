"use client";
/**
 * Interactive sheet, after iOS page sheets.
 *
 * - Tracks the finger 1:1 from the grabber, the header, or the content when it
 *   is scrolled to the top (touch); mouse drags from the grabber and header.
 * - On release it projects the flick's momentum, snaps to the nearest detent
 *   (or dismisses), and hands the release velocity to the spring.
 * - Pulling above the top detent rubber-bands instead of stopping hard.
 * - Interruptible: grab it while it is opening or closing and it follows you
 *   from where it is on screen.
 * - The screen behind dims and steps back as the sheet rises.
 */
import { animate, motion, motionValue, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform, type MotionValue } from "framer-motion";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { VelocityTracker, nearest, project, rubberband, springs } from "./motion";

export type Detent = "medium" | "large";

/* ── How far the frontmost sheet has risen (0–1), for the screen behind it ── */
const presences = new Map<string, number>();
export const sheetPresence: MotionValue<number> = motionValue(0);
/* Sheets in the order they opened, and how much each is covered by the ones above it,
   so a sheet steps back (shrinks and lifts) when another sheet rises over it. */
const order: string[] = [];
const covers = new Map<string, MotionValue<number>>();
function setPresence(id: string, v: number | null) {
  if (v === null) {
    presences.delete(id);
    const i = order.indexOf(id);
    if (i >= 0) order.splice(i, 1);
  } else {
    presences.set(id, v);
    if (!order.includes(id)) order.push(id);
  }
  sheetPresence.set(presences.size ? Math.max(...presences.values()) : 0);
  for (let i = 0; i < order.length; i++) {
    let above = 0;
    for (let j = i + 1; j < order.length; j++) above = Math.max(above, presences.get(order[j]) ?? 0);
    covers.get(order[i])?.set(above);
  }
}

const noSubscribe = () => () => {};
/** The phone's overlay layer; re-read after mount, so it is found once App has rendered it. */
export function useOverlayRoot() {
  return useSyncExternalStore(noSubscribe, () => document.getElementById("snob-overlay"), () => null);
}

export function Sheet({
  open,
  onClose,
  children,
  height = "92%",
  detents = ["large"],
  dark,
  label,
  title,
  leading,
  trailing,
  header,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  /** height of the large detent, as a share of the screen */
  height?: string;
  detents?: Detent[];
  dark?: boolean;
  label?: string;
  /** standard sheet bar: centred title with optional leading / trailing buttons */
  title?: ReactNode;
  leading?: ReactNode;
  trailing?: ReactNode;
  /** custom fixed header (outside the scroll area) */
  header?: ReactNode;
}) {
  const root = useOverlayRoot();
  const id = useId();
  const reduce = useReducedMotion();
  const [mounted, setMounted] = useState(open);
  const [h, setH] = useState(0); // sheet height in px
  const [containerH, setContainerH] = useState(0);
  const sheetRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const y = useMotionValue(10000); // offset from the large detent; h = fully closed
  const opacity = useMotionValue(reduce ? 0 : 1);
  const anim = useRef<ReturnType<typeof animate> | null>(null);
  const closing = useRef(false);
  // covered by a sheet above: step back like iOS stacked sheets
  const cover = useMotionValue(0);
  useEffect(() => {
    covers.set(id, cover);
    return () => {
      covers.delete(id);
    };
  }, [id, cover]);
  const stackY = useTransform([y, cover], ([a, c]: number[]) => a - (reduce ? 0 : 14 * c));
  const stackScale = useTransform(cover, (c) => (reduce ? 1 : 1 - 0.07 * c));
  const stackDim = useTransform(cover, (c) => c * 0.18);

  if (open && !mounted) setMounted(true);

  // detent offsets: large = 0, medium = sheet shows ~half the screen
  const offsetFor = useCallback((d: Detent) => (d === "large" ? 0 : Math.max(0, h - containerH * 0.52)), [h, containerH]);
  const points = useCallback(() => Array.from(new Set(detents.map(offsetFor))).sort((a, b) => a - b), [detents, offsetFor]);

  const run = useCallback(
    (to: number, velocity = 0, onDone?: () => void) => {
      anim.current?.stop();
      const flicked = Math.abs(velocity) > 600 && to < h;
      anim.current = animate(y, to, { ...(flicked ? springs.sheetFlick : springs.sheet), velocity, onComplete: onDone });
    },
    [y, h],
  );

  // measure
  useLayoutEffect(() => {
    if (!mounted) return;
    const el = sheetRef.current;
    const box = el?.parentElement;
    if (!el || !box) return;
    const ro = new ResizeObserver(() => {
      setH(el.offsetHeight);
      setContainerH(box.offsetHeight);
    });
    ro.observe(el);
    ro.observe(box);
    return () => ro.disconnect();
  }, [mounted]);

  // open / close, always from wherever the sheet is now
  useEffect(() => {
    if (!mounted || !h) return;
    if (open) {
      closing.current = false;
      if (y.get() > h) y.set(h);
      const to = offsetFor(detents[0] ?? "large");
      if (reduce) {
        y.set(to);
        animate(opacity, 1, { duration: 0.2 });
      } else run(to);
    } else if (!closing.current) {
      closing.current = true;
      const done = () => {
        setMounted(false);
        setPresence(id, null);
      };
      if (reduce) animate(opacity, 0, { duration: 0.18, onComplete: done });
      else run(h, 0, done);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mounted, h]);

  // the screen behind steps back as the sheet approaches the large detent
  useMotionValueEvent(y, "change", (v) => {
    if (!h) return;
    setPresence(id, Math.max(0, Math.min(1, 1 - v / h)));
  });
  useEffect(() => () => setPresence(id, null), [id]);

  // Escape closes
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, onClose]);

  // focus the dialog for keyboard and screen-reader users
  useEffect(() => {
    if (open && mounted) sheetRef.current?.focus({ preventScroll: true });
  }, [open, mounted]);

  /* ── dragging ── */
  const drag = useRef<{ startY: number; startOffset: number; vt: VelocityTracker } | null>(null);

  const begin = (clientY: number) => {
    anim.current?.stop(); // grab it mid-flight
    drag.current = { startY: clientY, startOffset: y.get(), vt: new VelocityTracker() };
    drag.current.vt.add(clientY);
  };
  const move = (clientY: number) => {
    const d = drag.current;
    if (!d) return;
    d.vt.add(clientY);
    const raw = d.startOffset + (clientY - d.startY);
    y.set(raw < 0 ? rubberband(raw, h || 800) : raw);
  };
  const end = () => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    const v = d.vt.velocity;
    const projected = y.get() + project(v, 0.99);
    const target = nearest([...points(), h], projected);
    if (target >= h) {
      closing.current = true;
      run(h, v, () => {
        setMounted(false);
        setPresence(id, null);
      });
      onClose();
    } else run(target, v);
  };

  // grabber + header: pointer events (mouse, pen and touch)
  const onHandleDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button, a, input, textarea, [data-no-drag]")) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    begin(e.clientY);
  };

  // content: touch only, and only when scrolled to the top and pulling down
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !mounted) return;
    let sy = 0;
    let sx = 0;
    let decided: "sheet" | "scroll" | null = null;
    const ts = (e: TouchEvent) => {
      sy = e.touches[0].clientY;
      sx = e.touches[0].clientX;
      decided = null;
    };
    const tm = (e: TouchEvent) => {
      const t = e.touches[0];
      const dy = t.clientY - sy;
      const dx = t.clientX - sx;
      if (!decided) {
        if (Math.abs(dy) < 8 && Math.abs(dx) < 8) return; // hysteresis before committing
        decided = Math.abs(dy) > Math.abs(dx) && dy > 0 && el.scrollTop <= 0 ? "sheet" : "scroll";
        if (decided === "sheet") begin(t.clientY - dy);
      }
      if (decided === "sheet") {
        e.preventDefault();
        move(t.clientY);
      }
    };
    const te = () => {
      if (decided === "sheet") end();
      decided = null;
    };
    el.addEventListener("touchstart", ts, { passive: true });
    el.addEventListener("touchmove", tm, { passive: false });
    el.addEventListener("touchend", te);
    el.addEventListener("touchcancel", te);
    return () => {
      el.removeEventListener("touchstart", ts);
      el.removeEventListener("touchmove", tm);
      el.removeEventListener("touchend", te);
      el.removeEventListener("touchcancel", te);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, h]);

  const scrim = useTransform(y, (v) => (h ? Math.max(0, Math.min(1, 1 - v / h)) : 0));

  if (!root || !mounted) return null;

  const bar = header ?? (title || leading || trailing ? <SheetBar title={title} leading={leading} trailing={trailing} /> : null);

  return createPortal(
    <div className="absolute inset-0 z-50 pointer-events-auto" data-theme={dark ? "dark" : undefined}>
      <motion.div className="absolute inset-0" style={{ background: "var(--scrim-modal)", opacity: reduce ? opacity : scrim }} onClick={onClose} aria-hidden />
      <motion.div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className="absolute left-0 right-0 bottom-0 flex flex-col bg-bg text-label rounded-t-[28px] overflow-hidden outline-none"
        style={{ height, y: stackY, scale: stackScale, transformOrigin: "50% 0%", opacity: reduce ? opacity : 1, boxShadow: "0 -1px 0 var(--mat-edge), 0 -18px 50px -12px rgb(7 12 31 / 0.28)" }}
      >
        <div className="shrink-0 touch-none select-none cursor-grab active:cursor-grabbing" onPointerDown={onHandleDown} onPointerMove={(e) => drag.current && move(e.clientY)} onPointerUp={end} onPointerCancel={end}>
          <div className="h-[18px] grid place-items-center">
            <div className="w-9 h-[5px] rounded-full bg-label-4" />
          </div>
          {bar}
        </div>
        <div ref={scrollRef} className="relative flex-1 overflow-y-auto overscroll-contain no-scrollbar">
          {children}
        </div>
        <motion.div className="absolute inset-0 pointer-events-none bg-black" style={{ opacity: stackDim }} aria-hidden />
      </motion.div>
    </div>,
    root,
  );
}

/** Centred title with leading / trailing actions, as in an iOS sheet's navigation bar. */
export function SheetBar({ title, leading, trailing }: { title?: ReactNode; leading?: ReactNode; trailing?: ReactNode }) {
  return (
    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 pb-2 min-h-[38px]">
      <div className="justify-self-start">{leading}</div>
      <div className="t-headline text-label truncate text-center">{title}</div>
      <div className="justify-self-end">{trailing}</div>
    </div>
  );
}
