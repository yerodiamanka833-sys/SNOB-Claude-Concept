"use client";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Wordmark } from "./components/Brand";

const App = dynamic(() => import("./App"), { ssr: false, loading: () => <Splash /> });

function Splash() {
  return (
    <div className="fixed inset-0 grid place-items-center bg-bg">
      <Wordmark size={30} />
    </div>
  );
}

/** Desktop gets a device frame; phones get the app edge to edge. */
export default function SnobRoot() {
  const [mode, setMode] = useState<"phone" | "framed" | null>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const calc = () => {
      const framed = window.innerWidth >= 640 && window.innerHeight >= 560;
      setMode(framed ? "framed" : "phone");
      setScale(Math.min(1, (window.innerHeight - 40) / 874));
    };
    calc();
    window.addEventListener("resize", calc);
    return () => window.removeEventListener("resize", calc);
  }, []);
  if (!mode) return <Splash />;
  if (mode === "phone") {
    return (
      <div className="fixed inset-0 overflow-hidden" style={{ ["--sat" as string]: "env(safe-area-inset-top, 0px)", ["--sab" as string]: "env(safe-area-inset-bottom, 0px)" }}>
        <App framed={false} />
      </div>
    );
  }
  return (
    <div className="fixed inset-0 overflow-hidden bg-bg-2 flex items-center justify-center">
      <Backdrop />
      <div
        className="relative shrink-0"
        style={{ width: 402 + 24, height: 874 + 24, transform: `scale(${scale})`, transformOrigin: "center" }}
      >
        <div className="absolute inset-0 rounded-[68px] bg-[#05070f] shadow-[0_50px_120px_-30px_rgb(7_12_31/0.55),inset_0_0_0_2px_#2a3147]" />
        <div
          className="absolute left-3 top-3 overflow-hidden rounded-[56px] bg-bg"
          style={{ width: 402, height: 874, ["--sat" as string]: "54px", ["--sab" as string]: "22px", transform: "translateZ(0)" }}
        >
          <App framed />
        </div>
      </div>
    </div>
  );
}

function Backdrop() {
  return (
    <>
      <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden>
        <div
          className="absolute -left-[4vw] top-1/2 -translate-y-1/2 t-display whitespace-nowrap text-transparent select-none"
          style={{ fontSize: "17vw", WebkitTextStroke: "1.5px var(--line)", lineHeight: 0.82 }}
        >
          EVERYBODY&apos;S
          <br />A CRITIC.
        </div>
      </div>
      <div className="hidden xl:flex absolute left-12 top-10 bottom-10 flex-col justify-between w-[260px]">
        <Wordmark size={22} />
        <div className="t-critic text-[30px] leading-[1.05] text-ink">
          One fit a day. Scored by a critic with opinions. Judged by strangers. Ranked against your friends.
        </div>
        <div className="t-label text-ink-3 leading-relaxed">Concept prototype · all people, scores &amp; votes are simulated</div>
      </div>
      <div className="hidden xl:flex absolute right-12 top-10 bottom-10 flex-col justify-end w-[230px] gap-5">
        {[
          ["01", "Shoot today's fit", "Tap the ring in the tab bar."],
          ["02", "Judge 14 strangers", "Swipe, or use ← → ↑ keys."],
          ["03", "Check the standings", "Ranks → your leagues."],
          ["04", "Open your recap", "You → Week 50."],
        ].map(([n, t, d]) => (
          <div key={n} className="flex gap-3">
            <span className="t-label text-flare">{n}</span>
            <div>
              <div className="t-wide text-[13px] uppercase">{t}</div>
              <div className="text-[13px] text-ink-2">{d}</div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
