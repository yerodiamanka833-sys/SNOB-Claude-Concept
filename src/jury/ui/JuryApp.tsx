"use client";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { Ring } from "@/snob/components/Brand";
import { chime, haptic, tick } from "@/snob/lib/feedback";
import { LOOK, LOOKS, orderFor, tierName } from "../looks";
import { PERSONAS, type PersonaId } from "../persona";
import { BigButton, Column, ScoreSlider, img } from "./bits";
import { Verdict } from "./After";
import { Peek } from "./Peek";

export type Step = "peek" | "rate" | "deliberate" | "verdict";
export type JState = {
  judge: string;
  order: string[];
  ratings: Record<string, number>;
  idx: number;
  step: Step;
  startedAt: number | null;
  ms: number | null;
  saved: boolean;
  signup: { name: string; position: number | null } | null;
  ref: string | null;
  refPersona: PersonaId | null;
};

const KEY = "snob-jury-v1";
const fresh = (): JState => ({
  judge: "",
  order: LOOKS.map((l) => l.id),
  ratings: {},
  idx: 0,
  step: "peek",
  startedAt: null,
  ms: null,
  saved: false,
  signup: null,
  ref: null,
  refPersona: null,
});

function newId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `j-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export default function JuryApp() {
  const [s, setS] = useState<JState>(fresh);
  const [ready, setReady] = useState(false);
  const patch = useCallback(
    (p: Partial<JState>) => setS((o) => ({ ...o, ...p })),
    [],
  );

  // Restore progress + read the invite link (?from=Name&p=persona).
  useEffect(() => {
    let st = fresh();
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) st = { ...st, ...JSON.parse(raw) };
    } catch {}
    const q = new URLSearchParams(location.search);
    const from = (q.get("from") ?? "")
      .replace(/[^\p{L}\p{N} .'-]/gu, "")
      .trim()
      .slice(0, 14);
    const p = q.get("p");
    if (from) st.ref = from;
    if (p && p in PERSONAS) st.refPersona = p as PersonaId;
    if (st.step === "deliberate") st.step = "verdict";
    // Older saved flows had separate invite/waitlist steps.
    if ((st.step as string) === "invite") st.step = "peek";
    if ((st.step as string) === "waitlist") st.step = "verdict";
    // Restoring from localStorage has to happen after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setS(st);
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(s));
  }, [s, ready]);

  // Scroll to top on every step change.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [s.step]);

  const start = () => {
    const judge = s.judge || newId();
    patch({
      judge,
      order: orderFor(judge),
      step: "rate",
      idx: 0,
      startedAt: s.startedAt ?? Date.now(),
    });
  };
  return (
    <Column>
      {s.step === "peek" && <Peek s={s} onStart={start} />}
      {s.step === "rate" && <Rate s={s} patch={patch} />}
      {s.step === "deliberate" && <Deliberate s={s} patch={patch} />}
      {s.step === "verdict" && <Verdict s={s} patch={patch} />}
    </Column>
  );
}

/* ───────────────────────── 02 · Rate ───────────────────────── */

function Rate({
  s,
  patch,
}: {
  s: JState;
  patch: (p: Partial<JState>) => void;
}) {
  const reduce = useReducedMotion();
  const id = s.order[s.idx];
  const look = LOOK[id];
  // Unsaved slider positions per look; a locked rating wins once it exists.
  const [draft, setDraft] = useState<Record<string, number>>({});
  const val: number | null = draft[id] ?? s.ratings[id] ?? null;
  const [dir, setDir] = useState(1);
  const last = useRef<number | null>(null);

  // Preload the next photo.
  useEffect(() => {
    const next = s.order[s.idx + 1];
    if (next) new Image().src = img(LOOK[next].fit);
  }, [s.idx, s.order]);

  const set = (v: number) => {
    if (
      last.current !== null &&
      Math.floor(v / 10) !== Math.floor(last.current / 10)
    )
      tick(v / 100);
    last.current = v;
    setDraft((d) => ({ ...d, [id]: v }));
  };
  const lock = () => {
    if (val == null) return;
    haptic(12);
    const ratings = { ...s.ratings, [id]: val };
    setDir(1);
    if (s.idx >= s.order.length - 1)
      patch({
        ratings,
        step: "deliberate",
        ms: s.startedAt ? Date.now() - s.startedAt : null,
      });
    else patch({ ratings, idx: s.idx + 1 });
  };
  const back = () => {
    if (val != null) patch({ ratings: { ...s.ratings, [id]: val } });
    setDir(-1);
    if (s.idx === 0) patch({ step: "peek" });
    else patch({ idx: s.idx - 1 });
  };

  const hot = val != null && val >= 90;
  return (
    <section
      className="flex flex-col h-[100dvh] sm:h-[calc(100dvh-4rem)]"
      onKeyDown={(e) => {
        if (e.key === "Enter" && val != null) lock();
      }}
    >
      <header className="px-4 pt-[calc(env(safe-area-inset-top)+12px)] pb-3 flex items-center gap-3">
        <button
          onClick={back}
          className="tap h-9 px-2 -ml-1 t-label text-ink-2"
          aria-label={s.idx === 0 ? "Back to the sneak peek" : "Previous look"}
        >
          ← Back
        </button>
        <div className="flex-1 flex gap-[3px]" aria-hidden>
          {s.order.map((lid, i) => (
            <div
              key={lid}
              className={`h-[3px] flex-1 ${i < s.idx || s.ratings[lid] != null ? "bg-ink" : i === s.idx ? "bg-flare" : "bg-ink-4"}`}
            />
          ))}
        </div>
        <span className="t-label text-ink-2 w-12 text-right" aria-live="polite">
          {String(s.idx + 1).padStart(2, "0")}/{s.order.length}
        </span>
      </header>

      <div className="relative flex-1 min-h-0 mx-4 bg-surface overflow-hidden">
        <AnimatePresence initial={false} custom={dir} mode="popLayout">
          <motion.div
            key={id}
            custom={dir}
            className="absolute inset-0"
            initial={
              reduce ? { opacity: 0 } : { x: `${dir * 100}%`, opacity: 0.4 }
            }
            animate={{ x: 0, opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { x: `${-dir * 60}%`, opacity: 0 }}
            transition={{
              duration: reduce ? 0.12 : 0.34,
              ease: [0.2, 0.8, 0.2, 1],
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={img(look.fit)}
              alt={`Look ${s.idx + 1} of 10. An outfit photographed from the collar down.`}
              className="w-full h-full object-contain"
              draggable={false}
            />
          </motion.div>
        </AnimatePresence>
        <div className="absolute left-3 top-3 t-label bg-bg/85 backdrop-blur px-2 py-1">
          Look {String(s.idx + 1).padStart(2, "0")}
        </div>
      </div>

      <div className="px-5 pt-4">
        <div className="flex items-end justify-between">
          <div
            className={`t-cond text-[84px] leading-[0.8] t-num ${hot ? "text-flare" : val == null ? "text-ink-4" : ""}`}
            aria-hidden
          >
            {val ?? "—"}
          </div>
          <div className="text-right pb-1">
            <div className="t-label text-ink-3">Your verdict</div>
            <div
              className={`t-wide text-[20px] uppercase mt-1 ${hot ? "text-flare" : ""}`}
            >
              {val == null ? "Undecided" : tierName(val)}
            </div>
          </div>
        </div>
        <div className="mt-3">
          <ScoreSlider
            value={val}
            onChange={set}
            label={`Score for look ${s.idx + 1}`}
          />
        </div>
      </div>
      <div className="px-5 pt-5 pb-[calc(env(safe-area-inset-bottom)+18px)]">
        <BigButton
          onClick={lock}
          disabled={val == null}
          tone={s.idx === s.order.length - 1 ? "flare" : "ink"}
        >
          {s.idx === s.order.length - 1
            ? "Lock it in · see my verdict"
            : "Lock it in →"}
        </BigButton>
      </div>
    </section>
  );
}

/* ───────────────────────── 03 · Deliberation (and the save) ───────────────────────── */

function Deliberate({
  s,
  patch,
}: {
  s: JState;
  patch: (p: Partial<JState>) => void;
}) {
  const lines = [
    "Counting the evictions…",
    "Comparing notes with the critic…",
    "Consulting the group chat…",
    "Reaching a verdict…",
  ];
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(
      () => setI((x) => Math.min(lines.length - 1, x + 1)),
      520,
    );
    const save = s.saved
      ? Promise.resolve(true)
      : fetch("/api/jury/ballot", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            id: s.judge,
            ratings: s.ratings,
            ref: s.ref,
            ms: s.ms,
          }),
        })
          .then((r) => r.ok)
          .catch(() => false);
    const wait = new Promise((r) => setTimeout(r, 2100));
    Promise.all([save, wait]).then(([ok]) => {
      chime(); // only on a fresh verdict, never on reload
      patch({ step: "verdict", saved: !!ok });
    });
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <section
      data-theme="dark"
      className="relative grain bg-midnight text-ink h-[100dvh] sm:h-[calc(100dvh-4rem)] flex flex-col items-center justify-center px-8 text-center"
    >
      <Ring
        size={92}
        stroke={5}
        value={Math.round(((i + 1) / lines.length) * 100)}
        duration={0.5}
      >
        <span className="t-cond text-[30px]">
          {Object.keys(s.ratings).length}
        </span>
      </Ring>
      <div className="t-label text-flare mt-8">The jury is deliberating</div>
      <p
        className="t-critic text-[28px] leading-[1.1] mt-3 min-h-[64px]"
        aria-live="polite"
      >
        {lines[i]}
      </p>
    </section>
  );
}
