"use client";
import { MotionConfig } from "framer-motion";
import { useCallback, useEffect, useMemo, useState } from "react";
import { LOOKS, orderFor } from "../looks";
import { PERSONAS, verdictFor, type PersonaId } from "../persona";
import { Breakdown } from "./Breakdown";
import { Jury } from "./Jury";
import {
  Beef,
  Deliberate,
  List,
  Numbers,
  PersonaScene,
  Split,
  VERDICT_LIST,
  verdictTone,
} from "./Reveal";
import { FLARE, FLARE_GRAIN, Frame, INK, POWDER, Story, grainOf } from "./Story";
import {
  Crowd,
  Dress,
  Find,
  Fit,
  INTRO,
  League,
  Robbed,
  Summon,
  You,
  introList,
  summonTone,
} from "./Trailer";

/**
 * The SNOB Blind Jury, as one full-screen story in three acts:
 *   1 · the trailer (plays itself; tap to skip ahead)
 *   2 · the jury (ten looks, one slider each; letting go locks the score)
 *   3 · the verdict (critic type → numbers → biggest beef → join the list)
 */
export type Step = "intro" | "rate" | "deliberate" | "verdict";
export type JState = {
  judge: string;
  order: string[];
  ratings: Record<string, number>;
  idx: number;
  step: Step;
  /** scene index inside the intro or the verdict */
  at: number;
  startedAt: number | null;
  ms: number | null;
  saved: boolean;
  signup: { name: string; position: number | null } | null;
  ref: string | null;
  refPersona: PersonaId | null;
  /** layout version of the verdict scenes (2 = with the split chart) */
  layout?: number;
};

const KEY = "snob-jury-v1";
const fresh = (): JState => ({
  judge: "",
  order: LOOKS.map((l) => l.id),
  ratings: {},
  idx: 0,
  step: "intro",
  at: 0,
  startedAt: null,
  ms: null,
  saved: false,
  signup: null,
  ref: null,
  refPersona: null,
  layout: 2,
});

