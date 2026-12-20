"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { useSnob } from "../store";
import { useUI } from "../ui";
import { getFit } from "../data/fits";
import { critique } from "../data/critic";
import { DEMO_DATE, fmtShort, hms, secondsToMidnight } from "../lib/time";
import { FRIENDS, NOT_POSTED, SEED_GROUPS, TICKER, TODAY_POSTS, ME_ID, person, type Post } from "../data/world";
import { liveVerdict, myStats, stakes, standings, firstName } from "../data/derive";
import { Avatar, Delta, FitImg, Frame, Label, ScoreNum, SectionHead, TierTag, Hair, toast } from "../components/Bits";
import { Ring, Stamp, Wordmark } from "../components/Brand";
import { IBookmark, IChevron, IGavel, IShare } from "../components/Icons";
import { haptic, tap } from "../lib/feedback";

export function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

export default function Today({ active }: { active: boolean }) {
  const sub = useSnob((s) => s.submission);
  return (
    <div className="absolute inset-0 overflow-y-auto overscroll-contain no-scrollbar" style={{ paddingTop: "var(--sat)", paddingBottom: "calc(var(--sab) + 96px)" }}>
      <TopBar />
      <Ticker />
      <RecapBanner />
      {sub ? <Posted active={active} /> : <PrePost />}
      <FriendsFeed locked={!sub} />
      <Footer />
    </div>
  );
}

function TopBar() {
  return (
    <div className="flex items-center justify-between px-5 h-[50px]">
      <Wordmark size={15} />
      <div className="flex items-center gap-3">
        <span className="t-label text-ink-2">19°F · Chicago</span>
      </div>
    </div>
  );
}

export function Ticker({ items = TICKER }: { items?: string[] }) {
  const row = (
    <div className="flex shrink-0 items-center">
      {items.map((t, i) => (
        <span key={i} className="flex items-center t-label text-ink-2 whitespace-nowrap px-4">
          <span className={`inline-block w-[7px] h-[7px] rounded-full mr-3 ${i === 0 ? "bg-flare live-dot" : "border-[1.5px] border-ink-3"}`} />
          {t}
        </span>
      ))}
    </div>
  );
  return (
    <div className="relative overflow-hidden h-8 border-y border-line flex items-center" aria-label="Live updates">
      <div className="flex marquee w-max">
        {row}
        {row}
      </div>
    </div>
  );
}

function RecapBanner() {
  const seen = useSnob((s) => s.recapSeen);
  const ui = useUI();
  if (seen) return null;
  return (
    <button
      onClick={() => {
        tap();
        ui.open("recap");
      }}
      className="tap w-full flex items-center justify-between gap-3 px-5 py-3 bg-ink text-bg text-left"
    >
      <span className="flex items-center gap-3">
        <span className="t-label text-flare">Week 50</span>
        <span className="t-wide text-[12.5px] uppercase tracking-[0.03em]">Your recap is in. You won something.</span>
      </span>
      <IChevron size={16} />
    </button>
  );
}

/* ───────────────────────── Before posting ───────────────────────── */

