"use client";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { useSnob, type Tab } from "./store";
import { useUI } from "./ui";
import { Ring } from "./components/Brand";
import { Toasts, toast } from "./components/Bits";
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

const TABS: { id: Tab; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "ranks", label: "Ranks" },
  { id: "judge", label: "Judge" },
  { id: "you", label: "You" },
];

export default function App({ framed }: { framed: boolean }) {
  const s = useSnob();
  const ui = useUI();
  const [hydrated, setHydrated] = useState(false);
  const [visited, setVisited] = useState<Record<Tab, boolean>>({ today: true, ranks: false, judge: false, you: false });

  useEffect(() => {
    const un = useSnob.persist.onFinishHydration(() => setHydrated(true));
    if (useSnob.persist.hasHydrated()) setHydrated(true);
    return un;
  }, []);

  // theme
  useEffect(() => {
    const apply = () => {
      const t = s.theme === "system" ? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : s.theme;
      document.documentElement.dataset.theme = t;
    };
    apply();
    const mq = matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [s.theme]);

  useEffect(() => setSoundEnabled(s.sound), [s.sound]);
  useEffect(() => {
    if (s.submission?.userFit) registerFit(s.submission.userFit);
  }, [s.submission]);

  useEffect(() => setVisited((v) => ({ ...v, [s.tab]: true })), [s.tab]);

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
    s.set({ tab: t });
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="absolute inset-0 overflow-hidden bg-bg text-ink" id="snob-app" style={{ containerType: "inline-size" }}>
        {framed && <StatusBar dark={s.tab === "judge"} />}

        {/* Screens stay mounted so each keeps its scroll position */}
        {TABS.map((t) =>
          visited[t.id] ? (
            <div
              key={t.id}
              className="absolute inset-0 transition-opacity duration-200"
              style={{ opacity: s.tab === t.id ? 1 : 0, pointerEvents: s.tab === t.id ? "auto" : "none", zIndex: s.tab === t.id ? 1 : 0 }}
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
      className="absolute left-0 right-0 bottom-0 z-30 bg-bg/92 backdrop-blur-xl text-ink"
      style={{ paddingBottom: "var(--sab)", boxShadow: "0 -1px 0 var(--line)" }}
      aria-label="Primary"
    >
      <div className="relative h-[62px] grid grid-cols-5 items-center">
        {[TABS[0], TABS[1]].map((t) => (
          <TabBtn key={t.id} t={t} active={tab === t.id} onClick={() => go(t.id)} />
        ))}
        <div className="flex justify-center">
          <motion.button
            whileTap={{ scale: 0.92 }}
            onClick={ringTap}
            className="tap relative -mt-7 rounded-full bg-midnight grid place-items-center shadow-[0_10px_30px_-8px_rgb(7_12_31/0.6)]"
            style={{ width: 66, height: 66, boxShadow: "0 0 0 5px var(--bg), 0 12px 30px -10px rgb(7 12 31 / .6)" }}
            aria-label={sub ? `Today's score ${sub.score}. Open result` : "Shoot today's fit"}
          >
            {sub ? (
              <Ring size={58} stroke={3.5} value={sub.score} track="rgb(217 228 244 / .14)">
                <span className="t-cond text-[26px] text-[#eef3fb] leading-none">{sub.score}</span>
              </Ring>
            ) : (
              <ShutterRing />
            )}
          </motion.button>
        </div>
        {[TABS[2], TABS[3]].map((t) => (
          <TabBtn key={t.id} t={t} active={tab === t.id} onClick={() => go(t.id)} badge={t.id === "judge" && remaining > 0 ? remaining : undefined} />
        ))}
      </div>
    </nav>
  );
}

function ShutterRing() {
  return (
    <div className="relative w-[58px] h-[58px] grid place-items-center">
      <motion.div
        className="absolute inset-0 rounded-full"
        style={{ border: "3.5px solid var(--flare)" }}
        animate={{ scale: [1, 1.08, 1], opacity: [1, 0.55, 1] }}
        transition={{ repeat: Infinity, duration: 2.2, ease: "easeInOut" }}
      />
      <div className="w-[40px] h-[40px] rounded-full bg-[#eef3fb]" />
    </div>
  );
}

function TabBtn({ t, active, onClick, badge }: { t: { id: Tab; label: string }; active: boolean; onClick: () => void; badge?: number }) {
  return (
    <button onClick={onClick} className="tap relative h-full flex flex-col items-center justify-center gap-1.5" aria-current={active ? "page" : undefined}>
      <span className={`t-wide text-[11.5px] uppercase tracking-[0.08em] transition-colors ${active ? "text-ink" : "text-ink-3"}`}>
        {t.label}
        {badge != null && <sup className="t-label text-flare ml-0.5 text-[9px]">{badge}</sup>}
      </span>
      <motion.span className="h-[5px] w-[5px] rounded-full" animate={{ backgroundColor: active ? "var(--flare)" : "rgba(0,0,0,0)", scale: active ? 1 : 0.4 }} />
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
