"use client";
import { useEffect, useState } from "react";
import { Wordmark } from "@/snob/components/Brand";
import { LOOK } from "../looks";
import { PERSONAS, type PersonaId } from "../persona";
import type { JuryStats, LookStat } from "../stats";
import { thumb } from "./bits";

// Validated on the #dae5f3 card surface (dataviz validator: all checks pass).
const JURY = "#2f55c8";
const SNOB = "#e04a1c";

export default function Results() {
  const [stats, setStats] = useState<JuryStats | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [view, setView] = useState<"chart" | "table">("chart");
  const load = () => {
    fetch(`/api/jury/stats?t=${Date.now()}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error === "storage" ? "Storage isn't connected yet." : "Couldn't load results.");
        setStats(d);
        setErr(null);
      })
      .catch((e) => setErr(e.message));
  };
  useEffect(load, []);

  const rows = stats ? [...stats.looks].sort((a, b) => b.snob - a.snob) : [];
  const ready = rows.filter((l) => stats && l.n >= stats.minN && l.median != null);
  const worst = [...ready].sort((a, b) => Math.abs(b.snob - b.median!) - Math.abs(a.snob - a.median!))[0];

  return (
    <main className="min-h-[100dvh] bg-bg">
      <div className="mx-auto max-w-[880px] px-5 py-8">
        <header className="flex items-center justify-between">
          <a href="/jury" aria-label="Back to the jury">
            <Wordmark size={16} />
          </a>
          <button onClick={load} className="tap t-label text-ink-2 underline underline-offset-4">
            Refresh
          </button>
        </header>
        <div className="t-label text-ink-2 mt-8">Blind jury · Ballot 001 · calibration</div>
        <h1 className="t-display text-[clamp(40px,8vw,64px)] mt-2">
          Critic vs. jury<span className="text-flare">.</span>
        </h1>
        <p className="text-[15px] text-ink-2 mt-3 max-w-[60ch] leading-snug">
          Where SNOB&apos;s critic agrees with real people, and where it doesn&apos;t. A look gets a jury median once {stats?.minN ?? 5} people have rated it.
          Treat small samples as hints, not verdicts.
        </p>

        {err && <p className="mt-8 text-flare">{err}</p>}

        {stats && (
          <>
            <dl className="grid grid-cols-2 sm:grid-cols-4 mt-8 border-t-2 border-ink">
              {(
                [
                  ["Ballots", String(stats.ballots)],
                  ["Waitlist", stats.waitlist == null ? "—" : String(stats.waitlist)],
                  ["Avg gap", stats.mae == null ? "—" : `${stats.mae} pts`],
                  ["Rank agreement", stats.spearman == null ? "—" : stats.spearman.toFixed(2)],
                ] as const
              ).map(([k, v], i) => (
                <div key={k} className={`py-4 border-b border-line ${i % 2 ? "pl-4 border-l" : ""} ${i === 2 ? "sm:pl-4 sm:border-l" : ""}`}>
                  <dt className="t-label text-ink-2">{k}</dt>
                  <dd className="t-cond text-[54px] leading-[0.85] mt-2 t-num">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="t-label text-ink-3 mt-2 leading-relaxed">
              Avg gap: mean distance between SNOB and the jury median. Rank agreement: Spearman ρ (1 = same order, 0 = unrelated, −1 = opposite).
            </p>

            {worst && (
              <p className="t-wide text-[20px] leading-[1.15] mt-8 max-w-[34ch]">
                Biggest gap: {LOOK[worst.id].name}. SNOB {worst.snob}, jury {Math.round(worst.median!)}.{" "}
                <span className="text-ink-2">{worst.snob > worst.median! ? "The critic may be too generous here." : "The critic may be too harsh here."}</span>
              </p>
            )}

            <div className="mt-10 flex items-center justify-between gap-4 flex-wrap">
              <h2 className="t-wide text-[18px] uppercase">Look by look</h2>
              <div className="flex rounded-full p-1 bg-bg-2" role="tablist" aria-label="View">
                {(["chart", "table"] as const).map((v) => (
                  <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)} className={`tap h-8 px-4 rounded-full t-label ${view === v ? "bg-ink text-bg" : "text-ink-2"}`}>
                    {v}
                  </button>
                ))}
              </div>
            </div>
            {view === "chart" ? <DotPlot rows={rows} minN={stats.minN} /> : <Table rows={rows} minN={stats.minN} />}

            <h2 className="t-wide text-[18px] uppercase mt-12">Critic types so far</h2>
            <Personas counts={stats.personas} total={stats.ballots} />

            <Exports />
            <p className="t-label text-ink-3 mt-8">Updated {new Date(stats.updatedAt).toLocaleString()}</p>
          </>
        )}
      </div>
    </main>
  );
}

function DotPlot({ rows, minN }: { rows: LookStat[]; minN: number }) {
  const [hover, setHover] = useState<string | null>(null);
  const W = 100; // percentage space for the plot column
  return (
    <div className="mt-4 bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap gap-x-5 gap-y-1.5 t-label text-ink-2 mb-4" aria-hidden>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rotate-45" style={{ background: SNOB }} /> SNOB critic
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full" style={{ background: JURY }} /> Jury median
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-5 h-1.5 rounded-full" style={{ background: JURY, opacity: 0.3 }} /> Middle half of the jury
        </span>
      </div>
      <div className="grid grid-cols-[minmax(92px,150px)_1fr] gap-x-3">
        <div />
        <div className="relative h-5">
          {[0, 25, 50, 75, 100].map((t) => (
            <span key={t} className="absolute -translate-x-1/2 t-label text-ink-3" style={{ left: `${(t / 100) * W}%`, fontSize: 9.5 }}>
              {t}
            </span>
          ))}
        </div>
        {rows.map((l) => {
          const has = l.n >= minN && l.median != null;
          const on = hover === l.id;
          return (
            <div key={l.id} className="contents">
              <div className="flex items-center gap-2 min-w-0 h-11">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={thumb(LOOK[l.id].fit)} alt="" className="w-6 h-9 object-cover shrink-0" />
                <span className="text-[12.5px] font-semibold truncate">{LOOK[l.id].name}</span>
              </div>
              <div
                className="relative h-11 cursor-default"
                onMouseEnter={() => setHover(l.id)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(l.id)}
                onBlur={() => setHover(null)}
                tabIndex={0}
                aria-label={`${LOOK[l.id].name}: SNOB ${l.snob}${has ? `, jury median ${l.median}, middle half ${l.q1} to ${l.q3}, ${l.n} ratings` : `, ${l.n} ratings so far`}`}
              >
                {[0, 25, 50, 75, 100].map((t) => (
                  <div key={t} className="absolute top-0 bottom-0 w-px bg-line-2" style={{ left: `${t}%` }} />
                ))}
                <div className="absolute left-0 right-0 top-1/2 h-px bg-line" />
                {has && <div className="absolute top-1/2 -translate-y-1/2 h-[7px] rounded-full" style={{ left: `${l.q1}%`, width: `${Math.max(1, l.q3! - l.q1!)}%`, background: JURY, opacity: 0.3 }} />}
                {has && <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[11px] h-[11px] rounded-full" style={{ left: `${l.median}%`, background: JURY, boxShadow: "0 0 0 2px var(--surface)" }} />}
                <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[10px] h-[10px] rotate-45" style={{ left: `${l.snob}%`, background: SNOB, boxShadow: "0 0 0 2px var(--surface)" }} />
                {on && (
                  <div className="absolute z-10 bottom-[calc(100%-4px)] -translate-x-1/2 bg-ink text-bg px-3 py-2 text-[12px] leading-snug whitespace-nowrap pointer-events-none" style={{ left: `${Math.min(80, Math.max(20, l.snob))}%` }}>
                    <div className="font-semibold">{LOOK[l.id].name}</div>
                    <div>SNOB {l.snob}</div>
                    <div>{has ? `Jury median ${l.median} · middle half ${l.q1}–${l.q3}` : "Jury median: not enough ratings"}</div>
                    <div className="opacity-70">{l.n} rating{l.n === 1 ? "" : "s"}</div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Table({ rows, minN }: { rows: LookStat[]; minN: number }) {
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full text-[13.5px] t-num">
        <thead>
          <tr className="text-left border-b-2 border-ink">
            {["Look", "SNOB", "Jury median", "Middle half", "Ratings", "Gap", "Read"].map((h) => (
              <th key={h} className="t-label py-2 pr-3 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((l) => {
            const has = l.n >= minN && l.median != null;
            const gap = has ? Math.round(l.snob - l.median!) : null;
            return (
              <tr key={l.id} className="border-b border-line">
                <td className="py-2.5 pr-3 font-semibold">{LOOK[l.id].name}</td>
                <td className="pr-3">{l.snob}</td>
                <td className="pr-3">{has ? l.median : "—"}</td>
                <td className="pr-3">{has ? `${l.q1}–${l.q3}` : "—"}</td>
                <td className="pr-3">{l.n}</td>
                <td className="pr-3">{gap == null ? "—" : gap > 0 ? `+${gap}` : gap}</td>
                <td className="text-ink-2">{gap == null ? "Collecting" : Math.abs(gap) <= 5 ? "In line" : gap > 0 ? "SNOB generous" : "SNOB harsh"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Personas({ counts, total }: { counts: Record<string, number>; total: number }) {
  const list = (Object.keys(PERSONAS) as PersonaId[]).map((id) => ({ id, n: counts[id] ?? 0 })).sort((a, b) => b.n - a.n);
  const max = Math.max(1, ...list.map((x) => x.n));
  return (
    <ul className="mt-4 space-y-2.5">
      {list.map((p) => (
        <li key={p.id} className="grid grid-cols-[140px_1fr_64px] items-center gap-3">
          <span className="t-wide text-[12.5px] uppercase truncate">{PERSONAS[p.id].name}</span>
          <div className="h-3 bg-bg-2">
            <div className="h-full bg-ink rounded-r-[3px]" style={{ width: `${(p.n / max) * 100}%` }} />
          </div>
          <span className="text-[13px] text-right t-num">
            {p.n} {total ? <span className="text-ink-3">· {Math.round((p.n / total) * 100)}%</span> : null}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Exports() {
  return (
    <form action="/api/jury/export" method="post" className="mt-12 bg-ink text-bg p-5">
      <div className="t-wide text-[15px] uppercase">Download the data</div>
      <p className="text-[13.5px] opacity-70 mt-1 leading-snug">The waitlist has names, emails and phone numbers, so it needs the admin key. Ballots are anonymous.</p>
      <label className="block mt-4">
        <span className="t-label opacity-70">Admin key</span>
        <input name="key" type="password" autoComplete="off" required className="mt-1 w-full h-11 bg-transparent border-b-2 border-bg/60 text-[16px] outline-none focus:border-flare" />
      </label>
      <div className="mt-4 flex flex-wrap gap-2.5">
        <button name="what" value="waitlist" className="tap h-11 px-5 rounded-full bg-flare text-midnight t-wide text-[12px] uppercase tracking-[0.06em]">
          Waitlist CSV
        </button>
        <button name="what" value="ballots" className="tap h-11 px-5 rounded-full shadow-[inset_0_0_0_1.5px_currentColor] t-wide text-[12px] uppercase tracking-[0.06em]">
          Ballots CSV
        </button>
      </div>
    </form>
  );
}
