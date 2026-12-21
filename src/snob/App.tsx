"use client";
import { AnimatePresence, MotionConfig, motion, useTransform } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { useSnob, type Tab } from "./store";
import { useUI } from "./ui";
import { Ring } from "./components/Brand";
import { Toasts, toast } from "./apple/Controls";
import { sheetPresence } from "./apple/Sheet";
import { springs } from "./apple/motion";
import { SCamera, SJudge, SRanks, SToday, SYou } from "./apple/Symbols";
import { setSoundEnabled, tap } from "./lib/feedback";
import { DECK, ROLL } from "./data/world";
import { registerFit } from "./data/fits";
import Today from "./screens/Today";
import Ranks from "./screens/Ranks";
import Judge from "./screens/Judge";
import You from "./screens/You";
import Capture from "./screens/Capture";
import Recap from "./screens/Recap";
import Onboarding from "./screens/Onboarding";
import { AppealSheet, FitSheet, H2HSheet, SettingsSheet, ShareSheet, ResultSheet } from "./screens/Sheets";

const TABS: { id: Tab; label: string; icon: typeof SToday }[] = [
  { id: "today", label: "Today", icon: SToday },
  { id: "ranks", label: "Ranks", icon: SRanks },
  { id: "judge", label: "Judge", icon: SJudge },
  { id: "you", label: "You", icon: SYou },
];

export default function App({ framed }: { framed: boolean }) {
  const s = useSnob();
  const ui = useUI();
  const [hydrated, setHydrated] = useState(() => useSnob.persist.hasHydrated());
  const [visited, setVisited] = useState<Record<Tab, boolean>>({ today: true, ranks: false, judge: false, you: false });

  useEffect(() => {
    return useSnob.persist.onFinishHydration(() => setHydrated(true));
  }, []);

  // Powder only — make sure no stale "dark" from an old session sticks.
  useEffect(() => {
    document.documentElement.dataset.theme = "light";
  }, []);

  useEffect(() => setSoundEnabled(s.sound), [s.sound]);
  useEffect(() => {
    if (s.submission?.userFit) registerFit(s.submission.userFit);
  }, [s.submission]);

  // mount a tab's screen the first time it is opened (adjusting state during render, not in an effect)
  if (!visited[s.tab]) setVisited((v) => ({ ...v, [s.tab]: true }));

  // The simulated jury returns a verdict ~14s after an appeal is filed (survives reloads).
  const appeal = s.submission?.appeal;
  const resolveAppeal = s.resolveAppeal;
  useEffect(() => {
    if (!appeal || appeal.status === "done") return;
    const left = Math.max(0, appeal.startedAt + 14000 - Date.now());
    const t = window.setTimeout(() => {
      resolveAppeal();
      toast("The jury is back. Verdict in.", "flare");
    }, left);
    return () => clearTimeout(t);
  }, [appeal, resolveAppeal]);

  if (!hydrated) return null;

  const remaining = DECK.length - Object.keys(s.votes).length;
  const go = (t: Tab) => {
    tap();
    if (t === s.tab) window.dispatchEvent(new CustomEvent("snob:top", { detail: t }));
    else s.set({ tab: t });
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="absolute inset-0 overflow-hidden bg-bg text-ink" id="snob-app" style={{ containerType: "inline-size" }}>
        {framed && <StatusBar dark={s.tab === "judge" || ui.capture || ui.recap} />}

        <Stage>
          {/* Screens stay mounted so each keeps its scroll position; tabs switch instantly, as on iOS */}
          {TABS.map((t) =>
            visited[t.id] ? (
              <div
                key={t.id}
                className="absolute inset-0"
                style={{ visibility: s.tab === t.id ? "visible" : "hidden", zIndex: s.tab === t.id ? 1 : 0 }}
                inert={s.tab !== t.id}
                aria-hidden={s.tab !== t.id}
                data-theme={t.id === "judge" ? "dark" : undefined}
              >
                {t.id === "today" && <Today active={s.tab === "today"} />}
                {t.id === "ranks" && <Ranks active={s.tab === "ranks"} />}
                {t.id === "judge" && <Judge active={s.tab === "judge"} />}
                {t.id === "you" && <You active={s.tab === "you"} />}
              </div>
            ) : null,
          )}

          <TabBar tab={s.tab} go={go} remaining={remaining} />
        </Stage>

        <AnimatePresence>{ui.capture && <Capture key="capture" roll={ROLL} />}</AnimatePresence>
        <AnimatePresence>{ui.recap && <Recap key="recap" />}</AnimatePresence>
        <AnimatePresence>{!s.onboarded && <Onboarding key="onb" />}</AnimatePresence>

        <FitSheet />
        <H2HSheet />
        <SettingsSheet />
        <ShareSheet />
        <ResultSheet />
        <AppealSheet />

        <div id="snob-overlay" className="absolute inset-0 z-[60] pointer-events-none [&>*]:pointer-events-auto" />
        <Toasts />
      </div>
    </MotionConfig>
  );
}

/** The screen behind a sheet steps back and rounds off as the sheet rises (iOS page sheets). */
function Stage({ children }: { children: React.ReactNode }) {
  const scale = useTransform(sheetPresence, [0, 1], [1, 0.935]);
  const y = useTransform(sheetPresence, [0, 1], [0, 10]);
  const radius = useTransform(sheetPresence, [0, 0.02, 1], [0, 24, 34]);
  return (
    <motion.div className="absolute inset-0 overflow-hidden origin-top bg-bg" style={{ scale, y, borderRadius: radius }}>
      {children}
    </motion.div>
  );
}

