"use client";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useMemo, useRef, useState, type ReactNode, type SVGProps } from "react";
import { useSnob } from "../store";
import { useUI } from "../ui";
import { getFit } from "../data/fits";
import { critique } from "../data/critic";
import { DEMO_DATE, WEEK_NO, fmtShort, hms, secondsToMidnight } from "../lib/time";
import { NOT_POSTED, SEED_GROUPS, TICKER, TODAY_POSTS, ME_ID, dayIndex, person, type Post } from "../data/world";
import { liveVerdict, myStats, stakes, standings, firstName } from "../data/derive";
import { Avatar, Delta, FitImg, Frame, TierTag, toast, useCountUp } from "../components/Bits";
import { Ring, Wordmark } from "../components/Brand";
import { IBookmark, IGavel, ILock } from "../components/Icons";
import { Screen } from "../apple/Screen";
import { Button, Group, IconTile, Row } from "../apple/Controls";
import { SCamera, SChevronRight, SFlame, SShare, SStar } from "../apple/Symbols";
import { springs } from "../apple/motion";
import { haptic, tap } from "../lib/feedback";

export function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

/* ───────────────────────── Small local helpers ───────────────────────── */

/** "SAT 19 DEC" → "Sat 19 Dec" */
const titleCase = (s: string) => s.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const DAY_LABEL = titleCase(fmtShort(DEMO_DATE));
/** Text that sits on photography (light, regardless of theme). */
const ON_PHOTO = "text-[#eef3fb]";
const firstOf = (pid: string) => person(pid).name.split(" ")[0];

type SymbolProps = SVGProps<SVGSVGElement> & { size?: number };

const StarFilled = (p: SymbolProps) => <SStar {...p} filled />;

/** Head to head: two arrows passing each other (SF "arrow.left.arrow.right"). */
const SVersus = ({ size = 24, ...p }: SymbolProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden {...p}>
    <path d="M7.5 4L4 7.5 7.5 11M4 7.5h13.5M16.5 13l3.5 3.5-3.5 3.5M20 16.5H6.5" />
  </svg>
);

/** A static live indicator. No pulsing: a dot is enough. */
const LiveDot = ({ className = "" }: { className?: string }) => <span className={`inline-block w-2 h-2 rounded-full bg-tint shrink-0 ${className}`} aria-hidden />;

function SectionHeader({ title, kicker, detail }: { title: ReactNode; kicker?: ReactNode; detail?: ReactNode }) {
  return (
    <div className="px-5 pb-2.5 flex items-end justify-between gap-4">
      <div className="min-w-0">
        {kicker && <div className="t-footnote font-semibold text-label-2 mb-0.5">{kicker}</div>}
        <h2 className="t-title-2 text-label">{title}</h2>
      </div>
      {detail != null && <div className="t-footnote text-label-2 text-right shrink-0 pb-[3px] t-num">{detail}</div>}
    </div>
  );
}

/* ───────────────────────── Screen ───────────────────────── */

export default function Today({ active }: { active: boolean }) {
  const sub = useSnob((s) => s.submission);
  return (
    <Screen
      title="Today"
      tabId="today"
      leading={
        <span className="pl-2 h-11 flex items-center">
          <Wordmark size={11} />
        </span>
      }
      eyebrow={`${DAY_LABEL} · Week ${WEEK_NO}, day ${dayIndex(DEMO_DATE) + 1} of 7`}
      subtitle="19°F · Chicago"
    >
      <div className="flex flex-col gap-8 pt-1">
        <RecapRow />
        {sub ? <Posted active={active} /> : <PrePost />}
        <FriendsFeed locked={!sub} />
        <LiveInChicago />
        <Footer />
      </div>
    </Screen>
  );
}

/**
 * Live updates, calmly: a row of small cards the user scrolls, instead of a
 * marquee that never stops moving. Fixed width so the next card peeks in and
 * the row reads as scrollable. An item that starts with "LIVE · " gets the
 * live dot in place of the shouted prefix.
 */