function newId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `j-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export default function JuryApp() {
  const [s, setS] = useState<JState>(fresh);
  const [ready, setReady] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [later, setLater] = useState(false);
  const patch = useCallback(
    (p: Partial<JState>) => setS((o) => ({ ...o, ...p })),
    [],
  );

  // Restore progress + read the invite link (?from=Name&p=persona).
  useEffect(() => {
    let st = fresh();
    const q = new URLSearchParams(location.search);
    try {
      const raw = localStorage.getItem(KEY);
      if (raw && !q.has("reset")) {
        const old = JSON.parse(raw) as Partial<JState>;
        st = { ...st, ...old, layout: old.layout ?? 1 };
      }
    } catch {}
    const from = (q.get("from") ?? "")
      .replace(/[^\p{L}\p{N} .'-]/gu, "")
      .trim()
      .slice(0, 14);
    const p = q.get("p");
    if (from) st.ref = from;
    if (p && p in PERSONAS) st.refPersona = p as PersonaId;
    // Older saved flows used different step names.
    const old = st.step as string;
    if (old === "peek" || old === "invite") st = { ...st, step: "intro", at: 0 };
    if (old === "waitlist") st = { ...st, step: "verdict", at: VERDICT_LIST.length - 1, layout: 2 };
    if (typeof st.at !== "number") st.at = 0;
    // The verdict gained a scene (split) before beef; keep returning judges where they were.
    if (st.layout !== 2) {
      if (st.step === "verdict" && st.at >= 2) st.at += 1;
      st.layout = 2;
    }
    if (st.step === "verdict") st.at = Math.min(st.at, VERDICT_LIST.length - 1);
    if (st.step === "verdict" && Object.keys(st.ratings).length < LOOKS.length)
      st = { ...st, step: "rate" };
    // A verdict that never reached the server goes back through deliberation.
    if (st.step === "verdict" && !st.saved && !st.signup) st.step = "deliberate";
    // Restoring from localStorage has to happen after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setS(st);
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(s));
  }, [s, ready]);

  const intro = introList(!!(s.ref || s.refPersona));
  const introAt = Math.min(s.at, intro.length - 1);
  const v = useMemo(
    () => (Object.keys(s.ratings).length ? verdictFor(s.ratings) : null),
    [s.ratings],
  );

  const start = () => {
    const judge = s.judge || newId();
    patch({
      judge,
      order: s.judge ? s.order : orderFor(judge),
      step: "rate",
      idx: Math.min(Object.keys(s.ratings).length, LOOKS.length - 1),
      startedAt: s.startedAt ?? Date.now(),
    });
  };

  const introNext = useCallback(() => {
    setS((o) => {
      const list = introList(!!(o.ref || o.refPersona));
      return o.at < list.length - 1 ? { ...o, at: o.at + 1 } : o;
    });
  }, []);
  const introPrev = useCallback(
    () => setS((o) => ({ ...o, at: Math.max(0, o.at - 1) })),
    [],
  );
  const verdictNext = useCallback(
    () =>
      setS((o) =>
        o.at < VERDICT_LIST.length - 1 ? { ...o, at: o.at + 1 } : o,
      ),
    [],
  );
  const verdictPrev = useCallback(
    () => setS((o) => ({ ...o, at: Math.max(0, o.at - 1) })),
    [],
  );

  if (!ready)
    return (
      <Frame bg={POWDER}>
        <span />
      </Frame>
    );

  let body;
  let bg = POWDER;
  if (s.step === "intro") {
    const id = intro[introAt];
    const tone = id === "summon" ? summonTone(s.refPersona) : INTRO[id];
    bg = tone.bg;
    const rated = Object.keys(s.ratings).length;
    body = (
      <Story
        count={intro.length}
        index={introAt}
        sceneKey={id}
        duration={tone.d}
        ink={tone.ink}
        bg={tone.bg}
        label="Sneak peek"
        gradient={
          id === "find" || id === "you"
            ? FLARE_GRAIN
            : id === "summon"
              ? tone.bg === FLARE
                ? FLARE_GRAIN
                : grainOf(tone.bg, FLARE)
              : null
        }
        right={
          id !== "you" ? (
            <button
              onClick={() => patch({ at: intro.length - 1 })}
              className="tap h-9 px-3 -mr-1 t-label opacity-70"
              style={{ fontSize: 10 }}
            >
              Skip
            </button>
          ) : null
        }
        onNext={introNext}
        onPrev={introPrev}
      >
        {id === "summon" && <Summon from={s.ref} persona={s.refPersona} />}
        {id === "dress" && <Dress />}
        {id === "find" && <Find />}
        {id === "fit" && <Fit />}
        {id === "crowd" && <Crowd />}
        {id === "league" && <League />}
        {id === "robbed" && <Robbed />}
        {id === "you" && <You rated={rated} onStart={start} />}
      </Story>
    );
  } else if (s.step === "rate") {
    body = (
      <Jury
        s={s}
        patch={patch}
        onBack={() => patch({ step: "intro", at: intro.length - 1 })}
      />
    );
  } else if (s.step === "deliberate") {
    body = <Deliberate s={s} patch={patch} />;
  } else if (v) {
    const at = Math.min(s.at, VERDICT_LIST.length - 1);
    const id = VERDICT_LIST[at];
    const tone = verdictTone(id, v);
    bg = tone.bg;
    body = (
      <>
        <Story
          count={VERDICT_LIST.length}
          index={at}
          sceneKey={id}
          duration={sheet ? null : tone.d}
          ink={tone.ink}
          bg={tone.bg}
          label="Verdict · Jury No. 001"
          gradient={
            id === "persona" || id === "numbers"
              ? tone.bg === FLARE
                ? FLARE_GRAIN
                : grainOf(tone.bg, FLARE)
              : null
          }
          right={
            id === "list" && !s.signup && !later ? (
              <button
                onClick={() => setLater(true)}
                className="tap h-9 px-3 -mr-1 t-label opacity-70"
                style={{ fontSize: 10 }}
              >
                Not now
              </button>
            ) : null
          }
          nav={!sheet}
          onNext={verdictNext}
          onPrev={verdictPrev}
        >
          {id === "persona" && <PersonaScene v={v} />}
          {id === "numbers" && <Numbers v={v} ms={s.ms} />}
          {id === "split" && <Split s={s} v={v} />}
          {id === "beef" && <Beef v={v} />}
          {id === "list" && (
            <List
              s={s}
              v={v}
              patch={patch}
              later={later}
              onJoin={() => setLater(false)}
              onBreakdown={() => setSheet(true)}
            />
          )}
        </Story>
        <Breakdown
          open={sheet}
          onClose={() => setSheet(false)}
          order={s.order}
          ratings={s.ratings}
          saved={s.saved}
        />
      </>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <Frame bg={bg}>
        {body ?? <span style={{ color: INK }} />}
      </Frame>
    </MotionConfig>
  );
}
