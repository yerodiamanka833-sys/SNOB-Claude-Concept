"use client";
import { motion } from "framer-motion";
import { useMemo, useState } from "react";
import { useSnob } from "../store";
import { useUI } from "../ui";
import { CATEGORIES } from "../data/critic";
import { ME_BASE, ME_ID, RIVALRY, SEED_GROUPS, divisionFor, person, avatarFit } from "../data/world";
import { cityBoard, myCityRank, myRating, myStats, taste } from "../data/derive";
import { getFit } from "../data/fits";
import { Avatar, FitImg, Label, Segmented, Swatches, Delta } from "../components/Bits";
import { DivisionGlyph, Ring } from "../components/Brand";
import { DayRange, FormChart, Radar, Spectrum } from "../components/Charts";
import { PlayerCard } from "../components/PlayerCard";
import { IChevron, IGear, ILock } from "../components/Icons";
import { DEMO_DATE, addDays, dow, fmtDay, fmtShort, parseISO } from "../lib/time";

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

  const openDay = (date: string) => {
    const h = st.history.find((x) => x.date === date);
    if (h) ui.showFit({ fitId: h.fitId, score: h.score, personId: ME_ID, date: h.date, approval: h.approval, intensity: date === DEMO_DATE ? sub?.intensity : "honest" });
  };

  return (
    <div className="absolute inset-0 overflow-y-auto overscroll-contain no-scrollbar" style={{ paddingTop: "var(--sat)", paddingBottom: "calc(var(--sab) + 96px)" }}>
      <div className="flex items-center justify-between px-5 h-[50px]">
        <span className="t-label text-ink-2">@{s.handle}</span>
        <button onClick={() => ui.open("settings")} className="tap w-10 h-10 -mr-2 grid place-items-center" aria-label="Settings">
          <IGear />
        </button>
      </div>
      <div className="px-5">
        <h1 className="t-display leading-[0.8] break-words" style={{ fontSize: s.name.length > 7 ? 56 : 82 }}>
          {s.name}
        </h1>
        <div className="flex items-center gap-2 mt-4">
          <DivisionGlyph div={div} size={16} />
          <span className="t-label text-ink">
            {div.name} {div.step}
          </span>
          <span className="t-label text-ink-3">· {ME_BASE.hood} · Chicago</span>
        </div>
        <p className="t-critic text-[21px] mt-3 text-ink-2">{ME_BASE.style}.</p>
      </div>

      <div className="mt-8">
        <PlayerCard
          name={s.name}
          hood={ME_BASE.hood}
          rating={rating}
          fitId={cardFit}
          width={268}
          rank={`#${rank} Chicago`}
          stats={[
            { k: "30-day", v: st.avg30.toFixed(1) },
            { k: "Best", v: String(st.pb) },
            { k: "Titles", v: String(st.titles) },
          ]}
        />
        <div className="t-label text-ink-3 text-center mt-4">Your player card · tilt it</div>
      </div>

      <div className="mx-5 mt-8 grid grid-cols-3 border-y border-line">
        {[
          [rating.toLocaleString(), "Rating"],
          [`#${rank}`, "Chicago"],
          ["#4,812", "USA"],
        ].map(([v, k], i) => (
          <div key={k} className={`py-4 ${i ? "pl-4 border-l border-line" : ""}`}>
            <div className="t-cond text-[30px]">{v}</div>
            <div className="t-label text-ink-3 mt-1.5">{k}</div>
          </div>
        ))}
      </div>

      {/* FORM */}
      <section className="mt-12 px-5">
        <div className="flex items-end justify-between">
          <div>
            <Label className="mb-1.5">Form</Label>
            <h2 className="t-wide text-[19px] uppercase leading-none">Performance</h2>
          </div>
          <Segmented
            size="sm"
            value={range}
            onChange={setRange}
            options={[
              { id: "week", label: "Week" },
              { id: "month", label: "Month" },
              { id: "season", label: "Season" },
            ]}
          />
        </div>
        <div className="flex items-center gap-5 mt-6">
          <Ring size={116} stroke={6} value={avgR} key={range}>
            <div className="text-center">
              <div className="t-cond text-[40px] leading-[0.85]">{avgR.toFixed(1)}</div>
              <div className="t-label text-ink-3 mt-1" style={{ fontSize: 8.5 }}>
                Avg
              </div>
            </div>
          </Ring>
          <div className="flex-1">
            <div className="text-[15px] leading-snug">
              {range === "month" ? (
                <>
                  <b>30-day average {st.avg30.toFixed(1)}</b>, up <b>{(st.avg30 - st.avgPrev30).toFixed(1)}</b> on the 30 days before.
                </>
              ) : range === "week" ? (
                <>
                  <b>{data.length} fits</b> this week. Best: <b>{Math.max(...data.map((d) => d.score))}</b>.
                </>
              ) : (
                <>
                  <b>{st.logged} fits</b> logged this season. You&apos;re in the best form of your SNOB career.
                </>
              )}
            </div>
            <div className="t-label text-ink-3 mt-2">Scrub the line · tap a day to open it</div>
          </div>
        </div>
        <div className="mt-8">
          <FormChart data={data} onPick={(p) => openDay(p.date)} />
        </div>
      </section>

      <section className="mx-5 mt-8 grid grid-cols-2 border-t border-line">
        {[
          [String(st.pb), "Personal best", fmtShort(st.pbDate)],
          [`${st.approval}%`, "Human approval", "anonymous votes"],
          [String(st.logged), "Fits logged", "since Nov 4"],
          [String(st.above85), "Fits at 85+", `${st.above90} at 90+`],
          [`${st.winRate}%`, "Head-to-head win rate", "all leagues"],
          [String(st.titles), "Weekly titles", "across leagues"],
          [String(st.streak), "Current streak", "days"],
          [String(st.bestStreak), "Best streak", "days"],
        ].map(([v, k, n], i) => (
          <div key={k} className={`py-4 border-b border-line ${i % 2 ? "pl-4 border-l" : "pr-4"}`}>
            <div className="t-cond text-[38px] leading-[0.9]" style={{ color: k === "Personal best" ? "var(--flare)" : undefined }}>
              {v}
            </div>
            <div className="text-[13px] font-semibold mt-1.5">{k}</div>
            <div className="t-label text-ink-3 mt-0.5" style={{ fontSize: 9 }}>
              {n}
            </div>
          </div>
        ))}
      </section>

      {/* BY DAY */}
      <section className="mt-12 px-5">
        <Label className="mb-1.5">By day of week · range and average</Label>
        <h2 className="t-critic text-[26px] leading-[1.08] mb-5">
          You dress <span className="text-flare">{st.satBonus} points</span> better on Saturdays.
        </h2>
        <DayRange days={st.byDow} />
      </section>

      {/* CATEGORIES */}
      <section className="mt-12 px-5">
        <Label className="mb-1.5">Season averages</Label>
        <h2 className="t-wide text-[19px] uppercase leading-none">Categories</h2>
        <div className="mt-4">
          <Radar values={st.cats} labels={CATEGORIES.map((c) => c.name)} size={250} />
        </div>
        <p className="text-[14px] text-ink-2 text-center mt-1">
          Strongest: <b className="text-ink">{best.name}</b> · Weakest: <b className="text-ink">{worst.name}</b>
        </p>
      </section>

      {/* STYLE IDENTITY */}
      <section className="mt-12 mx-5 p-5 bg-ink text-bg">
        <Label className="!text-bg/60" style={{ color: "inherit", opacity: 0.6 }}>
          Style identity
        </Label>
        <div className="t-critic text-[34px] leading-[1] mt-3">{ME_BASE.style}</div>
        <div className="flex flex-wrap gap-1.5 mt-4">
          {st.topTags.map((tg) => (
            <span key={tg} className="t-label px-2 py-1 shadow-[inset_0_0_0_1px_currentColor]" style={{ color: "inherit" }}>
              {tg}
            </span>
          ))}
        </div>
        <div className="mt-6">
          <div className="t-label mb-2" style={{ color: "inherit", opacity: 0.6 }}>
            Your palette · most-worn colors
          </div>
          <div className="flex">
            {st.palette.map((c) => (
              <span key={c} className="flex-1 h-12" style={{ background: c }} />
            ))}
          </div>
        </div>
      </section>

      {/* TASTE */}
      <section className="mt-12 px-5">
        <Label className="mb-1.5">Taste · from your ballots</Label>
        <h2 className="t-critic text-[28px] leading-tight">{t.archetype}</h2>
        <div className="mt-5">
          <Spectrum value={t.contrarian} left="Mainstream" right="Contrarian" />
        </div>
        <div className="mt-6">
          {t.align.slice(0, 3).map((a) => (
            <div key={a.pid} className="flex items-center gap-3 py-2.5 border-t border-line">
              <Avatar fitId={avatarFit(a.pid)} size={28} />
              <span className="flex-1 text-[14.5px]">{person(a.pid).name}</span>
              <span className="t-label text-ink-3 mr-2">agree</span>
              <span className="t-cond text-[22px]">{a.pct}%</span>
            </div>
          ))}
          <div className="flex items-center gap-3 py-2.5 border-t border-b border-line">
            <Avatar fitId={avatarFit(t.align[t.align.length - 1].pid)} size={28} />
            <span className="flex-1 text-[14.5px]">
              {person(t.align[t.align.length - 1].pid).name} <span className="text-ink-3">· disagree {100 - t.align[t.align.length - 1].pct}%</span>
            </span>
          </div>
        </div>
      </section>

      {/* ARCHIVE */}
      <Archive history={st.history} onOpen={openDay} />

      {/* TROPHIES */}
      <Trophies st={st} />

      {/* RIVALRIES */}
      <section className="mt-12 px-5">
        <Label className="mb-3">Rivalries · all-time weekly record</Label>
        {(["maya", "priya", "luca", "kemi", "jordan"] as const).map((pid) => {
          const r = RIVALRY[pid];
          const tot = r.w + r.l;
          return (
            <button key={pid} onClick={() => ui.showH2H(pid)} className="tap w-full py-3 border-t border-line text-left">
              <div className="flex items-center gap-3">
                <Avatar fitId={avatarFit(pid)} size={30} />
                <span className="flex-1">
                  <span className="text-[14.5px] font-semibold">{person(pid).name}</span>
                  {r.tag && <span className="t-label text-ink-3 ml-2">{r.tag}</span>}
                </span>
                <span className="t-cond text-[24px]">
                  {r.w}–{r.l}
                </span>
                <IChevron size={14} className="text-ink-3" />
              </div>
              <div className="flex gap-[2px] h-[4px] mt-2.5 ml-[42px]">
                <div className="bg-ink" style={{ width: `${(r.w / tot) * 100}%` }} />
                <div className="bg-ink-4 flex-1" />
              </div>
            </button>
          );
        })}
      </section>

      {/* CHAMPIONSHIPS */}
      <section className="mt-12 px-5">
        <Label className="mb-3">Championships</Label>
        {SEED_GROUPS.flatMap((g) => g.champions.filter((c) => c.personId === ME_ID).map((c) => ({ g, c })))
          .sort((a, b) => b.c.week - a.c.week)
          .map(({ g, c }) => (
            <div key={g.id + c.week} className="flex items-center gap-3 py-3 border-t border-line">
              <span className="t-label text-ink-3 w-12">Wk {c.week}</span>
              <span className="w-2.5 h-2.5 rounded-full" style={{ background: g.color === "#0a1230" ? "var(--ink)" : g.color }} />
              <span className="flex-1 text-[14.5px] font-semibold">{g.name}</span>
              <span className="t-cond text-[22px]">{c.avg.toFixed(1)}</span>
            </div>
          ))}
      </section>

      {/* RECAPS */}
      <section className="mt-12 px-5">
        <button onClick={() => ui.open("recap")} className="tap w-full text-left bg-flare text-midnight p-5 relative overflow-hidden">
          <div className="t-label" style={{ color: "inherit", opacity: 0.7 }}>
            Weekly recap · Dec 7–13
          </div>
          <div className="t-display text-[44px] leading-[0.86] mt-3">
            Week
            <br />
            fifty
          </div>
          <div className="t-critic text-[18px] mt-3">You lost the week by 0.3. The people still chose you.</div>
          <div className="flex items-center gap-1 t-label mt-4" style={{ color: "inherit" }}>
            Open recap <IChevron size={12} />
          </div>
          <div className="absolute -right-4 -bottom-10 t-cond text-[200px] leading-none opacity-15">50</div>
        </button>
        <div className="t-label text-ink-3 mt-3">Week 51 recap drops Sunday 9:00 AM</div>
      </section>

      {/* SAVED */}
      <section className="mt-12">
        <div className="px-5 flex items-baseline justify-between mb-3">
          <Label>Saved fits</Label>
          <span className="t-label text-ink-3">{s.saved.length}</span>
        </div>
        {s.saved.length ? (
          <div className="grid grid-cols-3 gap-[2px]">
            {s.saved.map((id) => (
              <div key={id} className="aspect-[3/4] overflow-hidden bg-bg-2">
                <FitImg fit={id} thumb className="w-full h-full" />
              </div>
            ))}
          </div>
        ) : (
          <p className="px-5 text-[14px] text-ink-2">Bookmark a friend&apos;s fit to steal it later. Legally.</p>
        )}
      </section>

      <div className="px-5 mt-12">
        <button onClick={() => ui.open("settings")} className="tap t-label text-ink-2 flex items-center gap-2">
          <IGear size={15} /> Settings · theme · critic · sound
        </button>
      </div>
    </div>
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
    <section className="mt-12">
      <div className="px-5 flex items-end justify-between mb-4">
        <div>
          <Label className="mb-1.5">Archive</Label>
          <h2 className="t-wide text-[19px] uppercase leading-none">{month === "2026-12" ? "December" : "November"}</h2>
        </div>
        <Segmented
          size="sm"
          value={month}
          onChange={setMonth}
          options={[
            { id: "2026-11", label: "Nov" },
            { id: "2026-12", label: "Dec" },
          ]}
        />
      </div>
      <div className="px-5 flex gap-5 mb-3 t-label text-ink-2">
        <span>{logged.length} fits</span>
        <span>avg {avg.toFixed(1)}</span>
        <span>best {logged.length ? Math.max(...logged.map((l) => l.score)) : "—"}</span>
      </div>
      <div className="px-3">
        <div className="grid grid-cols-7 gap-[3px] mb-1.5">
          {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
            <span key={i} className="t-label text-ink-3 text-center" style={{ fontSize: 9 }}>
              {d}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-[3px]">
          {cells.map((d, i) => {
            if (!d) return <span key={i} />;
            const h = byDate[d];
            const future = d > DEMO_DATE;
            const today = d === DEMO_DATE;
            const num = parseISO(d).getUTCDate();
            if (h) {
              return (
                <motion.button
                  key={d}
                  whileTap={{ scale: 0.94 }}
                  onClick={() => onOpen(d)}
                  className="tap relative aspect-[3/4.2] overflow-hidden bg-bg-2"
                  style={{ boxShadow: today ? "0 0 0 2px var(--flare)" : undefined }}
                  aria-label={`${fmtDay(d)}: ${h.score}`}
                >
                  <FitImg fit={h.fitId} thumb className="w-full h-full" />
                  <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-[rgb(7_12_31/0.75)] to-transparent" />
                  <span className="absolute left-1 top-0.5 t-label text-[#eef3fb]/80" style={{ fontSize: 8, letterSpacing: 0 }}>
                    {num}
                  </span>
                  <span className="absolute right-1 bottom-0 t-cond text-[16px]" style={{ color: h.score >= 90 ? "var(--flare)" : "#eef3fb" }}>
                    {h.score}
                  </span>
                </motion.button>
              );
            }
            return (
              <div
                key={d}
                className="aspect-[3/4.2] grid place-items-center"
                style={{ border: today ? "1.5px dashed var(--flare)" : future ? "none" : "1px solid var(--line-2)" }}
              >
                <span className={`t-label ${today ? "text-flare" : "text-ink-4"}`} style={{ fontSize: 9, letterSpacing: 0 }}>
                  {today ? "Today" : num}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Trophies({ st }: { st: ReturnType<typeof myStats> }) {
  const sub = useSnob((s) => s.submission);
  const wonAppeal = !!(sub?.appeal && sub.appeal.status === "done" && sub.appeal.humanScore > (sub.appeal.originalScore ?? sub.score));
  const items = [
    { name: "The 95 Club", detail: `PB ${st.pb}`, mark: "95", rare: true, on: st.pb >= 95 },
    { name: "Ninety Club", detail: `${st.above90} fits at 90+`, mark: String(st.above90), on: true },
    { name: "Four-Time Champ", detail: "Weekly titles", mark: `×${st.titles}`, on: true },
    { name: "People's Champion", detail: "Week 50", mark: "PC", rare: true, on: true },
    { name: "Weekend Merchant", detail: `Sat +${st.satBonus}`, mark: "SAT", on: true },
    { name: "Iron Streak", detail: `${st.bestStreak} days`, mark: String(st.bestStreak), on: true },
    { name: "Called It", detail: `${st.calledIt}× within 1`, mark: "±1", on: st.calledIt > 0 },
    { name: "Diamond", detail: "Reached Diamond", mark: "DIA", on: true },
    { name: "Public Defender", detail: "Win an appeal", mark: "APL", on: wonAppeal },
    { name: "City Top 100", detail: "Crack the board", mark: "100", on: false },
    { name: "Undefeated Month", detail: "Win every week", mark: "4–0", on: false },
    { name: "Icon", detail: "Score a 98", mark: "98", on: false },
  ];
  return (
    <section className="mt-12 px-5">
      <div className="flex items-baseline justify-between mb-4">
        <Label>Trophy cabinet</Label>
        <span className="t-label text-ink-3">
          {items.filter((i) => i.on).length}/{items.length}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-x-3 gap-y-6">
        {items.map((it) => (
          <div key={it.name} className={`flex flex-col items-center text-center ${it.on ? "" : "opacity-35"}`}>
            <div
              className="w-[66px] h-[66px] rounded-full grid place-items-center relative"
              style={{
                background: it.on && it.rare ? "var(--flare)" : "transparent",
                color: it.on && it.rare ? "var(--midnight)" : "var(--ink)",
                boxShadow: it.on && it.rare ? undefined : "inset 0 0 0 2px var(--ink)",
              }}
            >
              <div className="absolute inset-[5px] rounded-full" style={{ boxShadow: "inset 0 0 0 1px currentColor", opacity: 0.35 }} />
              {it.on ? <span className="t-cond text-[22px]">{it.mark}</span> : <ILock size={18} />}
            </div>
            <div className="t-wide text-[11.5px] uppercase mt-2 leading-tight">{it.name}</div>
            <div className="t-label text-ink-3 mt-0.5" style={{ fontSize: 8.5 }}>
              {it.detail}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

void getFit;
void Swatches;
void Delta;
