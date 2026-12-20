"use client";
import { Ring, Stamp, Wordmark } from "@/snob/components/Brand";
import type { ReactNode } from "react";
import { PERSONAS } from "../persona";
import { BigButton, Ticker, img } from "./bits";
import type { JState } from "./JuryApp";

/**
 * 01 · The landing: a sneak peek of the real app first, then the hand-off
 * into the ten-look jury. Everything in the panels is simulated.
 */
export function Peek({ s, onStart }: { s: JState; onStart: () => void }) {
  const rated = Object.keys(s.ratings).length;
  const rp = s.refPersona ? PERSONAS[s.refPersona] : null;
  return (
    <section>
      <Ticker
        items={[
          "Sneak peek",
          "Launching invite-only",
          "Everybody's a critic",
          "One fit a day",
          "Judged by strangers",
          "Ranked against your friends",
        ]}
      />
      <header className="px-5 pt-5 flex items-center justify-between">
        <Wordmark size={18} />
        <span className="t-label text-ink-2">Sneak peek · No. 001</span>
      </header>

      {(s.ref || rp) && (
        <div className="mx-5 mt-5 p-4 bg-ink text-bg">
          <div className="t-label text-flare">You&apos;ve been summoned</div>
          <p className="t-wide text-[17px] leading-[1.15] mt-1.5">
            {s.ref ?? "Your friend"}{" "}
            {rp ? <>scored as {rp.name}</> : <>just judged ten outfits</>} and
            thinks you can&apos;t keep up.
          </p>
        </div>
      )}

      <div className="px-5 mt-8">
        <div className="t-label text-flare">Coming soon</div>
        <h1 className="t-display text-[clamp(40px,13vw,56px)] mt-3">
          Getting
          <br />
          dressed
          <br />
          is now
          <br />a sport<span className="text-flare">.</span>
        </h1>
        <p className="t-critic text-[26px] leading-[1.1] mt-4">
          One fit a day. A critic with opinions. Your friends keeping score.
        </p>
        <p className="t-label text-ink-3 mt-4 leading-relaxed">
          A preview of the app · every person and score below is simulated
        </p>
      </div>

      <Panel
        n="01"
        title="One fit a day."
        body="Post today's outfit. The critic scores it in seconds on the SNOB Index, and every point comes with a reason."
      >
        <div className="bg-midnight text-[#eef3fb] grid grid-cols-[42%_1fr] min-h-[230px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img("f46")} alt="" className="w-full h-full object-cover" />
          <div className="p-4 flex flex-col">
            <div className="t-label text-flare">The critic</div>
            <Ring
              size={74}
              stroke={4}
              value={88}
              track="rgb(238 243 251 / 0.15)"
              className="mt-3"
            >
              <span className="t-cond text-[34px]">88</span>
            </Ring>
            <div className="t-wide text-[13px] uppercase mt-2">Sharp</div>
            <p className="t-critic text-[17px] leading-[1.1] mt-2">
              &ldquo;Ivory over black, swinging open on purpose. The pink bag is
              a little sweet, and you know it.&rdquo;
            </p>
          </div>
        </div>
      </Panel>

      <Panel
        n="02"
        title="Three opinions. Zero agreement."
        body="The critic scores you. Strangers vote on you. You rank your own fits. They rarely agree, and that's the game."
      >
        <div className="grid grid-cols-3 bg-surface">
          {[
            ["The critic", "86", "SNOB Index"],
            ["The crowd", "92%", "23 of 25 approved"],
            ["Your take", "#17", "of your 48 fits"],
          ].map(([k, n, d], i) => (
            <div key={k} className={`p-3.5 ${i ? "border-l border-line" : ""}`}>
              <div className="t-label text-ink-2">{k}</div>
              <div
                className={`t-cond text-[50px] leading-[0.85] mt-2 t-num ${i === 1 ? "text-flare" : ""}`}
              >
                {n}
              </div>
              <div className="t-label text-ink-3 mt-2" style={{ fontSize: 9 }}>
                {d}
              </div>
            </div>
          ))}
          <p className="col-span-3 border-t border-line px-3.5 py-3 t-critic text-[18px] leading-[1.15]">
            You thought it was fine. Chicago thought it was exceptional.
          </p>
        </div>
      </Panel>

      <Panel
        n="03"
        title="Weekly leagues."
        body="You and your friends. Your best three fits of the week count. Sunday at midnight decides it."
      >
        <div className="bg-surface">
          {[
            ["1", "Maya", "88.0"],
            ["2", "Priya", "86.0"],
            ["3", "You", "84.3"],
            ["4", "Jordan", "83.0"],
          ].map(([r, n, a]) => (
            <div
              key={n}
              className={`flex items-center gap-3 px-3.5 h-11 border-b border-line ${n === "You" ? "text-flare" : ""}`}
            >
              <span className="t-cond text-[22px] w-5">{r}</span>
              <span className="t-wide text-[14px] uppercase flex-1">{n}</span>
              <span className="t-cond text-[22px] t-num">{a}</span>
            </div>
          ))}
          <div className="px-3.5 py-3">
            <p className="t-wide text-[18px] leading-[1.1]">
              A <span className="text-flare">93</span> today takes 1st outright.
            </p>
            <p className="text-[13px] text-ink-2 mt-1">
              92 ties Maya on 88.0 and wins on the tiebreak. 87 passes Priya.
            </p>
          </div>
        </div>
      </Panel>

      <Panel
        n="04"
        title="The disagreement."
        body="When the critic and the crowd split, SNOB calls it. Robbed. Critical darling. The people's princess."
      >
        <div className="relative bg-flare text-midnight p-4 overflow-hidden min-h-[200px]">
          <div className="flex gap-6">
            <div>
              <div className="t-label">The critic</div>
              <div className="t-cond text-[64px] leading-[0.85] mt-1">62</div>
            </div>
            <div>
              <div className="t-label">The crowd</div>
              <div className="t-cond text-[64px] leading-[0.85] mt-1">94%</div>
            </div>
          </div>
          <div className="t-display text-[30px] mt-4">
            The people have spoken.
          </div>
          <p className="t-critic text-[18px] mt-1.5 max-w-[60%]">
            Apparently our critic needs to get out more.
          </p>
          <div className="absolute right-3 bottom-5">
            <Stamp text="Robbed" color="#070c1f" rotate={-14} size={0.9} />
          </div>
        </div>
      </Panel>

      <Panel
        n="05"
        title="Your player card."
        body="Every fit becomes a stat. Personal bests, streaks, divisions, and a recap every Sunday."
      >
        <div className="bg-ink text-bg p-4">
          <div className="flex items-center justify-between">
            <span className="t-wide text-[15px] uppercase">You · Chicago</span>
            <span className="t-label text-flare">Diamond II</span>
          </div>
          <svg
            viewBox="0 0 300 60"
            className="w-full h-[60px] mt-3"
            aria-hidden
          >
            <path
              d="M0 44 L20 40 L40 46 L60 34 L80 38 L100 28 L120 32 L140 22 L160 30 L180 18 L200 24 L220 14 L240 20 L260 9 L280 15 L300 6"
              fill="none"
              stroke="#ff5a2c"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
          </svg>
          <div className="grid grid-cols-3 mt-3 gap-3">
            {[
              ["30-day avg", "84.7"],
              ["Personal best", "96"],
              ["Approval", "71%"],
            ].map(([k, n]) => (
              <div key={k}>
                <div className="t-label opacity-60" style={{ fontSize: 9 }}>
                  {k}
                </div>
                <div className="t-cond text-[36px] leading-[0.85] mt-1 t-num">
                  {n}
                </div>
              </div>
            ))}
          </div>
        </div>
      </Panel>

      <BeforeYouGo rated={rated} onStart={onStart} />

      <footer className="px-5 pt-8 pb-[calc(env(safe-area-inset-bottom)+24px)] flex items-center justify-between bg-midnight text-[#eef3fb]">
        <span className="t-critic text-[17px]">Everybody&apos;s a critic.</span>
        <span className="t-label flex gap-4 opacity-70">
          <a href="/jury/privacy" className="underline underline-offset-2">
            Privacy
          </a>
          <a href="/credits" className="underline underline-offset-2">
            Credits
          </a>
        </span>
      </footer>
    </section>
  );
}