/**
 * Floating glass tab bar (iOS 26): four tabs in one capsule, and today's fit in
 * its own circle beside it, the one action that is not a place.
 */
function TabBar({ tab, go, remaining }: { tab: Tab; go: (t: Tab) => void; remaining: number }) {
  const sub = useSnob((x) => x.submission);
  const ui = useUI();
  const dark = tab === "judge";
  const ringTap = () => {
    tap();
    if (sub) ui.open("result");
    else ui.open("capture");
  };
  return (
    <nav
      data-theme={dark ? "dark" : undefined}
      className="absolute left-0 right-0 bottom-0 z-30 px-4 flex items-end gap-2.5 pointer-events-none"
      style={{ paddingBottom: "calc(max(var(--sab), 12px) + 4px)" }}
      aria-label="Primary"
    >
      <div className="pointer-events-auto flex-1 h-[62px] rounded-full material-regular material-edge p-1 flex items-stretch">
        {TABS.map((t) => (
          <TabBtn key={t.id} t={t} active={tab === t.id} onClick={() => go(t.id)} badge={t.id === "judge" && remaining > 0 ? remaining : undefined} />
        ))}
      </div>
      <motion.button
        onClick={ringTap}
        whileTap={{ scale: 0.92 }}
        transition={springs.snappy}
        className="pointer-events-auto relative shrink-0 w-[62px] h-[62px] rounded-full grid place-items-center tap"
        style={{ background: sub ? "var(--label)" : "var(--tint)", color: sub ? "var(--bg)" : "var(--on-tint)", boxShadow: "inset 0 0.5px 0 rgb(255 255 255 / .35), var(--mat-shadow)" }}
        aria-label={sub ? `Today's score ${sub.score}. Open result` : "Shoot today's fit"}
      >
        {sub ? (
          <Ring size={54} stroke={3.5} value={sub.score} track="color-mix(in srgb, currentColor 18%, transparent)" color="var(--tint)">
            <span className="t-score text-[22px] leading-none">{sub.score}</span>
          </Ring>
        ) : (
          <SCamera size={27} filled style={{ ["--sym-cut" as string]: "var(--tint)" }} />
        )}
      </motion.button>
    </nav>
  );
}

function TabBtn({ t, active, onClick, badge }: { t: (typeof TABS)[number]; active: boolean; onClick: () => void; badge?: number }) {
  const Icon = t.icon;
  return (
    <button onClick={onClick} className="tap relative flex-1 flex flex-col items-center justify-center gap-[3px] rounded-full" aria-current={active ? "page" : undefined} aria-label={badge ? `${t.label}, ${badge} left to judge` : t.label}>
      {active && <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-full bg-fill" transition={springs.snappy} />}
      <span className={`relative transition-colors duration-150 ${active ? "text-tint-text" : "text-label"}`}>
        <Icon size={24} filled={active} style={{ ["--sym-cut" as string]: "var(--card)" }} />
        {badge != null && (
          <span className="absolute -top-1 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-tint text-on-tint t-caption-2 font-bold grid place-items-center">{badge}</span>
        )}
      </span>
      <span className={`relative t-caption-2 font-semibold transition-colors duration-150 ${active ? "text-tint-text" : "text-label"}`}>{t.label}</span>
    </button>
  );
}

function StatusBar({ dark }: { dark: boolean }) {
  const [time, setTime] = useState("");
  const ref = useRef<number>(0);
  useEffect(() => {
    const f = () => setTime(new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }).replace(/\s?[AP]M/i, ""));
    f();
    ref.current = window.setInterval(f, 15000);
    return () => clearInterval(ref.current);
  }, []);
  return (
    <div data-theme={dark ? "dark" : undefined} className="absolute top-0 left-0 right-0 h-[54px] z-[80] pointer-events-none text-ink" aria-hidden>
      <div className="absolute left-1/2 -translate-x-1/2 top-[11px] w-[124px] h-[36px] rounded-full bg-black" />
      <div className="absolute left-[34px] top-[18px] text-[16px] font-semibold" style={{ fontStretch: "100%" }}>
        {time}
      </div>
      <div className="absolute right-[30px] top-[20px] flex items-center gap-[6px]">
        <svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor">
          <rect x="0" y="8" width="3" height="4" rx="1" />
          <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
          <rect x="10" y="3" width="3" height="9" rx="1" />
          <rect x="15" y="0" width="3" height="12" rx="1" />
        </svg>
        <svg width="16" height="12" viewBox="0 0 16 12" fill="currentColor">
          <path d="M8 2.3c2.3 0 4.4.9 6 2.4l1.1-1.2A10 10 0 008 .7 10 10 0 00.9 3.5L2 4.7a8.4 8.4 0 016-2.4zm0 3.3c1.4 0 2.7.5 3.7 1.4l1.1-1.2A7 7 0 008 4a7 7 0 00-4.8 1.8l1.1 1.2c1-.9 2.3-1.4 3.7-1.4zm0 3.3c.6 0 1.1.2 1.5.6L8 11.1 6.5 9.5c.4-.4.9-.6 1.5-.6z" />
        </svg>
        <svg width="27" height="13" viewBox="0 0 27 13">
          <rect x=".5" y=".5" width="23" height="12" rx="3.5" fill="none" stroke="currentColor" opacity=".4" />
          <rect x="2" y="2" width="18" height="9" rx="2" fill="currentColor" />
          <path d="M25 4.5v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2z" fill="currentColor" opacity=".45" />
        </svg>
      </div>
    </div>
  );
}
