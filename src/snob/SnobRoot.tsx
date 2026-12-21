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

const STEPS = [
  ["Shoot today\u2019s fit", "Tap the camera button beside the tab bar."],
  ["Judge 14 strangers", "Swipe the card, or use \u2190 \u2192 \u2191. Z undoes."],
  ["Check the standings", "Ranks, then pick one of your leagues."],
  ["Open your recap", "The Week 50 recap row on Today."],
] as const;

/** Desktop-only frame around the device: a calm, product-page presentation. */
function Backdrop() {
  return (
    <>
      <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden>
        <div
          className="absolute -left-[3vw] top-1/2 -translate-y-1/2 whitespace-nowrap select-none text-ink"
          style={{ fontFamily: "var(--font-ui)", fontWeight: 800, fontSize: "15vw", letterSpacing: "-0.055em", lineHeight: 0.86, opacity: 0.05 }}
        >
          Everybody&apos;s
          <br />a critic.
        </div>
      </div>
      <div className="hidden xl:flex absolute left-12 top-10 bottom-10 flex-col justify-between w-[270px]">
        <Wordmark size={22} />
        <div className="t-critic text-[30px] leading-[1.08] text-ink">
          One fit a day. Scored by a critic with opinions. Judged by strangers. Ranked against your friends.
        </div>
        <div className="t-footnote text-label-3">Concept prototype. Every person, score and vote is simulated.</div>
      </div>
      <ol className="hidden xl:flex absolute right-12 top-10 bottom-10 flex-col justify-end w-[250px] gap-4">
        {STEPS.map(([t, d], i) => (
          <li key={t} className="flex gap-3">
            <span className="t-caption-1 font-semibold tabular-nums grid place-items-center size-6 shrink-0 rounded-full bg-tint text-on-tint">
              {i + 1}
            </span>
            <div>
              <div className="t-headline text-label">{t}</div>
              <div className="t-subhead text-label-2">{d}</div>
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}