/** The hand-off: you've seen it, now earn your way in. */
function BeforeYouGo({
  rated,
  onStart,
}: {
  rated: number;
  onStart: () => void;
}) {
  return (
    <div
      data-theme="dark"
      className="relative grain bg-midnight text-ink px-5 pt-14 pb-2 mt-14"
    >
      <div className="t-label text-flare">Want in? First, a test</div>
      <h2 className="t-display text-[clamp(44px,14vw,60px)] mt-3">
        You&apos;ve
        <br />
        got
        <br />
        opinions<span className="text-flare">.</span>
      </h2>
      <p className="t-critic text-[30px] leading-[1.05] mt-3">
        We need ten of them.
      </p>
      <ol className="mt-7 space-y-3.5">
        {[
          [
            "01",
            "Ten real outfits.",
            "Rate each one from 0 to 100. Trust your gut.",
          ],
          [
            "02",
            "Judge the styling.",
            "Never the person wearing it. Bodies are off the table.",
          ],
          [
            "03",
            "Find out what kind of critic you are.",
            "Then see how SNOB scored every look, and get on the list.",
          ],
        ].map(([n, t, d]) => (
          <li key={n} className="flex gap-3">
            <span className="t-label text-flare pt-[3px]">{n}</span>
            <div>
              <div className="t-wide text-[14px] uppercase">{t}</div>
              <div className="text-[14px] text-ink-2 leading-snug">{d}</div>
            </div>
          </li>
        ))}
      </ol>
      <div className="mt-8">
        <BigButton onClick={onStart}>
          {rated
            ? `Resume · look ${Math.min(10, rated + 1)} of 10`
            : "Start judging →"}
        </BigButton>
        <p className="t-label text-ink-3 text-center mt-3.5">
          About two minutes · no signup to play
        </p>
      </div>
    </div>
  );
}

function Panel({
  n,
  title,
  body,
  children,
}: {
  n: string;
  title: string;
  body: string;
  children: ReactNode;
}) {
  return (
    <div className="px-5 mt-12">
      <div className="flex items-baseline gap-3">
        <span className="t-label text-flare">{n}</span>
        <h2 className="t-wide text-[22px] uppercase leading-[1.02] tracking-[-0.01em]">
          {title}
        </h2>
      </div>
      <p className="text-[14.5px] text-ink-2 mt-2 mb-4 leading-snug">{body}</p>
      {children}
    </div>
  );
}
