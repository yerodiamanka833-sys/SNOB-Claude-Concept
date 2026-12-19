"use client";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useTransform, animate, type PanInfo } from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSnob, type Vote } from "../store";
import { DECK, person, type DeckItem } from "../data/world";
import { cityBoard, taste } from "../data/derive";
import { FitImg, Label, Avatar } from "../components/Bits";
import { Stamp } from "../components/Brand";
import { ICheck, IClose, IStar, IUndo } from "../components/Icons";
import { chime, haptic, swoosh, tap, thud } from "../lib/feedback";
import { hms, secondsToMidnight } from "../lib/time";
import { useNow } from "./Today";

type Dir = { x: number; y: number };

export default function Judge({ active }: { active: boolean }) {
  const votes = useSnob((s) => s.votes);
  const voteAct = useSnob((s) => s.vote);
  const undoAct = useSnob((s) => s.undo);
  const remaining = DECK.filter((d) => !votes[d.id]);
  const done = remaining.length === 0;
  const ovationUsed = Object.values(votes).includes("ovation");
  const [dir, setDir] = useState<Dir>({ x: 1, y: 0 });
  const [flash, setFlash] = useState<{ id: number; text: string; bold: boolean } | null>(null);
  const flashTimer = useRef<number>(0);
  const reduce = useReducedMotion();

  const cast = useCallback(
    (item: DeckItem, v: Vote) => {
      const d = v === "yes" ? { x: 1, y: 0 } : v === "no" ? { x: -1, y: 0 } : { x: 0, y: -1 };
      setDir(d);
      voteAct(item.id, v);
      if (v === "ovation") {
        chime();
      } else swoosh(v === "yes" ? 1 : -1);
      const agree = v === "no" ? 100 - item.approval : item.approval;
      const bold = agree < 40;
      window.clearTimeout(flashTimer.current);
      setFlash({
        id: Date.now(),
        bold,
        text: v === "ovation" ? `Standing ovation · ${item.approval}% liked it` : bold ? `Bold. Only ${agree}% agreed` : `You + ${agree}% of Chicago`,
      });
      flashTimer.current = window.setTimeout(() => setFlash(null), 1500);
      if (DECK.filter((x) => !useSnob.getState().votes[x.id]).length === 0) setTimeout(() => thud(), 350);
    },
    [voteAct],
  );

  const undo = useCallback(() => {
    const id = undoAct();
    if (id) {
      setDir({ x: 0, y: 0 });
      tap();
    }
  }, [undoAct]);

  useEffect(() => {
    if (!active || done) return;
    const top = remaining[0];
    const k = (e: KeyboardEvent) => {
      if (!top) return;
      if (e.key === "ArrowRight") cast(top, "yes");
      else if (e.key === "ArrowLeft") cast(top, "no");
      else if (e.key === "ArrowUp" && !ovationUsed) cast(top, "ovation");
      else if (e.key === "Backspace" || e.key.toLowerCase() === "z") undo();
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [active, done, remaining, cast, undo, ovationUsed]);

  const n = DECK.length - remaining.length;

  return (
    <div className="absolute inset-0 bg-bg text-ink flex flex-col" style={{ paddingTop: "var(--sat)", paddingBottom: "calc(var(--sab) + 62px)" }}>
      {done ? (
        <Closed />
      ) : (
        <>
          <div className="px-5 pt-3">
            <div className="flex items-end justify-between">
              <div>
                <Label>Anonymous ballot · Chicago</Label>
                <h1 className="t-display text-[34px] mt-2">Judge</h1>
              </div>
              <div className="text-right">
                <span className="t-cond text-[34px]">{String(n + 1).padStart(2, "0")}</span>
                <span className="t-label text-ink-3"> / {DECK.length}</span>
              </div>
            </div>
            <div className="flex gap-[3px] mt-3" aria-hidden>
              {DECK.map((d) => (
                <span key={d.id} className="flex-1 h-[3px] transition-colors duration-300" style={{ background: votes[d.id] === "ovation" ? "var(--flare)" : votes[d.id] ? "var(--ink)" : "var(--ink-4)" }} />
              ))}
            </div>
          </div>

          <div className="relative flex-1 mx-4 mt-4 mb-3">
            <AnimatePresence initial={false} custom={dir}>
              {remaining
                .slice(0, 3)
                .reverse()
                .map((item) => {
                  const depth = remaining.indexOf(item);
                  return <Card key={item.id} item={item} depth={depth} onVote={(v) => cast(item, v)} ovationUsed={ovationUsed} reduce={!!reduce} />;
                })}
            </AnimatePresence>
            <AnimatePresence>
              {flash && (
                <motion.div
                  key={flash.id}
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className={`absolute left-1/2 -translate-x-1/2 top-3 z-20 px-3.5 py-2 rounded-full t-label whitespace-nowrap ${flash.bold ? "bg-flare text-midnight" : "bg-ink text-bg"}`}
                >
                  {flash.text}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="flex items-center justify-center gap-5 pb-2">
            <RoundBtn label="Pass" onClick={() => remaining[0] && cast(remaining[0], "no")} size={62}>
              <IClose size={26} />
            </RoundBtn>
            <RoundBtn label="Undo" onClick={undo} size={44} disabled={n === 0} subtle>
              <IUndo size={18} />
            </RoundBtn>
            <RoundBtn label={ovationUsed ? "Ovation used" : "Standing ovation (1 per day)"} onClick={() => remaining[0] && !ovationUsed && cast(remaining[0], "ovation")} size={44} disabled={ovationUsed} subtle flare>
              <IStar size={18} />
            </RoundBtn>
            <RoundBtn label="Approve" onClick={() => remaining[0] && cast(remaining[0], "yes")} size={62} primary>
              <ICheck size={26} />
            </RoundBtn>
          </div>
          <div className="t-label text-ink-3 text-center pb-1" style={{ fontSize: 9 }}>
            Swipe right to approve · left to pass · up for your one ovation
          </div>
        </>
      )}
    </div>
  );
}

function RoundBtn({
  children,
  onClick,
  size,
  label,
  disabled,
  primary,
  subtle,
  flare,
}: {
  children: React.ReactNode;
  onClick: () => void;
  size: number;
  label: string;
  disabled?: boolean;
  primary?: boolean;
  subtle?: boolean;
  flare?: boolean;
}) {
  return (
    <motion.button
      whileTap={disabled ? undefined : { scale: 0.88 }}
      onClick={() => !disabled && onClick()}
      aria-label={label}
      title={label}
      disabled={disabled}
      className="tap rounded-full grid place-items-center disabled:opacity-25"
      style={{
        width: size,
        height: size,
        background: primary ? "var(--ink)" : "transparent",
        color: primary ? "var(--bg)" : flare ? "var(--flare)" : "var(--ink)",
        boxShadow: primary ? undefined : `inset 0 0 0 1.5px ${subtle ? "var(--ink-4)" : "var(--ink-3)"}`,
      }}
    >
      {children}
    </motion.button>
  );
}

function Card({ item, depth, onVote, ovationUsed, reduce }: { item: DeckItem; depth: number; onVote: (v: Vote) => void; ovationUsed: boolean; reduce: boolean }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotate = useTransform(x, [-260, 260], [-16, 16]);
  const yesO = useTransform(x, [20, 120], [0, 1]);
  const noO = useTransform(x, [-120, -20], [1, 0]);
  const upO = useTransform(y, [-150, -50], [1, 0]);
  const top = depth === 0;
  const idx = DECK.indexOf(item) + 1;
  const crossed = useRef<0 | 1 | -1 | 2>(0);

  useEffect(() => {
    const un = x.on("change", (v) => {
      const c = v > 110 ? 1 : v < -110 ? -1 : 0;
      if (c !== crossed.current && c !== 0) haptic(6);
      crossed.current = c;
    });
    return un;
  }, [x]);

  const end = (_: unknown, info: PanInfo) => {
    const { offset, velocity } = info;
    if (offset.x > 110 || velocity.x > 650) onVote("yes");
    else if (offset.x < -110 || velocity.x < -650) onVote("no");
    else if (!ovationUsed && (offset.y < -130 || velocity.y < -800)) onVote("ovation");
    else {
      animate(x, 0, { type: "spring", stiffness: 500, damping: 30 });
      animate(y, 0, { type: "spring", stiffness: 500, damping: 30 });
    }
  };

  return (
    <motion.div
      className="absolute inset-0 rounded-[22px] overflow-hidden bg-bg-2 shadow-[0_24px_50px_-20px_rgba(0,0,0,.7)] touch-none"
      style={{ x, y, rotate, zIndex: 10 - depth }}
      variants={{
        enter: { scale: 0.9, y: 30, opacity: 0 },
        idle: (d: number) => ({ scale: 1 - d * 0.045, y: d * 14, opacity: d > 2 ? 0 : 1 }),
        exit: (dir: Dir) => ({
          x: dir.x * 520,
          y: dir.y * 720 + (dir.x ? 40 : 0),
          rotate: dir.x * 22,
          opacity: dir.x === 0 && dir.y === 0 ? 0 : 1,
          transition: { duration: reduce ? 0 : 0.42, ease: [0.3, 0.6, 0.3, 1] },
        }),
      }}
      initial="enter"
      animate={{ scale: 1 - depth * 0.045, y: depth * 14, opacity: 1, transition: { type: "spring", stiffness: 300, damping: 28 } }}
      exit="exit"
      drag={top}
      dragElastic={0.9}
      dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
      onDragEnd={end}
      whileTap={top ? { cursor: "grabbing" } : undefined}
    >
      <FitImg fit={item.fitId} className="absolute inset-0 w-full h-full" eager={depth < 2} alt="Anonymous outfit" />
      <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[rgb(7_12_31/0.75)] to-transparent" />
      <div className="absolute left-4 bottom-4 right-4 flex items-end justify-between text-[#eef3fb]">
        <span className="t-label">Ballot {String(idx).padStart(2, "0")}</span>
        <span className="t-label opacity-70">No names · no scores</span>
      </div>
      {top && (
        <>
          <motion.div className="absolute left-5 top-8" style={{ opacity: yesO }}>
            <Stamp text="Approved" color="#9cc2ff" rotate={-14} />
          </motion.div>
          <motion.div className="absolute right-5 top-8" style={{ opacity: noO }}>
            <Stamp text="Pass" color="#ff5a2c" rotate={14} />
          </motion.div>
          {!ovationUsed && (
            <motion.div className="absolute inset-x-0 bottom-24 flex justify-center" style={{ opacity: upO }}>
              <Stamp text="Ovation" color="#eef3fb" rotate={0} />
            </motion.div>
          )}
        </>
      )}
    </motion.div>
  );
}

/* ───────── Ballot closed ───────── */

function Closed() {
  const votes = useSnob((s) => s.votes);
  const reset = useSnob((s) => s.resetBallot);
  const set = useSnob((s) => s.set);
  const sub = useSnob((s) => s.submission);
  const name = useSnob((s) => s.name);
  const handle = useSnob((s) => s.handle);
  const now = useNow(1000);
  void now;
  const t = taste(votes);
  const board = useMemo(() => cityBoard(votes, sub, { name, handle }), [votes, sub, name, handle]);
  const moved = DECK.filter((d) => votes[d.id])
    .map((d) => board.find((b) => b.id === d.ownerId)!)
    .filter(Boolean)
    .filter((r, i, a) => a.findIndex((x) => x.id === r.id) === i)
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
    .slice(0, 3);
  const ov = DECK.find((d) => votes[d.id] === "ovation");
  return (
    <div className="flex-1 overflow-y-auto no-scrollbar px-5 pt-4 pb-6">
      <Label>Today&apos;s ballot · 14 of 14</Label>
      <div className="relative mt-3">
        <h1 className="t-display text-[52px] leading-[0.86]">
          Ballot
          <br />
          closed.
        </h1>
        <motion.div className="absolute right-0 top-2" initial={{ scale: 2, opacity: 0, rotate: -30 }} animate={{ scale: 1, opacity: 1, rotate: -10 }} transition={{ type: "spring", stiffness: 260, damping: 15, delay: 0.2 }}>
          <Stamp text="Counted" color="var(--flare)" size={0.75} />
        </motion.div>
      </div>
      <p className="t-critic text-[22px] mt-5 leading-snug">
        Your taste: <span className="text-flare">{t.archetype}</span>.
      </p>
      <p className="text-ink-2 text-[14px] mt-2">You agreed with the crowd {t.agreement}% of the time{ov ? `, and spent your ovation on Ballot ${String(DECK.indexOf(ov) + 1).padStart(2, "0")}` : ""}.</p>

      <div className="mt-6">
        <TasteBar value={t.contrarian} />
      </div>

      <div className="mt-9">
        <Label className="mb-3">Your votes moved the Chicago board</Label>
        {moved.map((r) => (
          <div key={r.id} className="flex items-center gap-3 py-3 border-t border-line">
            <span className="t-cond text-[22px] w-10">#{r.rank}</span>
            <span className="flex-1 text-[14.5px] font-medium">@{r.handle}</span>
            <span className={`t-label ${r.delta > 0 ? "text-up" : r.delta < 0 ? "text-flare" : "text-ink-3"}`}>
              {r.delta > 0 ? `▲ ${r.delta}` : r.delta < 0 ? `▼ ${-r.delta}` : "held"}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-8">
        <Label className="mb-3">Taste alignment</Label>
        {[...t.align.slice(0, 3), t.align[t.align.length - 1]].map((a, i) => (
          <div key={a.pid} className="flex items-center gap-3 py-2.5 border-t border-line">
            <Avatar fitId={DECK[(i * 3) % DECK.length].fitId} size={28} />
            <span className="flex-1 text-[14.5px]">
              {person(a.pid).name}
              {i === 3 && <span className="text-ink-3"> · your opposite</span>}
            </span>
            <span className="t-cond text-[22px]">{a.pct}%</span>
          </div>
        ))}
      </div>

      <div className="mt-8 flex items-baseline justify-between border-t border-line pt-4">
        <Label>New ballot in</Label>
        <span className="t-cond text-[30px]">{hms(secondsToMidnight())}</span>
      </div>
      <div className="grid grid-cols-2 gap-2.5 mt-6">
        <button onClick={() => set({ tab: "ranks" })} className="tap h-12 rounded-full bg-ink text-bg t-wide text-[12px] uppercase tracking-[0.06em]">
          Chicago board
        </button>
        <button onClick={reset} className="tap h-12 rounded-full t-wide text-[12px] uppercase tracking-[0.06em] shadow-[inset_0_0_0_1.5px_var(--ink-3)]">
          Reset (demo)
        </button>
      </div>
    </div>
  );
}

function TasteBar({ value }: { value: number }) {
  return (
    <div>
      <div className="flex justify-between t-label text-ink-3 mb-2">
        <span>Mainstream</span>
        <span>Contrarian</span>
      </div>
      <div className="relative h-10">
        <div className="absolute inset-x-0 top-1/2 h-px bg-ink-4" />
        {Array.from({ length: 21 }, (_, i) => (
          <span key={i} className="absolute top-1/2 -translate-y-1/2 w-px bg-ink-4" style={{ left: `${i * 5}%`, height: i % 5 === 0 ? 14 : 7 }} />
        ))}
        <motion.div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2" initial={{ left: "50%" }} animate={{ left: `${value}%` }} transition={{ type: "spring", stiffness: 90, damping: 14, delay: 0.3 }}>
          <div className="w-4 h-4 rounded-full bg-flare shadow-[0_0_0_4px_var(--bg)]" />
          <div className="absolute top-6 left-1/2 -translate-x-1/2 t-cond text-[20px]">{value}</div>
        </motion.div>
      </div>
    </div>
  );
}