export function Ticker({ items = TICKER }: { items?: string[] }) {
  return (
    <div className="flex items-stretch gap-2.5 overflow-x-auto no-scrollbar overscroll-x-contain px-4 snap-x snap-mandatory scroll-px-4" role="list" aria-label="Live updates">
      {items.map((t, i) => {
        const live = /^LIVE\s·\s/.test(t);
        return (
          <div key={i} role="listitem" className="snap-start shrink-0 w-[232px] rounded-[18px] bg-card px-4 py-3 flex items-start gap-2 t-subhead text-label text-pretty">
            {live && <LiveDot className="mt-[7px]" />}
            {live && <span className="sr-only">Live: </span>}
            <span>{t.replace(/^LIVE\s·\s/, "")}</span>
          </div>
        );
      })}
    </div>
  );
}

function RecapRow() {
  const seen = useSnob((s) => s.recapSeen);
  const ui = useUI();
  if (seen) return null;
  return (
    <Group>
      <Row
        leading={<IconTile icon={StarFilled} color="var(--tint)" fg="var(--on-tint)" />}
        title={<span className="font-semibold">Your Week {WEEK_NO - 1} recap is in</span>}
        subtitle="You won something."
        chevron
        last
        onPress={() => ui.open("recap")}
        ariaLabel={`Open your Week ${WEEK_NO - 1} recap. You won something.`}
      />
    </Group>
  );
}

/* ───────────────────────── Before posting ───────────────────────── */

/** Ticks on its own so the rest of the screen doesn't re-render every second. */
function Countdown({ className = "" }: { className?: string }) {
  const now = useNow(1000);
  void now;
  const left = secondsToMidnight();
  return (
    <span role="timer" className={className}>
      {hms(left)}
    </span>
  );
}

