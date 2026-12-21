"use client";
/**
 * You: your profile as a season. Large title with your handle, the critic's
 * line on you, the player card as the centrepiece, then grouped sections in
 * the Health idiom: form, highlights, day-of-week ranges, categories, taste,
 * archive, trophies, rivalries, championships, recaps and saved fits.
 */
import { useMemo, useState, type ReactNode } from "react";
import { useSnob } from "../store";
import { useUI } from "../ui";
import { CATEGORIES } from "../data/critic";
import { ME_BASE, ME_ID, RIVALRY, SEED_GROUPS, TODAY_POSTS, divisionFor, person, avatarFit } from "../data/world";
import { cityBoard, myCityRank, myRating, myStats, taste } from "../data/derive";
import { Avatar, FitImg } from "../components/Bits";
import { DivisionGlyph, EmblemMark } from "../components/Brand";
import { DayRange, FormChart, Radar, Spectrum } from "../components/Charts";
import { PlayerCard } from "../components/PlayerCard";
import { Screen } from "../apple/Screen";
import { GlassButton, IconTile, Row, SegmentedControl } from "../apple/Controls";
import { SChevronRight, SGear } from "../apple/Symbols";
import { tap } from "../lib/feedback";
import { DEMO_DATE, addDays, dow, parseISO } from "../lib/time";

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const md = (iso: string) => {
  const d = parseISO(iso);
  return `${MON[d.getUTCMonth()]} ${d.getUTCDate()}`;
};
const wmd = (iso: string) => `${WD[parseISO(iso).getUTCDay()]}, ${md(iso)}`;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** SF-style lock (filled body, open-stroke shackle) */
function SLock({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M8 10.5V7.9a4 4 0 018 0v2.6" />
      <rect x="5.2" y="10.4" width="13.6" height="10.4" rx="2.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** SF-style bookmark */
function SBookmark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M7 3.8h10a1.2 1.2 0 011.2 1.2v15.2l-6.2-4.1-6.2 4.1V5A1.2 1.2 0 017 3.8z" />
    </svg>
  );
}