function PrePost() {
  const ui = useUI();
  const now = useNow(1000);
  void now;
  const left = secondsToMidnight();
  const chat = SEED_GROUPS[0];
  const ladder = stakes(chat, null);
  const need = ladder[0];
  const rows = standings(chat, null);
  const myRow = rows.find((r) => r.pid === ME_ID)!;
  const leader = rows[0];
  const posted = TODAY_POSTS;

  return (
    <section className="pt-6">
      <div className="px-5">
        <Label>
          {fmtShort(DEMO_DATE)} · Week 51 · Day 6 of 7
        </Label>
        <h1 className="t-display mt-3" style={{ fontSize: "min(10.2cqw, 42px)" }}>
          You haven&apos;t
          <br />
          been judged
          <br />
          today<span className="text-flare">.</span>
        </h1>
      </div>

      {/* Viewfinder: friends' fits, blurred until you post */}
      <button
        onClick={() => {
          haptic(12);
          ui.open("capture");
        }}
        className="tap relative block w-[calc(100%-40px)] mx-5 mt-6 aspect-[4/4.6] overflow-hidden bg-midnight text-left group"
        aria-label="Shoot today's fit"
      >
        <div className="absolute inset-0 grid grid-cols-3 grid-rows-2 gap-[2px] scale-[1.12]" aria-hidden>
          {posted.slice(0, 6).map((p) => (
            <FitImg key={p.id} fit={p.fitId} thumb className="w-full h-full blur-[14px] saturate-[0.85]" />
          ))}
        </div>
        <div className="absolute inset-0 bg-[rgb(7_12_31/0.42)]" />
        <Brackets />
        <div className="absolute left-5 top-5 right-5 flex justify-between text-[#eef3fb]">
          <span className="t-label">{posted.length} friends posted</span>
          <span className="t-label flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-flare live-dot" /> Live
          </span>
        </div>
        <div className="absolute inset-0 grid place-items-center">
          <div className="flex flex-col items-center">
            <motion.div whileHover={{ scale: 1.04 }} className="relative w-[104px] h-[104px] grid place-items-center">
              <motion.div
                className="absolute inset-0 rounded-full"
                style={{ border: "4px solid var(--flare)" }}
                animate={{ scale: [1, 1.1, 1], opacity: [1, 0.4, 1] }}
                transition={{ repeat: Infinity, duration: 2.4, ease: "easeInOut" }}
              />
              <div className="w-[76px] h-[76px] rounded-full bg-[#eef3fb]" />
            </motion.div>
            <div className="t-wide text-[13px] uppercase tracking-[0.1em] text-[#eef3fb] mt-5">Shoot your fit</div>
            <div className="text-[13px] text-[#eef3fb]/65 mt-1.5">Post yours to see theirs.</div>
          </div>
        </div>
        <div className="absolute left-5 bottom-5 right-5 flex justify-between items-end text-[#eef3fb]">
          <div>
            <div className="t-label opacity-60">Fits close in</div>
            <div className="t-cond text-[28px] mt-1">{hms(left)}</div>
          </div>
          <div className="t-label opacity-60 text-right">
            1 official fit
            <br />
            per day
          </div>
        </div>
      </button>

      {/* The stakes — a reason to play today */}
      <div className="px-5 mt-8">
        <Label className="mb-3 flex items-center gap-2">
          <span className="inline-block w-2 h-2 rounded-full" style={{ background: chat.color }} /> {chat.name} · Week 51
        </Label>
        {need ? (
          <>
            <p className="t-wide text-[26px] leading-[1.02] tracking-[-0.02em]">
              A <span className="t-cond text-[40px] text-flare align-[-3px]">{need.score}</span> today takes {ordinal(need.rank)}
              {need.tieWith ? " on the tiebreak" : need.rank === 1 ? " outright" : ""}.
            </p>
            {ladder.length > 1 && (
              <ul className="mt-3 border-t border-line">
                {ladder.slice(1, 4).map((r) => {
                  const rival = rows.filter((x) => x.pid !== ME_ID)[r.rank - 1];
                  return (
                    <li key={r.score} className="flex items-baseline gap-3 py-2 border-b border-line">
                      <span className="t-cond text-[22px] w-8 shrink-0">{r.score}</span>
                      <span className="text-[13.5px] leading-snug text-ink-2">
                        {r.tieWith ? (
                          <>
                            Ties {r.tieWith} on {r.avg.toFixed(1)}. You&apos;d take {ordinal(r.rank)} on the tiebreak (best single fit).
                          </>
                        ) : (
                          <>
                            Passes {rival ? firstName(rival.pid, "you") : "the field"} for {ordinal(r.rank)}
                            {r.rank === 1 ? " outright" : ""}.
                          </>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        ) : (
          <p className="t-wide text-[24px] leading-[1.05]">Post anything and you stay in it.</p>
        )}
        <p className="text-ink-2 text-[14.5px] mt-2 leading-snug">
          You&apos;re {ordinal(myRow.rank)} on {myRow.avg.toFixed(1)}. {firstName(leader.pid, "You")} leads on {leader.avg.toFixed(1)}. The week closes tomorrow at midnight.
        </p>
        <div className="mt-4 flex gap-[3px]">
          {rows.slice(0, 7).map((r) => (
            <div key={r.pid} className="flex-1 min-w-0">
              <div className={`h-[3px] ${r.pid === ME_ID ? "bg-flare" : "bg-ink-4"}`} />
              <div className={`t-cond text-[15px] mt-1.5 leading-none ${r.pid === ME_ID ? "text-flare" : "text-ink-2"}`}>{r.rank}</div>
              <div className={`t-label mt-1 truncate ${r.pid === ME_ID ? "text-ink" : "text-ink-3"}`} style={{ fontSize: 8.5, letterSpacing: "0.04em" }}>
                {r.pid === ME_ID ? "You" : person(r.pid).name.split(" ")[0]}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Who's posted */}
      <div className="mt-9">
        <div className="px-5 flex items-baseline justify-between mb-3">
          <Label>Friends today</Label>
          <span className="t-label text-ink-3">
            {posted.length}/{posted.length + NOT_POSTED.length}
          </span>
        </div>
        <div className="flex gap-3 overflow-x-auto no-scrollbar px-5 pb-1">
          {posted.map((p) => (
            <button
              key={p.id}
              onClick={() => toast("Post yours first. Those are the rules.")}
              className="tap shrink-0 w-[74px] text-left"
            >
              <Frame fit={p.fitId} className="w-[74px] h-[96px]">
                <FitImg fit={p.fitId} thumb className="w-full h-full blur-[9px] scale-110" />
                <div className="absolute inset-0 bg-[rgb(7_12_31/0.2)]" />
                <span className="absolute left-1.5 bottom-1.5 t-label text-[#eef3fb]" style={{ fontSize: 9 }}>
                  ??
                </span>
              </Frame>
              <div className="text-[12.5px] font-semibold mt-1.5 truncate">{person(p.personId).name.split(" ")[0]}</div>
              <div className="t-label text-ink-3" style={{ fontSize: 9 }}>
                {p.time}
              </div>
            </button>
          ))}
          {NOT_POSTED.map((pid) => (
            <div key={pid} className="shrink-0 w-[74px]">
              <div className="w-[74px] h-[96px] grid place-items-center" style={{ border: "1.5px dashed var(--ink-4)" }}>
                <span className="t-label text-ink-3">—</span>
              </div>
              <div className="text-[12.5px] font-semibold mt-1.5 truncate text-ink-2">{person(pid).name.split(" ")[0]}</div>
              <div className="t-label text-ink-3" style={{ fontSize: 9 }}>
                Not yet
              </div>
            </div>
          ))}
        </div>
      </div>

      <CityPulse />
    </section>
  );
}

function Brackets() {
  const b = "absolute w-7 h-7 border-[#eef3fb]";
  return (
    <div className="absolute inset-4 pointer-events-none" aria-hidden>
      <span className={`${b} left-0 top-0 border-l-2 border-t-2`} />
      <span className={`${b} right-0 top-0 border-r-2 border-t-2`} />
      <span className={`${b} left-0 bottom-0 border-l-2 border-b-2`} />
      <span className={`${b} right-0 bottom-0 border-r-2 border-b-2`} />
    </div>
  );
}

function CityPulse() {
  return (
    <div className="mx-5 mt-10 pt-5 border-t border-line grid grid-cols-3">
      {[
        ["2,318", "Fits in Chicago today"],
        ["71", "City average"],
        ["97", "Today's high · West Loop"],
      ].map(([v, k], i) => (
        <div key={k} className={i ? "pl-4 border-l border-line" : ""}>
          <div className="t-cond text-[30px]">{v}</div>
          <div className="t-label text-ink-3 mt-1.5 leading-snug" style={{ fontSize: 9.5 }}>
            {k}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ───────────────────────── After posting ───────────────────────── */

function Posted({ active }: { active: boolean }) {
  const sub = useSnob((s) => s.submission)!;
  const ui = useUI();
  const now = useNow(active ? 1500 : 10000);
  const fit = getFit(sub.fitId);
  const c = critique(fit, sub.score, sub.intensity, fit.id);
  const st = useMemo(() => myStats(null), []);
  const v = liveVerdict(sub, now);
  const chat = SEED_GROUPS[0];
  const rows = standings(chat, sub);
  const me = rows.find((r) => r.pid === ME_ID)!;
  const diff = Math.round((sub.score - st.avg30) * 10) / 10;
  const cityPct = Math.max(1, Math.round(100 - (100 / (1 + Math.exp(-(sub.score - 71) / 7))) ));
  const time = new Date(sub.committedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const appeal = sub.appeal;

  return (
    <section className="pt-6">
      <div className="px-5 flex items-center justify-between">
        <Label>
          Official fit · {fmtShort(DEMO_DATE)} · {time}
        </Label>
        <TierTag score={sub.score} />
      </div>
      <button onClick={() => ui.open("result")} className="tap relative block w-full mt-4 aspect-[4/5] bg-midnight overflow-hidden text-left" aria-label="Open full result">
        <FitImg fit={fit} className="absolute inset-0 w-full h-full" eager />
        <div className="absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-[rgb(7_12_31/0.88)] to-transparent" />
        <div className="absolute left-5 bottom-4 right-5 flex items-end justify-between text-[#eef3fb]">
          <div className="flex items-end gap-3">
            <span className="t-cond leading-[0.74]" style={{ fontSize: 132, color: sub.score >= 90 ? "var(--flare)" : "#eef3fb" }}>
              {sub.score}
            </span>
            <div className="pb-2">
              <div className="t-label opacity-70">/100</div>
              <div className="t-wide text-[15px] uppercase mt-1">{c.tier.name}</div>
              {appeal?.status === "done" && appeal.originalScore !== sub.score && <div className="t-label text-flare mt-1">Amended on appeal</div>}
            </div>
          </div>
          <span className="t-label opacity-70 pb-2 flex items-center gap-1">
            Breakdown <IChevron size={13} />
          </span>
        </div>
      </button>

      <blockquote className="px-5 mt-6">
        <p className="t-critic text-[27px] leading-[1.08]">“{c.headline}”</p>
        <footer className="t-label text-ink-3 mt-3">SNOB · {sub.intensity}</footer>
      </blockquote>

      <div className="mx-5 mt-7 grid grid-cols-3 border-y border-line">
        <div className="py-4 pr-3">
          <div className="t-cond text-[30px] flex items-center gap-1">
            {diff > 0 ? "+" : ""}
            {diff.toFixed(1)}
          </div>
          <div className="t-label text-ink-3 mt-1.5" style={{ fontSize: 9.5 }}>
            vs your 30-day
          </div>
        </div>
        <div className="py-4 px-3 border-l border-line">
          <div className="t-cond text-[30px] flex items-baseline gap-2">
            {ordinal(me.rank)}
            <Delta v={me.prevRank - me.rank} className="text-[13px]" />
          </div>
          <div className="t-label text-ink-3 mt-1.5 truncate" style={{ fontSize: 9.5 }}>
            {chat.name}
          </div>
        </div>
        <div className="py-4 pl-3 border-l border-line">
          <div className="t-cond text-[30px]">Top {cityPct}%</div>
          <div className="t-label text-ink-3 mt-1.5" style={{ fontSize: 9.5 }}>
            Chicago today
          </div>
        </div>
      </div>

      {/* The people's verdict — live, simulated */}
      <div className="px-5 mt-6">
        <div className="flex items-baseline justify-between">
          <Label>The people · live</Label>
          <span className="t-label text-ink-3">
            {v.votes} anonymous votes
          </span>
        </div>
        <div className="flex items-end gap-4 mt-3">
          <span className="t-cond text-[52px] leading-[0.8]">{v.approval}%</span>
          <div className="flex-1 pb-1">
            <div className="h-[6px] bg-ink-4 relative overflow-hidden">
              <motion.div className="absolute inset-y-0 left-0 bg-ink" animate={{ width: `${v.approval}%` }} transition={{ type: "spring", stiffness: 80, damping: 18 }} />
            </div>
            <div className="t-label text-ink-3 mt-2">approve · votes still coming in</div>
          </div>
        </div>
        <div className="text-[13.5px] text-ink-2 mt-3">
          You called <b className="text-ink">{sub.prediction}</b>.{" "}
          {Math.abs(sub.prediction - sub.score) <= 1 ? "Called it. Insufferable." : `Off by ${Math.abs(sub.prediction - sub.score)}.`}
        </div>
        <div className="grid grid-cols-2 gap-2.5 mt-5">
          <button
            onClick={() => (appeal ? ui.open("result") : ui.open("appeal"))}
            className="tap h-12 rounded-full t-wide text-[12px] uppercase tracking-[0.06em] flex items-center justify-center gap-2 shadow-[inset_0_0_0_1.5px_var(--ink)]"
          >
            <IGavel size={17} /> {appeal ? (appeal.status === "done" ? "Verdict in" : "Appeal pending") : "Appeal"}
          </button>
          <button onClick={() => ui.open("share")} className="tap h-12 rounded-full bg-ink text-bg t-wide text-[12px] uppercase tracking-[0.06em] flex items-center justify-center gap-2">
            <IShare size={17} /> Share
          </button>
        </div>
      </div>

      <StandingsSnapshot />
      <Podium />
    </section>
  );
}

function StandingsSnapshot() {
  const sub = useSnob((s) => s.submission);
  const set = useSnob((s) => s.set);
  const name = useSnob((s) => s.name);
  const chat = SEED_GROUPS[0];
  const rows = standings(chat, sub).slice(0, 4);
  return (
    <div className="mt-12">
      <SectionHead
        kicker="Week 51 · provisional"
        title={chat.name}
        action={
          <button onClick={() => set({ tab: "ranks", activeGroupId: chat.id })} className="tap t-label text-ink-2 flex items-center gap-1">
            Full table <IChevron size={12} />
          </button>
        }
      />
      <div className="px-5">
        {rows.map((r) => (
          <div key={r.pid} className={`flex items-center gap-3 py-2.5 border-t border-line ${r.pid === ME_ID ? "" : ""}`}>
            <span className="t-cond text-[22px] w-6">{r.rank}</span>
            <span className="w-7">
              <Delta v={r.prevRank - r.rank} className="text-[11px]" />
            </span>
            <Avatar fitId={r.postedToday && r.pid !== ME_ID ? TODAY_POSTS.find((p) => p.personId === r.pid)?.fitId ?? avatarFor(r.pid) : avatarFor(r.pid, sub?.fitId)} size={30} />
            <span className={`flex-1 text-[14.5px] ${r.pid === ME_ID ? "font-bold" : "font-medium"}`}>{r.pid === ME_ID ? `${name} (you)` : person(r.pid).name}</span>
            <span className="t-label text-ink-3 mr-2">{r.top.join(" · ")}</span>
            <span className={`t-cond text-[22px] ${r.pid === ME_ID ? "text-flare" : ""}`}>{r.avg.toFixed(1)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function avatarFor(pid: string, myFit?: string) {
  if (pid === ME_ID && myFit) return myFit;
  const p = TODAY_POSTS.find((x) => x.personId === pid);
  return p?.fitId ?? (pid === ME_ID ? TODAY_POSTS[0].fitId : TODAY_POSTS[(pid.length * 3) % TODAY_POSTS.length].fitId);
}

function Podium() {
  const sub = useSnob((s) => s.submission)!;
  const name = useSnob((s) => s.name);
  const ui = useUI();
  const all = [...TODAY_POSTS.map((p) => ({ pid: p.personId, score: p.score, fitId: p.fitId })), { pid: ME_ID, score: sub.score, fitId: sub.fitId }].sort((a, b) => b.score - a.score);
  const top = all.slice(0, 3);
  const myPlace = all.findIndex((x) => x.pid === ME_ID) + 1;
  const order = [top[1], top[0], top[2]];
  return (
    <div className="mt-12 px-5">
      <div className="flex items-end justify-between mb-4">
        <div>
          <Label className="mb-1.5">Today among friends</Label>
          <h3 className="t-wide text-[19px] uppercase leading-none">The podium</h3>
        </div>
        <span className="t-label text-ink-2">You: {ordinal(myPlace)} of {all.length}</span>
      </div>
      <div className="grid grid-cols-3 gap-2 items-end">
        {order.map((p, i) => {
          if (!p) return <div key={i} />;
          const place = i === 1 ? 1 : i === 0 ? 2 : 3;
          return (
            <button
              key={p.pid}
              onClick={() => ui.showFit({ fitId: p.fitId, score: p.score, personId: p.pid, date: DEMO_DATE })}
              className="tap text-left"
            >
              <Frame fit={p.fitId} className={`w-full ${place === 1 ? "aspect-[3/4.6]" : "aspect-[3/4]"}`}>
                <FitImg fit={p.fitId} thumb className="w-full h-full" />
                <span className="absolute left-2 top-1.5 t-cond text-[34px] text-[#eef3fb] drop-shadow">{place}</span>
              </Frame>
              <div className="flex items-baseline justify-between mt-2">
                <span className="text-[12.5px] font-semibold truncate">{p.pid === ME_ID ? name : person(p.pid).name.split(" ")[0]}</span>
                <ScoreNum score={p.score} size={22} />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ───────────────────────── Friends feed ───────────────────────── */

function FriendsFeed({ locked }: { locked: boolean }) {
  if (locked) return null;
  return (
    <section className="mt-14">
      <div className="px-5 mb-5 flex items-end justify-between">
        <div>
          <Label className="mb-1.5">Unlocked · {TODAY_POSTS.length} fits</Label>
          <h3 className="t-wide text-[19px] uppercase leading-none">Friends today</h3>
        </div>
        <span className="t-label text-ink-3">{NOT_POSTED.map((p) => person(p).name.split(" ")[0]).join(", ")}: missing</span>
      </div>
      <div className="flex flex-col gap-12">
        {[...TODAY_POSTS].reverse().map((p, i) => (
          <FeedPost key={p.id} post={p} variant={i} />
        ))}
      </div>
    </section>
  );
}

function FeedPost({ post, variant }: { post: Post; variant: number }) {
  const ui = useUI();
  const respects = useSnob((s) => s.respects);
  const toggleRespect = useSnob((s) => s.toggleRespect);
  const saved = useSnob((s) => s.saved);
  const toggleSave = useSnob((s) => s.toggleSave);
  const [burst, setBurst] = useState(0);
  const p = person(post.personId);
  const fit = getFit(post.fitId);
  const c = critique(fit, post.score, "honest", post.id, variant);
  const on = !!respects[post.id];
  const isSaved = saved.includes(post.fitId);
  const respect = () => {
    if (!on) toggleRespect(post.id);
    setBurst((b) => b + 1);
    haptic([8, 30, 8]);
  };
  return (
    <article>
      <div className="flex items-center gap-3 px-5 mb-3">
        <Avatar fitId={post.fitId} size={36} ring={post.score >= 90 ? "var(--flare)" : undefined} />
        <div className="flex-1 min-w-0">
          <div className="text-[15px] font-semibold leading-tight">{p.name}</div>
          <div className="t-label text-ink-3 mt-0.5">
            {p.hood} · {post.time} AM
          </div>
        </div>
        <div className="flex flex-col items-end">
          <ScoreNum score={post.score} size={38} />
        </div>
      </div>
      <div
        className="relative aspect-[4/5] bg-bg-2 overflow-hidden cursor-pointer"
        onDoubleClick={respect}
        onClick={(e) => {
          if (e.detail === 1) setTimeout(() => undefined, 0);
        }}
      >
        <FitImg fit={fit} className="absolute inset-0 w-full h-full" />
        <button
          onClick={() => ui.showFit({ fitId: post.fitId, score: post.score, personId: post.personId, date: post.date, approval: post.approval, intensity: "honest", seed: post.id, variant })}
          className="absolute right-3 bottom-3 t-label px-2.5 py-1.5 bg-[rgb(7_12_31/0.72)] text-[#eef3fb] backdrop-blur"
        >
          Full review
        </button>
        <AnimatePresence>
          {burst > 0 && (
            <motion.div
              key={burst}
              className="absolute inset-0 grid place-items-center pointer-events-none"
              initial={{ opacity: 0, scale: 1.6 }}
              animate={{ opacity: [0, 1, 1, 0], scale: [1.6, 1, 1, 1] }}
              transition={{ duration: 1.1, times: [0, 0.18, 0.75, 1] }}
            >
              <Stamp text="Respect" color="#eef3fb" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div className="px-5 mt-4">
        <p className="t-critic text-[20px] leading-[1.12]">“{c.headline}”</p>
        <div className="flex items-center gap-4 mt-4 whitespace-nowrap">
          <button
            onClick={() => {
              toggleRespect(post.id);
              if (!on) setBurst((b) => b + 1);
              tap();
            }}
            className={`tap t-label flex items-center gap-2 ${on ? "text-flare" : "text-ink-2"}`}
            aria-pressed={on}
          >
            <span className={`inline-block w-[9px] h-[9px] rounded-full ${on ? "bg-flare" : "border-[1.5px] border-ink-3"}`} />
            Respect · {post.respects + (on ? 1 : 0)}
          </button>
          <button onClick={() => ui.showH2H(post.personId)} className="tap t-label text-ink-2">
            Head to head
          </button>
          <span className="t-label text-ink-3">{post.approval}% public</span>
          <button onClick={() => toggleSave(post.fitId)} className="tap ml-auto text-ink-2" aria-label={isSaved ? "Unsave" : "Save fit"}>
            <IBookmark size={19} filled={isSaved} />
          </button>
        </div>
      </div>
    </article>
  );
}

function Footer() {
  return (
    <div className="px-5 mt-16 pb-4">
      <Hair className="mb-4" />
      <div className="t-label text-ink-3 leading-relaxed">
        SNOB concept prototype · People, scores and votes are simulated. We rate fits, not faces — every photo is cropped collar-down.
      </div>
    </div>
  );
}

export function ordinal(n: number) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

export { FeedPost };
void FRIENDS;
void Ring;