function PrePost() {
  const ui = useUI();
  const chat = SEED_GROUPS[0];
  const { ladder, rows } = useMemo(() => ({ ladder: stakes(chat, null), rows: standings(chat, null) }), [chat]);
  const need = ladder[0];
  const myRow = rows.find((r) => r.pid === ME_ID)!;
  const leader = rows[0];
  const posted = TODAY_POSTS;
  const others = rows.filter((x) => x.pid !== ME_ID);

  return (
    <>
      {/* The one thing to do today */}
      <section className="px-4">
        <div className="px-1">
          <h2 className="t-title-1 text-label text-balance">
            You haven&rsquo;t been judged today<span className="text-tint">.</span>
          </h2>
          <p className="t-body text-label-2 mt-1">Post yours to see theirs.</p>
        </div>

        {/* Friends' fits, blurred until you post */}
        <div className={`relative mt-4 aspect-[4/3] rounded-[22px] overflow-hidden bg-midnight ${ON_PHOTO}`}>
          <div className="absolute inset-0 grid grid-cols-3 grid-rows-2 gap-[2px] scale-[1.15]" aria-hidden>
            {posted.slice(0, 6).map((p) => (
              <FitImg key={p.id} fit={p.fitId} thumb alt="" className="w-full h-full blur-[16px] saturate-[0.85]" />
            ))}
          </div>
          <div className="absolute inset-0 bg-[rgb(7_12_31/0.46)]" aria-hidden />
          <div className="absolute inset-x-0 top-0 px-4 pt-3.5 flex items-center justify-between">
            <span className="t-footnote font-semibold t-num">{posted.length} friends posted</span>
            <span className="t-footnote font-semibold flex items-center gap-1.5">
              <LiveDot /> Live
            </span>
          </div>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pt-3">
            <span className="t-footnote font-semibold opacity-80">Fits close in</span>
            <Countdown className="t-score text-[56px] mt-1.5" />
            <span className="t-footnote opacity-80 mt-2.5">1 official fit per day</span>
          </div>
        </div>

        <Button className="w-full mt-4" icon={SCamera} onClick={() => ui.open("capture")}>
          Shoot today&rsquo;s fit
        </Button>
      </section>

      {/* The stakes: a reason to play today */}
      <section className="px-4">
        <div className="px-1 pb-2.5">
          <h2 className="t-title-2 text-label">What&rsquo;s at stake</h2>
          <div className="t-footnote text-label-2 mt-0.5 flex items-center gap-1.5">
            <span className="inline-block w-2 h-2 rounded-full" style={{ background: chat.color }} aria-hidden />
            {chat.name} · Week {WEEK_NO}
          </div>
        </div>
        <div className="rounded-[18px] bg-card overflow-hidden">
          {need ? (
            <>
              <div className="flex items-center gap-4 px-4 py-4">
                <span className="t-score text-[56px] text-tint-text shrink-0" aria-hidden>
                  {need.score}
                </span>
                <div className="min-w-0">
                  <div className="sr-only">
                    A {need.score} today takes {ordinal(need.rank)}
                    {need.tieWith ? " on the tiebreak" : need.rank === 1 ? " outright" : ""}.
                  </div>
                  <div className="t-headline text-label" aria-hidden>
                    Takes {ordinal(need.rank)}
                    {need.tieWith ? " on the tiebreak" : need.rank === 1 ? " outright" : ""}
                  </div>
                  <div className="t-footnote text-label-2 mt-0.5">Score it today. It&rsquo;s the lowest score that gets you there.</div>
                </div>
              </div>
              {ladder.slice(1, 4).map((r) => {
                const rival = others[r.rank - 1];
                return (
                  <div key={r.score} className="ml-4 pr-4 py-3 flex items-baseline gap-3 shadow-[inset_0_0.5px_0_var(--separator)]">
                    <span className="t-score text-[22px] w-9 shrink-0 text-label">{r.score}</span>
                    <span className="t-subhead text-label-2">
                      {r.tieWith ? (
                        <>
                          Ties {r.tieWith} on {r.avg.toFixed(1)}. You&rsquo;d take {ordinal(r.rank)} on the tiebreak (best single fit).
                        </>
                      ) : (
                        <>
                          Passes {rival ? firstName(rival.pid, "you") : "the field"} for {ordinal(r.rank)}
                          {r.rank === 1 ? " outright" : ""}.
                        </>
                      )}
                    </span>
                  </div>
                );
              })}
            </>
          ) : (
            <div className="px-4 py-4 t-headline text-label">Post anything and you stay in it.</div>
          )}

          {/* Where everyone stands right now */}
          <div className={`ml-4 pr-4 pt-3 pb-4 ${need ? "shadow-[inset_0_0.5px_0_var(--separator)]" : ""}`}>
            <div className="t-footnote font-semibold text-label-2 mb-2.5">This week so far</div>
            <ol className="flex gap-1.5">
              {rows.slice(0, 7).map((r) => {
                const me = r.pid === ME_ID;
                return (
                  <li key={r.pid} className="flex-1 min-w-0" aria-label={`${ordinal(r.rank)}: ${me ? "You" : firstOf(r.pid)}`}>
                    <div className={`h-1 rounded-full ${me ? "bg-tint" : "bg-fill-2"}`} />
                    <div className={`t-score text-[17px] mt-2 ${me ? "text-tint-text" : "text-label"}`}>{r.rank}</div>
                    <div className={`t-caption-2 mt-0.5 truncate ${me ? "text-label font-semibold" : "text-label-2"}`}>{me ? "You" : firstOf(r.pid)}</div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
        <p className="t-footnote text-label-2 px-4 pt-2">
          You&rsquo;re {ordinal(myRow.rank)} on {myRow.avg.toFixed(1)}. {leader.pid === ME_ID ? "You lead" : `${firstName(leader.pid, "You")} leads`} on {leader.avg.toFixed(1)}. The week
          closes tomorrow at midnight.
        </p>
      </section>
    </>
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
  const cityPct = Math.max(1, Math.round(100 - 100 / (1 + Math.exp(-(sub.score - 71) / 7))));
  const time = new Date(sub.committedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const appeal = sub.appeal;
  const amended = appeal?.status === "done" && appeal.originalScore !== sub.score;
  const hot = sub.score >= 90;
  const shown = Math.round(useCountUp(sub.score, 1100, [sub.score]));
  const off = Math.abs(sub.prediction - sub.score);

  return (
    <>
      {/* Your official fit and its score */}
      <section className="px-4">
        <div className="px-1 pb-2.5 flex items-center justify-between gap-3">
          <span className="t-footnote font-semibold text-label-2 truncate">
            Official fit · {DAY_LABEL} · {time}
          </span>
          <TierTag score={sub.score} className="shrink-0" />
        </div>
        <button
          onClick={() => {
            tap();
            ui.open("result");
          }}
          className="press relative block w-full aspect-[4/5] rounded-[22px] overflow-hidden bg-midnight text-left"
          style={{ backgroundColor: fit.palette?.[1] }}
          aria-label={`Your score: ${sub.score} out of 100, ${c.tier.name}${amended ? ", amended on appeal" : ""}. Open the full result`}
        >
          <FitImg fit={fit} className="absolute inset-0 w-full h-full" eager />
          <div className="absolute inset-x-0 bottom-0 h-[52%] bg-gradient-to-t from-[rgb(7_12_31/0.86)] via-[rgb(7_12_31/0.4)] to-transparent" aria-hidden />
          {amended && (
            <span className="absolute left-3 top-3 material-thin material-edge h-8 pl-2.5 pr-3 rounded-full t-footnote font-semibold text-label flex items-center gap-1.5">
              <IGavel size={15} /> Amended on appeal
            </span>
          )}
          <div className={`absolute left-4 right-4 bottom-4 flex items-end justify-between gap-3 ${ON_PHOTO}`}>
            <div className="flex items-center gap-3.5 min-w-0">
              <Ring size={96} stroke={5} value={sub.score} color="var(--tint)" track="rgb(238 243 251 / 0.24)">
                <span className="t-score text-[40px]" style={{ color: hot ? "var(--tint)" : undefined }}>
                  {shown}
                </span>
              </Ring>
              <div className="min-w-0">
                <div className="t-title-3">{c.tier.name}</div>
                <div className="t-footnote opacity-80">out of 100</div>
              </div>
            </div>
            <span className="material-thin material-edge shrink-0 h-8 pl-3 pr-2 rounded-full t-footnote font-semibold text-label flex items-center gap-0.5">
              Breakdown <SChevronRight size={14} />
            </span>
          </div>
        </button>

        <blockquote className="px-1 mt-5">
          <p className="t-critic text-[26px] leading-[1.1] text-label">&ldquo;{c.headline}&rdquo;</p>
          <footer className="t-footnote text-label-2 mt-2">SNOB, {cap(sub.intensity)}</footer>
        </blockquote>
      </section>

      {/* How it moved you */}
      <section className="px-4">
        <div className="rounded-[18px] bg-card grid grid-cols-3">
          <Stat value={`${diff > 0 ? "+" : ""}${diff.toFixed(1)}`} label="vs your 30-day" />
          <Stat
            value={
              <span className="flex items-baseline gap-1.5">
                {ordinal(me.rank)}
                <Delta v={me.prevRank - me.rank} className="t-footnote" />
              </span>
            }
            label={chat.name}
            divider
          />
          <Stat value={`Top ${cityPct}%`} label="Chicago today" divider />
        </div>
      </section>

      {/* The people's verdict: live, simulated */}
      <section className="px-4">
        <div className="px-1 pb-2.5 flex items-end justify-between gap-3">
          <h2 className="t-title-2 text-label">The people</h2>
          <span className="t-footnote text-label-2 t-num flex items-center gap-1.5 pb-[3px]">
            <LiveDot /> {v.votes} anonymous votes
          </span>
        </div>
        <div className="rounded-[18px] bg-card px-4 pt-4 pb-3.5">
          <div className="flex items-end gap-4">
            <span className="t-score text-[44px] text-label" aria-label={`${v.approval}% approve`}>
              {v.approval}%
            </span>
            <div className="flex-1 pb-1.5">
              <div className="h-1.5 rounded-full bg-fill-2 overflow-hidden" aria-hidden>
                <motion.div className="h-full rounded-full bg-label" initial={false} animate={{ width: `${v.approval}%` }} transition={springs.move} />
              </div>
              <div className="t-footnote text-label-2 mt-2">approve · votes still coming in</div>
            </div>
          </div>
          <p className="t-subhead text-label-2 mt-3.5 pt-3 shadow-[inset_0_0.5px_0_var(--separator)]">
            You called <b className="text-label font-semibold t-num">{sub.prediction}</b>. {off <= 1 ? "Called it. Insufferable." : `Off by ${off}.`}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 mt-4">
          <Button variant="gray" icon={IGavel} className="w-full" onClick={() => (appeal ? ui.open("result") : ui.open("appeal"))}>
            {appeal ? (appeal.status === "done" ? "Verdict in" : "Appeal pending") : "Appeal"}
          </Button>
          <Button variant="filled" icon={SShare} className="w-full" onClick={() => ui.open("share")}>
            Share
          </Button>
        </div>
      </section>

      <StandingsSnapshot />
      <Podium />
    </>
  );
}

function Stat({ value, label, divider }: { value: ReactNode; label: string; divider?: boolean }) {
  return (
    <div className={`min-w-0 px-3.5 py-3.5 ${divider ? "shadow-[inset_0.5px_0_0_var(--separator)]" : ""}`}>
      <div className="t-score text-[24px] text-label whitespace-nowrap">{value}</div>
      <div className="t-footnote text-label-2 mt-1 leading-snug line-clamp-2">{label}</div>
    </div>
  );
}

function StandingsSnapshot() {
  const sub = useSnob((s) => s.submission);
  const set = useSnob((s) => s.set);
  const name = useSnob((s) => s.name);
  const chat = SEED_GROUPS[0];
  const rows = standings(chat, sub).slice(0, 4);
  return (
    <section>
      <div className="px-5 pb-2.5 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="t-footnote font-semibold text-label-2 mb-0.5">Week {WEEK_NO} · provisional</div>
          <h2 className="t-title-2 text-label truncate">{chat.name}</h2>
        </div>
        <Button variant="plain" size="sm" className="-mr-3 shrink-0" onClick={() => set({ tab: "ranks", activeGroupId: chat.id })}>
          Full table
          <SChevronRight size={14} />
        </Button>
      </div>
      <div className="px-4">
        <div className="rounded-[18px] bg-card overflow-hidden">
          {rows.map((r, i) => {
            const mine = r.pid === ME_ID;
            return (
              <Row
                key={r.pid}
                last={i === rows.length - 1}
                leading={
                  <div className="flex items-center gap-2">
                    <span className="t-score text-[20px] w-5 text-center text-label">{r.rank}</span>
                    <span className="w-7">
                      <Delta v={r.prevRank - r.rank} className="t-caption-1" />
                    </span>
                    <Avatar fitId={r.postedToday && !mine ? TODAY_POSTS.find((p) => p.personId === r.pid)?.fitId ?? avatarFor(r.pid) : avatarFor(r.pid, sub?.fitId)} size={32} />
                  </div>
                }
                title={<span className={mine ? "font-semibold" : ""}>{mine ? `${name} (you)` : person(r.pid).name}</span>}
                subtitle={<span className="t-num">Best three: {r.top.join(" · ")}</span>}
                trailing={<span className={`t-score text-[22px] shrink-0 ${mine ? "text-tint-text" : "text-label"}`}>{r.avg.toFixed(1)}</span>}
              />
            );
          })}
        </div>
      </div>
    </section>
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
    <section>
      <SectionHeader kicker="Today among friends" title="The podium" detail={`You: ${ordinal(myPlace)} of ${all.length}`} />
      <div className="px-4 grid grid-cols-3 gap-2.5 items-end">
        {order.map((p, i) => {
          if (!p) return <div key={i} />;
          const place = i === 1 ? 1 : i === 0 ? 2 : 3;
          const who = p.pid === ME_ID ? name : firstOf(p.pid);
          return (
            <button
              key={p.pid}
              onClick={() => {
                tap();
                ui.showFit({ fitId: p.fitId, score: p.score, personId: p.pid, date: DEMO_DATE });
              }}
              className="press text-left"
              aria-label={`${ordinal(place)}: ${who}, ${p.score}`}
            >
              <Frame fit={p.fitId} className={`w-full rounded-[14px] ${place === 1 ? "aspect-[3/4.5]" : "aspect-[3/4]"}`}>
                <FitImg fit={p.fitId} thumb className="w-full h-full" />
                <span
                  className={`absolute left-2 top-2 min-w-[26px] h-[26px] px-1.5 rounded-full grid place-items-center t-score text-[15px] ${
                    place === 1 ? "bg-tint text-on-tint" : `bg-[rgb(7_12_31/0.6)] ${ON_PHOTO}`
                  }`}
                  aria-hidden
                >
                  {place}
                </span>
              </Frame>
              <div className="flex items-baseline justify-between gap-1 mt-2 px-0.5">
                <span className={`t-footnote truncate ${p.pid === ME_ID ? "font-bold text-label" : "font-semibold text-label"}`}>{who}</span>
                <span className={`t-score text-[20px] ${p.score >= 90 ? "text-tint-text" : "text-label"}`}>{p.score}</span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

/* ───────────────────────── Friends feed ───────────────────────── */

function FriendsFeed({ locked }: { locked: boolean }) {
  if (locked) return <LockedFeed />;
  return (
    <section>
      <SectionHeader kicker={`Unlocked · ${TODAY_POSTS.length} fits`} title="Friends today" detail={`Missing: ${NOT_POSTED.map(firstOf).join(", ")}`} />
      <div className="flex flex-col gap-4">
        {[...TODAY_POSTS].reverse().map((p, i) => (
          <FeedPost key={p.id} post={p} variant={i} />
        ))}
      </div>
    </section>
  );
}

/** Before you post: who has posted (blurred) and who hasn't, and how to unlock them. */
function LockedFeed() {
  const ui = useUI();
  const posted = TODAY_POSTS;
  return (
    <section>
      <SectionHeader title="Friends today" detail={`${posted.length} of ${posted.length + NOT_POSTED.length} posted`} />
      <div className="flex gap-3 overflow-x-auto no-scrollbar overscroll-x-contain px-4 pb-1 snap-x snap-proximity scroll-px-4" role="list">
        {posted.map((p) => (
          <div key={p.id} role="listitem" className="snap-start shrink-0 w-[76px]">
            <button onClick={() => toast("Post yours first. Those are the rules.")} className="press block w-full text-left" aria-label={`${firstOf(p.personId)} posted at ${p.time}. Hidden until you post`}>
              <Frame fit={p.fitId} className="w-[76px] h-[100px] rounded-[14px]">
                <FitImg fit={p.fitId} thumb alt="" className="w-full h-full blur-[9px] scale-110" />
                <div className={`absolute inset-0 bg-[rgb(7_12_31/0.28)] grid place-items-center ${ON_PHOTO}`}>
                  <ILock size={18} />
                </div>
              </Frame>
              <div className="t-footnote font-semibold text-label mt-1.5 truncate">{firstOf(p.personId)}</div>
              <div className="t-caption-1 text-label-2 t-num">{p.time}</div>
            </button>
          </div>
        ))}
        {NOT_POSTED.map((pid) => (
          <div key={pid} role="listitem" className="snap-start shrink-0 w-[76px]" aria-label={`${firstOf(pid)} hasn't posted yet`}>
            <div className="w-[76px] h-[100px] rounded-[14px] grid place-items-center border-[1.5px] border-dashed border-label-4">
              <span className="t-footnote text-label-3" aria-hidden>
                —
              </span>
            </div>
            <div className="t-footnote font-semibold text-label-2 mt-1.5 truncate">{firstOf(pid)}</div>
            <div className="t-caption-1 text-label-2">Not yet</div>
          </div>
        ))}
      </div>

      <div className="px-4 mt-4">
        <div className="rounded-[18px] bg-card p-4 flex items-start gap-3.5">
          <span className="w-10 h-10 rounded-full bg-fill grid place-items-center text-label shrink-0" aria-hidden>
            <ILock size={20} />
          </span>
          <div className="flex-1 min-w-0">
            <div className="t-headline text-label">Their fits are locked</div>
            <p className="t-subhead text-label-2 mt-0.5">Fits, scores and the critic&rsquo;s reviews unlock the moment yours is in.</p>
            <Button variant="tinted" size="md" icon={SCamera} className="mt-3" onClick={() => ui.open("capture")}>
              Shoot your fit
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

function ScoreCapsule({ score }: { score: number }) {
  const hot = score >= 90;
  return (
    <span className={`t-score text-[17px] h-8 min-w-[46px] px-2.5 rounded-full inline-flex items-center justify-center shrink-0 ${hot ? "bg-tint text-on-tint" : "bg-fill-2 text-label"}`}>
      <span className="sr-only">Score </span>
      {score}
    </span>
  );
}

function FeedPost({ post, variant }: { post: Post; variant: number }) {
  const ui = useUI();
  const reduce = useReducedMotion();
  const respects = useSnob((s) => s.respects);
  const toggleRespect = useSnob((s) => s.toggleRespect);
  const saved = useSnob((s) => s.saved);
  const toggleSave = useSnob((s) => s.toggleSave);
  const [burst, setBurst] = useState(0);
  const lastTap = useRef(0);
  const p = person(post.personId);
  const fit = getFit(post.fitId);
  const c = critique(fit, post.score, "honest", post.id, variant);
  const on = !!respects[post.id];
  const isSaved = saved.includes(post.fitId);
  const count = post.respects + (on ? 1 : 0);
  const respect = () => {
    if (!on) toggleRespect(post.id);
    setBurst((b) => b + 1);
    haptic([8, 30, 8]);
  };
  return (
    <article className="mx-4 rounded-[30px] bg-card p-2" aria-label={`${p.name}, ${post.score}`}>
      <header className="flex items-center gap-3 pl-2 pr-1 pt-1 pb-2.5">
        <Avatar fitId={post.fitId} size={36} ring={post.score >= 90 ? "var(--tint)" : undefined} />
        <div className="flex-1 min-w-0">
          <div className="t-headline text-label truncate">{p.name}</div>
          <div className="t-footnote text-label-2 truncate t-num">
            {p.hood} · {post.time} AM
          </div>
        </div>
        <ScoreCapsule score={post.score} />
      </header>

      {/* Double-tap the photo to pay respect (pointer-based, so it works for touch and mouse) */}
      <div
        className="relative aspect-[4/5] rounded-[22px] overflow-hidden select-none"
        style={{ backgroundColor: fit.palette?.[1] ?? "var(--bg-2)" }}
        onPointerUp={(e) => {
          if ((e.target as HTMLElement).closest("button")) return;
          if (e.timeStamp - lastTap.current < 320) {
            lastTap.current = 0;
            respect();
          } else lastTap.current = e.timeStamp;
        }}
      >
        <FitImg fit={fit} className="absolute inset-0 w-full h-full" />
        <button
          onClick={() => {
            tap();
            ui.showFit({ fitId: post.fitId, score: post.score, personId: post.personId, date: post.date, approval: post.approval, intensity: "honest", seed: post.id, variant });
          }}
          className="press absolute right-3 bottom-3 h-8 pl-3 pr-2 rounded-full material-thin material-edge t-footnote font-semibold text-label flex items-center gap-0.5"
        >
          Full review <SChevronRight size={14} />
        </button>
        <AnimatePresence>
          {burst > 0 && (
            <motion.div
              key={burst}
              className="absolute inset-0 grid place-items-center pointer-events-none text-tint"
              initial={{ opacity: 0, scale: reduce ? 1 : 0.55 }}
              animate={{ opacity: [0, 1, 1, 0], scale: 1 }}
              transition={{ opacity: { duration: 0.95, times: [0, 0.12, 0.68, 1] }, scale: springs.flick }}
              aria-hidden
            >
              <SFlame size={104} filled className="drop-shadow-[0_6px_20px_rgb(7_12_31/0.4)]" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <p className="t-critic text-[20px] leading-[1.15] text-label px-2 pt-3.5">&ldquo;{c.headline}&rdquo;</p>

      <div className="flex items-center gap-0.5 mt-1.5">
        <button
          onClick={() => {
            toggleRespect(post.id);
            if (!on) setBurst((b) => b + 1);
            tap();
          }}
          className={`press h-11 pl-2 pr-3 rounded-full inline-flex items-center gap-1.5 ${on ? "text-tint-text" : "text-label"}`}
          aria-pressed={on}
          aria-label={`Respect, ${count}`}
        >
          <SFlame size={22} filled={on} />
          <span className="t-subhead font-semibold t-num">{count}</span>
        </button>
        <button
          onClick={() => {
            tap();
            ui.showH2H(post.personId);
          }}
          className="press h-11 px-2.5 rounded-full inline-flex items-center gap-1.5 text-label"
          aria-label={`Head to head with ${p.name.split(" ")[0]}`}
        >
          <SVersus size={20} />
          <span className="t-subhead font-semibold">Head to head</span>
        </button>
        <span className="ml-auto t-footnote text-label-2 t-num pr-0.5">{post.approval}% public</span>
        <button
          onClick={() => {
            tap();
            toggleSave(post.fitId);
          }}
          className="press w-11 h-11 rounded-full grid place-items-center text-label"
          aria-label={isSaved ? "Unsave" : "Save fit"}
          aria-pressed={isSaved}
        >
          <IBookmark size={21} filled={isSaved} />
        </button>
      </div>
    </article>
  );
}

/* ───────────────────────── The city, live ───────────────────────── */

function LiveInChicago() {
  return (
    <section>
      <SectionHeader
        title={
          <span className="flex items-center gap-2">
            Live in Chicago <LiveDot />
          </span>
        }
      />
      <div className="px-4">
        <div className="rounded-[18px] bg-card grid grid-cols-3">
          {[
            ["2,318", "Fits in Chicago today"],
            ["71", "City average"],
            ["97", "Today\u2019s high · West Loop"],
          ].map(([v, k], i) => (
            <div key={k} className={`min-w-0 px-3.5 py-3.5 ${i ? "shadow-[inset_0.5px_0_0_var(--separator)]" : ""}`}>
              <div className="t-score text-[24px] text-label">{v}</div>
              <div className="t-footnote text-label-2 mt-1 leading-snug">{k}</div>
            </div>
          ))}
        </div>
      </div>
      {/* The headline number is in the card above; the rest of the wire scrolls under your thumb. */}
      <div className="mt-3">
        <Ticker items={TICKER.filter((t) => !/^LIVE\s·\s/.test(t))} />
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="px-5 pb-2">
      <p className="t-footnote text-label-2">SNOB concept prototype. People, scores and votes are simulated. We rate fits, not faces: every photo is cropped collar-down.</p>
    </footer>
  );
}

export function ordinal(n: number) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

export { FeedPost };