function Section({ title, detail, aside, children, className = "" }: { title: string; detail?: ReactNode; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`mt-8 ${className}`}>
      <div className="px-5 mb-2.5 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="t-title-2 text-label">{title}</h2>
          {detail && <div className="t-footnote text-label-2 mt-0.5">{detail}</div>}
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** a percentage with its meaning underneath, right-aligned in a row */
function Pct({ v, k }: { v: number; k: string }) {
  return (
    <span className="text-right leading-none shrink-0">
      <span className="block t-score text-[20px] text-label">{v}%</span>
      <span className="block t-caption-2 text-label-2 mt-0.5">{k}</span>
    </span>
  );
}

const RANGES = [
  { id: "week" as const, label: "Week" },
  { id: "month" as const, label: "Month" },
  { id: "season" as const, label: "Season" },
];

export default function You({ active }: { active: boolean }) {
  const s = useSnob();
  const ui = useUI();
  const sub = s.submission;
  const st = useMemo(() => myStats(sub), [sub]);
  const t = taste(s.votes);
  const board = useMemo(() => cityBoard(s.votes, sub, { name: s.name, handle: s.handle }), [s.votes, sub, s.name, s.handle]);
  const rank = myCityRank(board);
  const rating = myRating(sub);
  const div = divisionFor(rating);
  const [range, setRange] = useState<"week" | "month" | "season">("month");
  void active;
  const data = st.history
    .filter((h) => (range === "week" ? h.date > addDays(DEMO_DATE, -7) : range === "month" ? h.date > addDays(DEMO_DATE, -30) : true))
    .map((h) => ({ date: h.date, score: h.score, fitId: h.fitId }));
  const avgR = data.reduce((a, b) => a + b.score, 0) / Math.max(1, data.length);
  const best = CATEGORIES[st.cats.indexOf(Math.max(...st.cats))];
  const worst = CATEGORIES[st.cats.indexOf(Math.min(...st.cats))];
  const cardFit = st.history.find((h) => h.score === st.pb)?.fitId ?? avatarFit(ME_ID);
  const d30 = st.avg30 - st.avgPrev30;

  const openDay = (date: string) => {
    const h = st.history.find((x) => x.date === date);
    if (h) ui.showFit({ fitId: h.fitId, score: h.score, personId: ME_ID, date: h.date, approval: h.approval, intensity: date === DEMO_DATE ? sub?.intensity : "honest" });
  };

  return (
    <Screen
      title={s.name}
      tabId="you"
      eyebrow={`@${s.handle}`}
      trailing={<GlassButton icon={SGear} label="Settings" onClick={() => ui.open("settings")} />}
      subtitle={
        <>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1.5">
            <span className="inline-flex items-center gap-1.5 h-7 pl-2 pr-3 rounded-full bg-[#070c1f] text-[#eef3fb] t-footnote font-semibold">
              <DivisionGlyph div={div} size={14} />
              {div.name} {div.step}
            </span>
            <span className="t-subhead text-label-2">
              {ME_BASE.hood}, Chicago
            </span>
          </div>
          {/* the critic's line on you */}
          <p className="t-critic text-[22px] leading-[1.2] text-label mt-3">{ME_BASE.style}.</p>
        </>
      }
    >
      {/* PLAYER CARD */}
      <div className="pt-3">
        <PlayerCard
          name={s.name}
          hood={ME_BASE.hood}
          rating={rating}
          fitId={cardFit}
          width={276}
          rank={`#${rank} Chicago`}
          stats={[
            { k: "30-day avg", v: st.avg30.toFixed(1) },
            { k: "Best", v: String(st.pb) },
            { k: "Titles", v: String(st.titles) },
          ]}
        />
        <p className="t-footnote text-label-2 text-center mt-4">Your player card. Press and tilt it.</p>
      </div>

      {/* STANDING */}
      <div className="mt-6 px-4 grid grid-cols-3 gap-2">
        {[
          [rating.toLocaleString(), "Rating"],
          [`#${rank}`, "Chicago"],
          ["#4,812", "USA"],
        ].map(([v, k]) => (
          <div key={k} className="rounded-[18px] bg-card px-3.5 py-3">
            <div className="t-score text-[24px] text-label">{v}</div>
            <div className="t-footnote text-label-2 mt-1">{k}</div>
          </div>
        ))}
      </div>

      {/* FORM */}
      <Section title="Form" detail="Your daily score from the critic">
        <div className="px-4">
          <SegmentedControl options={RANGES} value={range} onChange={setRange} ariaLabel="Chart range" />
          <div className="mt-3 rounded-[18px] bg-card px-4 pt-3.5 pb-4">
            <div className="t-footnote font-semibold text-label-2">Average</div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="t-score text-[34px] text-label">{data.length ? avgR.toFixed(1) : "–"}</span>
              {range === "month" && d30 !== 0 && (
                <span className={`t-footnote font-semibold t-num ${d30 > 0 ? "text-positive" : "text-tint-text"}`}>
                  {d30 > 0 ? "Up" : "Down"} {Math.abs(d30).toFixed(1)}
                </span>
              )}
            </div>
            <div className="t-footnote text-label-2 mt-0.5">{data.length ? `${md(data[0].date)} – ${md(data[data.length - 1].date)}` : "No fits yet"}</div>
            <div className="mt-2 -mx-1">
              <FormChart data={data} height={214} onPick={(p) => openDay(p.date)} />
            </div>
            <p className="t-subhead text-label mt-3 pt-3 shadow-[inset_0_0.5px_0_var(--separator)]">
              {range === "month" ? (
                <>
                  <b className="font-semibold">30-day average {st.avg30.toFixed(1)}</b>, {d30 >= 0 ? "up" : "down"} <b className="font-semibold">{Math.abs(d30).toFixed(1)}</b> on the 30 days before.
                </>
              ) : range === "week" ? (
                <>
                  <b className="font-semibold">{data.length} fits</b> this week. Best: <b className="font-semibold">{data.length ? Math.max(...data.map((d) => d.score)) : "–"}</b>.
                </>
              ) : (
                <>
                  <b className="font-semibold">{st.logged} fits</b> logged this season. You&apos;re in the best form of your SNOB career.
                </>
              )}
            </p>
          </div>
          <p className="t-footnote text-label-2 px-4 pt-2">Drag across the chart to scrub. Tap a day to open it.</p>
        </div>
      </Section>

      {/* HIGHLIGHTS */}
      <Section title="Highlights">
        <div className="px-4 grid grid-cols-2 gap-2">
          {[
            [String(st.pb), "Personal best", wmd(st.pbDate)],
            [`${st.approval}%`, "Human approval", "Anonymous votes"],
            [String(st.logged), "Fits logged", "Since Nov 4"],
            [String(st.above85), "Fits at 85+", `${st.above90} at 90+`],
            [`${st.winRate}%`, "Win rate", "Head-to-head, all leagues"],
            [String(st.titles), "Weekly titles", "Across leagues"],
            [String(st.streak), "Current streak", st.streak === 1 ? "Day" : "Days"],
            [String(st.bestStreak), "Best streak", "Days"],
          ].map(([v, k, n]) => (
            <div key={k} className="rounded-[18px] bg-card px-4 py-3.5 min-w-0">
              <div className="t-footnote font-semibold text-label-2 truncate">{k}</div>
              <div className={`t-score text-[30px] mt-1.5 ${k === "Personal best" ? "text-tint-text" : "text-label"}`}>{v}</div>
              <div className="t-caption-1 text-label-2 mt-1 truncate">{n}</div>
            </div>
          ))}
        </div>
      </Section>

      {/* BY DAY */}
      <Section title="By day of week" detail="Range and average, all season">
        <div className="mx-4 rounded-[18px] bg-card px-4 pt-4 pb-3">
          <p className="t-headline text-label">
            You dress <span className="text-tint-text">{st.satBonus} points</span> better on Saturdays.
          </p>
          <div className="mt-2">
            <DayRange days={st.byDow} height={184} />
          </div>
        </div>
      </Section>

      {/* CATEGORIES */}
      <Section title="Categories" detail="Season averages">
        <div className="mx-4 rounded-[18px] bg-card px-4 pt-6 pb-4">
          <Radar values={st.cats} labels={CATEGORIES.map((c) => c.name)} size={244} />
          <div className="grid grid-cols-2 mt-4 pt-3 shadow-[inset_0_0.5px_0_var(--separator)]">
            <div className="min-w-0">
              <div className="t-caption-1 text-label-2">Strongest</div>
              <div className="t-headline text-label truncate">{best.name}</div>
            </div>
            <div className="min-w-0 pl-4 shadow-[inset_0.5px_0_0_var(--separator)]">
              <div className="t-caption-1 text-label-2">Weakest</div>
              <div className="t-headline text-label truncate">{worst.name}</div>
            </div>
          </div>
        </div>
      </Section>

      {/* STYLE IDENTITY */}
      <section className="mt-8 px-4">
        <div data-theme="dark" className="rounded-[22px] bg-card text-label p-5">
          <div className="t-footnote font-semibold text-label-2">Style identity</div>
          <div className="t-critic text-[30px] leading-[1.08] mt-2">{ME_BASE.style}</div>
          <div className="flex flex-wrap gap-1.5 mt-4">
            {st.topTags.map((tg) => (
              <span key={tg} className="inline-flex items-center h-7 px-3 rounded-full bg-fill-2 t-footnote font-semibold text-label">
                {cap(tg)}
              </span>
            ))}
          </div>
          <div className="t-footnote font-semibold text-label-2 mt-6">Your palette</div>
          <div className="t-caption-1 text-label-3 mb-2">Most-worn colours</div>
          <div className="flex gap-[2px] h-11 rounded-[12px] overflow-hidden" role="img" aria-label="Your most-worn colours">
            {st.palette.map((c) => (
              <span key={c} className="flex-1" style={{ background: c }} />
            ))}
          </div>
        </div>
      </section>

      {/* TASTE */}
      <Section title="Taste" detail="From your ballots">
        <div className="mx-4 rounded-[18px] bg-card px-4 pt-4 pb-3.5">
          <div className="t-critic text-[26px] leading-[1.1] text-label">{t.archetype}</div>
          <div className="mt-4">
            <Spectrum value={t.contrarian} left="Mainstream" right="Contrarian" />
          </div>
        </div>
        <div className="mx-4 mt-2 rounded-[18px] bg-card overflow-hidden">
          {t.align.slice(0, 3).map((a, i) => (
            <Row
              key={a.pid}
              leading={<Avatar fitId={avatarFit(a.pid)} size={32} />}
              title={person(a.pid).name}
              subtitle={i === 0 ? "Most aligned" : undefined}
              trailing={<Pct v={a.pct} k="agree" />}
            />
          ))}
          <Row
            last
            leading={<Avatar fitId={avatarFit(t.align[t.align.length - 1].pid)} size={32} />}
            title={person(t.align[t.align.length - 1].pid).name}
            subtitle="Least aligned"
            trailing={<Pct v={100 - t.align[t.align.length - 1].pct} k="disagree" />}
          />
        </div>
        <p className="t-footnote text-label-2 px-5 pt-2">How often your ballots match theirs.</p>
      </Section>

      {/* ARCHIVE */}
      <Archive history={st.history} onOpen={openDay} />

      {/* TROPHIES */}
      <Trophies st={st} />

      {/* RIVALRIES */}
      <Section title="Rivalries" detail="All-time weekly record">
        <div className="mx-4 rounded-[18px] bg-card overflow-hidden">
          {(["maya", "priya", "luca", "kemi", "jordan"] as const).map((pid, i, all) => {
            const r = RIVALRY[pid];
            const tot = Math.max(1, r.w + r.l);
            return (
              <button
                key={pid}
                onClick={() => {
                  tap();
                  ui.showH2H(pid);
                }}
                className="press-row w-full flex items-center gap-3 pl-4 pr-3 text-left"
                aria-label={`${person(pid).name}: ${r.w} wins, ${r.l} losses${r.tag ? `, ${r.tag}` : ""}. Open head-to-head`}
              >
                <Avatar fitId={avatarFit(pid)} size={36} />
                <div className={`flex-1 min-w-0 py-3 flex items-center gap-3 ${i < all.length - 1 ? "shadow-[inset_0_-0.5px_0_var(--separator)]" : ""}`}>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-2 min-w-0">
                      <span className="t-body text-label truncate">{person(pid).name}</span>
                      {r.tag && <span className="t-footnote text-label-2 truncate">{r.tag}</span>}
                    </div>
                    <div className="flex gap-[2px] h-1 mt-2 max-w-[190px]" aria-hidden>
                      {r.w > 0 && <div className={`bg-label ${r.l ? "rounded-l-full" : "rounded-full"}`} style={{ width: `${(r.w / tot) * 100}%` }} />}
                      {r.l > 0 && <div className={`flex-1 bg-fill-2 ${r.w ? "rounded-r-full" : "rounded-full"}`} />}
                    </div>
                  </div>
                  <span className="t-score text-[20px] text-label shrink-0">
                    {r.w}–{r.l}
                  </span>
                  <SChevronRight size={15} className="text-label-3 shrink-0" />
                </div>
              </button>
            );
          })}
        </div>
      </Section>

      {/* CHAMPIONSHIPS */}
      <Section title="Championships" detail="Weekly titles you've won">
        <div className="mx-4 rounded-[18px] bg-card overflow-hidden">
          {(() => {
            const wins = SEED_GROUPS.flatMap((g) => g.champions.filter((c) => c.personId === ME_ID).map((c) => ({ g, c }))).sort((a, b) => b.c.week - a.c.week);
            return wins.map(({ g, c }, i) => (
              <Row
                key={g.id + c.week}
                last={i === wins.length - 1}
                leading={
                  <span className="grid place-items-center w-[30px] h-[30px] rounded-[8px] bg-fill">
                    <EmblemMark emblem={g.emblem} color={g.color === "#0a1230" ? "var(--label)" : g.color} size={16} />
                  </span>
                }
                title={g.name}
                subtitle={`Week ${c.week}`}
                trailing={<span className="t-score text-[20px] text-label">{c.avg.toFixed(1)}</span>}
              />
            ));
          })()}
        </div>
      </Section>

      {/* RECAPS */}
      <section className="mt-8 px-4">
        <button
          onClick={() => {
            tap();
            ui.open("recap");
          }}
          className="press w-full text-left rounded-[22px] bg-tint text-on-tint p-5 relative overflow-hidden"
          aria-label="Open weekly recap, week 50, December 7 to 13"
        >
          <span aria-hidden className="absolute -right-3 -bottom-9 t-score text-[180px] opacity-[0.13]">
            50
          </span>
          <div className="relative">
            <div className="t-footnote font-semibold opacity-75">Weekly recap · Dec 7–13</div>
            <div className="t-title-1 mt-1">Week fifty</div>
            <p className="t-critic text-[19px] leading-[1.25] mt-2 max-w-[17em]">You lost the week by 0.3. The people still chose you.</p>
            <div className="flex items-center gap-1 t-subhead font-semibold mt-4">
              Open recap <SChevronRight size={15} />
            </div>
          </div>
        </button>
        <p className="t-footnote text-label-2 px-4 pt-2">Week 51 recap drops Sunday at 9:00 AM.</p>
      </section>

      {/* SAVED */}
      <Section title="Saved fits" aside={s.saved.length ? <span className="t-footnote text-label-2 t-num pb-0.5">{s.saved.length}</span> : undefined}>
        {s.saved.length ? (
          <div className="px-4 grid grid-cols-3 gap-2">
            {s.saved.map((id) => {
              const post = TODAY_POSTS.find((p) => p.fitId === id);
              const thumb = <FitImg fit={id} thumb className="w-full h-full" />;
              return post ? (
                <button
                  key={id}
                  onClick={() => {
                    tap();
                    ui.showFit({ fitId: id, score: post.score, personId: post.personId, date: post.date, approval: post.approval });
                  }}
                  className="press aspect-[3/4] rounded-[14px] overflow-hidden bg-card"
                  aria-label={`Saved fit by ${person(post.personId).name}. Open review`}
                >
                  {thumb}
                </button>
              ) : (
                <div key={id} className="aspect-[3/4] rounded-[14px] overflow-hidden bg-card">
                  {thumb}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="mx-4 rounded-[18px] bg-card px-5 py-6 flex flex-col items-center text-center">
            <span className="text-label-3">
              <SBookmark size={26} />
            </span>
            <div className="t-headline text-label mt-2">No saved fits yet</div>
            <p className="t-subhead text-label-2 mt-1 max-w-[18em]">Bookmark a friend&apos;s fit to steal it later. Legally.</p>
          </div>
        )}
      </Section>

      {/* SETTINGS */}
      <div className="mt-8 mx-4 rounded-[18px] bg-card overflow-hidden">
        <Row last leading={<IconTile icon={SGear} color="var(--label)" fg="var(--bg)" />} title="Settings" subtitle="Critic voice, sound" chevron onPress={() => ui.open("settings")} />
      </div>
    </Screen>
  );
}

function Archive({ history, onOpen }: { history: { date: string; fitId: string; score: number }[]; onOpen: (d: string) => void }) {
  const [month, setMonth] = useState<"2026-11" | "2026-12">("2026-12");
  const byDate = Object.fromEntries(history.map((h) => [h.date, h]));
  const first = `${month}-01`;
  const days = month === "2026-12" ? 31 : 30;
  const offset = (dow(first) + 6) % 7;
  const cells = Array.from({ length: offset + days }, (_, i) => (i < offset ? null : `${month}-${String(i - offset + 1).padStart(2, "0")}`));
  const logged = history.filter((h) => h.date.startsWith(month));
  const avg = logged.reduce((a, b) => a + b.score, 0) / Math.max(1, logged.length);
  return (
    <Section
      title="Archive"
      aside={
        <SegmentedControl
          className="w-[128px] shrink-0"
          value={month}
          onChange={setMonth}
          ariaLabel="Month"
          options={[
            { id: "2026-11", label: "Nov" },
            { id: "2026-12", label: "Dec" },
          ]}
        />
      }
    >
      <p className="px-5 -mt-1 mb-3 t-footnote text-label-2 t-num">
        {month === "2026-12" ? "December" : "November"} · {logged.length} fits · avg {avg.toFixed(1)} · best {logged.length ? Math.max(...logged.map((l) => l.score)) : "–"}
      </p>
      <div className="px-4">
        <div className="grid grid-cols-7 gap-1.5 mb-1.5" aria-hidden>
          {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
            <span key={i} className="t-caption-2 font-semibold text-label-3 text-center">
              {d}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {cells.map((d, i) => {
            if (!d) return <span key={i} />;
            const h = byDate[d];
            const future = d > DEMO_DATE;
            const today = d === DEMO_DATE;
            const num = parseISO(d).getUTCDate();
            if (h) {
              return (
                <button
                  key={d}
                  onClick={() => {
                    tap();
                    onOpen(d);
                  }}
                  className="press relative aspect-[3/4.2] rounded-[10px] overflow-hidden bg-card"
                  aria-label={`${wmd(d)}: ${h.score}. Open review`}
                >
                  <FitImg fit={h.fitId} thumb className="w-full h-full" />
                  <span className="absolute inset-x-0 bottom-0 h-9 bg-gradient-to-t from-[rgb(7_12_31/0.78)] to-transparent" />
                  <span className="absolute left-1.5 top-1 t-caption-2 font-semibold text-white [text-shadow:0_1px_2px_rgb(0_0_0/0.45)]">{num}</span>
                  <span className="absolute right-1.5 bottom-1 t-score text-[15px]" style={{ color: h.score >= 90 ? "var(--tint)" : "#fff" }}>
                    {h.score}
                  </span>
                  {today && <span className="absolute inset-0 rounded-[10px] shadow-[inset_0_0_0_2px_var(--tint)]" />}
                </button>
              );
            }
            return (
              <div
                key={d}
                className={`aspect-[3/4.2] rounded-[10px] grid place-items-center ${today ? "shadow-[inset_0_0_0_1.5px_var(--tint)]" : future ? "" : "bg-fill"}`}
                aria-label={today ? "Today, not posted yet" : undefined}
              >
                <span className={`t-caption-2 font-semibold ${today ? "text-tint-text" : future ? "text-label-4" : "text-label-3"}`}>{today ? "Today" : num}</span>
              </div>
            );
          })}
        </div>
      </div>
    </Section>
  );
}

function Trophies({ st }: { st: ReturnType<typeof myStats> }) {
  const sub = useSnob((s) => s.submission);
  const wonAppeal = !!(sub?.appeal && sub.appeal.status === "done" && sub.appeal.humanScore > (sub.appeal.originalScore ?? sub.score));
  const items = [
    { name: "The 95 Club", detail: `PB ${st.pb}`, how: "Score a 95", mark: "95", rare: true, on: st.pb >= 95 },
    { name: "Ninety Club", detail: `${st.above90} fits at 90+`, how: "Score a 90", mark: String(st.above90), on: true },
    { name: "Four-Time Champ", detail: "Weekly titles", how: "Win four weeks", mark: `×${st.titles}`, on: true },
    { name: "People's Champion", detail: "Week 50", how: "Top the human vote", mark: "PC", rare: true, on: true },
    { name: "Weekend Merchant", detail: `Sat +${st.satBonus}`, how: "Peak on Saturdays", mark: "SAT", on: true },
    { name: "Iron Streak", detail: `${st.bestStreak} days`, how: "Post 20 days running", mark: String(st.bestStreak), on: true },
    { name: "Called It", detail: `${st.calledIt}× within 1`, how: "Predict your score within 1", mark: "±1", on: st.calledIt > 0 },
    { name: "Diamond", detail: "Reached Diamond", how: "Reach Diamond", mark: "DIA", on: true },
    { name: "Public Defender", detail: "Won an appeal", how: "Win an appeal", mark: "APL", on: wonAppeal },
    { name: "City Top 100", detail: "Cracked the board", how: "Crack the city top 100", mark: "100", on: false },
    { name: "Undefeated Month", detail: "Won every week", how: "Win every week of a month", mark: "4–0", on: false },
    { name: "Icon", detail: "Scored a 98", how: "Score a 98", mark: "98", on: false },
  ];
  const earned = items.filter((i) => i.on).length;
  return (
    <Section title="Trophy cabinet" aside={<span className="t-footnote text-label-2 t-num pb-0.5">{earned} of {items.length}</span>}>
      <div className="mx-4 rounded-[18px] bg-card px-2 pt-5 pb-4 grid grid-cols-3 gap-x-1 gap-y-5">
        {items.map((it) => (
          <div key={it.name} className="flex flex-col items-center text-center px-1" aria-label={`${it.name}: ${it.on ? `earned, ${it.detail}` : `locked. ${it.how} to unlock`}`} role="group">
            <div
              className={`w-[60px] h-[60px] rounded-full grid place-items-center ${
                it.on ? (it.rare ? "bg-tint text-on-tint" : "bg-label text-bg") : "bg-fill text-label-3 shadow-[inset_0_0_0_1px_var(--separator)]"
              }`}
              aria-hidden
            >
              {it.on ? <span className="t-score text-[20px]">{it.mark}</span> : <SLock size={20} />}
            </div>
            <div className={`t-footnote font-semibold leading-tight mt-2 ${it.on ? "text-label" : "text-label-2"}`}>{it.name}</div>
            <div className="t-caption-1 text-label-2 mt-0.5 leading-snug">{it.on ? it.detail : it.how}</div>
          </div>
        ))}
      </div>
      <p className="t-footnote text-label-2 px-5 pt-2">Locked trophies show what it takes to earn them.</p>
    </Section>
  );
}
