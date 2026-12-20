"use client";
/* eslint-disable @next/next/no-img-element */
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { DIMENSIONS, LOOK, snobTotal, tierName } from "../looks";
import type { JuryStats } from "../stats";
import { thumb } from "./bits";
import { ease } from "./Story";

/**
 * "See all ten": a sheet over the story with every look, your score, SNOB's
 * score, the jury median once there are enough ballots, and the full SNOB
 * Index breakdown per look.
 */
export function Breakdown({
  open,
  onClose,
  order,
  ratings,
  saved,
}: {
  open: boolean;
  onClose: () => void;
  order: string[];
  ratings: Record<string, number>;
  saved: boolean;
}) {
  const [stats, setStats] = useState<JuryStats | null>(null);
  const [row, setRow] = useState<string | null>(null);
  useEffect(() => {
    if (!open || stats) return;
    fetch("/api/jury/stats")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && !d.error && setStats(d))
      .catch(() => {});
  }, [open, stats]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, onClose]);
  const crowd = (id: string) => {
    const l = stats?.looks.find((x) => x.id === id);
    return l && l.n >= (stats?.minN ?? 5) ? l : null;
  };
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="sheet"
          className="absolute inset-0 z-40"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          data-interactive
        >
          <button
            className="absolute inset-0 bg-midnight/40 backdrop-blur-[2px]"
            onClick={onClose}
            aria-label="Close"
            tabIndex={-1}
          />
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-label="How SNOB scored all ten"
            className="absolute inset-x-0 bottom-0 top-[calc(env(safe-area-inset-top)+28px)] rounded-t-[28px] bg-bg text-ink flex flex-col"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ duration: 0.45, ease }}
          >
            <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-line">
              <div>
                <div className="t-label text-ink-2">The reveal</div>
                <h2 className="t-display text-[22px] mt-1">How SNOB scored them</h2>
              </div>
              <button
                onClick={onClose}
                autoFocus
                className="tap w-10 h-10 rounded-full bg-ink/8 grid place-items-center"
                aria-label="Close"
              >
                <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
                  <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="2" />
                </svg>
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pb-[calc(env(safe-area-inset-bottom)+28px)]">
              <p className="text-[14px] text-ink-2 mt-4 leading-snug">
                The critic scores on the SNOB Index: six categories, 100
                points. Tap a look for the full breakdown.
              </p>
              <Legend hasCrowd={!!stats && stats.looks.some((l) => l.n >= stats.minN)} />
              <ul className="mt-2 border-t border-line">
                {order.map((id, i) => (
                  <LookRow
                    key={id}
                    n={i + 1}
                    id={id}
                    you={ratings[id]}
                    crowd={crowd(id)}
                    open={row === id}
                    onToggle={() => setRow(row === id ? null : id)}
                  />
                ))}
              </ul>
              <p className="t-label text-ink-3 mt-3 leading-relaxed">
                {stats
                  ? stats.ballots >= 1
                    ? `${stats.ballots} ballot${stats.ballots === 1 ? "" : "s"} in so far. Jury medians appear once a look has ${stats.minN} ratings.`
                    : "You're one of the first. Jury medians appear as ballots come in."
                  : "Jury medians appear as ballots come in."}
                {!saved && " Your ballot didn't reach us, but your verdict still counts here."}
              </p>
              <IndexExplainer />
            </div>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export const article = (n: number) =>
  n === 8 || n === 11 || n === 18 || (n >= 80 && n <= 89) ? "an" : "a";

function Legend({ hasCrowd }: { hasCrowd: boolean }) {
  return (
    <div
      className="flex items-center gap-4 mt-5 t-label text-ink-2"
      aria-hidden
    >
      <span className="flex items-center gap-1.5">
        <span className="w-2.5 h-2.5 rounded-full bg-ink" /> You
      </span>
      <span className="flex items-center gap-1.5">
        <span className="w-2.5 h-2.5 rotate-45 bg-flare" /> SNOB
      </span>
      {hasCrowd && (
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full shadow-[inset_0_0_0_2px_var(--ink)]" />{" "}
          Jury median
        </span>
      )}
    </div>
  );
}

function LookRow({
  n,
  id,
  you,
  crowd,
  open,
  onToggle,
}: {
  n: number;
  id: string;
  you: number;
  crowd: { median: number | null; n: number } | null;
  open: boolean;
  onToggle: () => void;
}) {
  const l = LOOK[id];
  const snob = snobTotal(l);
  const diff = you - snob;
  return (
    <li className="border-b border-line">
      <button
        onClick={onToggle}
        aria-expanded={open}
        className="tap w-full text-left flex gap-3.5 py-3.5"
      >
        <div className="w-[52px] h-[78px] shrink-0 bg-bg-3 overflow-hidden">
          <img
            src={thumb(l.fit)}
            alt=""
            className="w-full h-full object-cover"
            loading="lazy"
          />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline justify-between gap-2">
            <span className="t-wide text-[15px] uppercase truncate">
              <span className="t-label text-ink-3 mr-1.5">
                {String(n).padStart(2, "0")}
              </span>
              {l.name}
            </span>
            <span className="t-label text-ink-3 shrink-0">
              {open ? "Close" : "Why?"}
            </span>
          </div>
          <Strip you={you} snob={snob} crowd={crowd?.median ?? null} />
          <div className="flex items-baseline gap-3 mt-1 text-[12.5px] text-ink-2 t-num">
            <span>
              You <b className="text-ink">{you}</b>
            </span>
            <span>
              SNOB <b className="text-ink">{snob}</b>
            </span>
            {crowd?.median != null && (
              <span>
                Jury <b className="text-ink">{Math.round(crowd.median)}</b>
              </span>
            )}
            <span className="ml-auto t-label" style={{ fontSize: 9.5 }}>
              {Math.abs(diff) <= 5
                ? "Same page"
                : diff > 0
                  ? `You +${diff}`
                  : `You ${diff}`}
            </span>
          </div>
        </div>
      </button>
      {open && (
        <div className="pb-5 -mt-1">
          <p className="t-critic text-[21px] leading-[1.15]">
            &ldquo;{l.verdict}&rdquo;
          </p>
          <div className="mt-4 space-y-2">
            {DIMENSIONS.map((d) => (
              <div key={d.id} className="flex items-center gap-3">
                <span className="t-label text-ink-2 w-[78px] shrink-0">
                  {d.name}
                </span>
                <div className="flex-1 h-[6px] bg-ink-4 relative">
                  <div
                    className="absolute inset-y-0 left-0 bg-ink"
                    style={{ width: `${(l.snob[d.id] / d.max) * 100}%` }}
                  />
                </div>
                <span className="t-label w-11 text-right t-num">
                  {l.snob[d.id]}/{d.max}
                </span>
              </div>
            ))}
          </div>
          <dl className="mt-4 grid grid-cols-[56px_1fr] gap-y-1.5 text-[13.5px] leading-snug">
            <dt className="text-up font-bold">+</dt>
            <dd>{l.worked}</dd>
            <dt className="text-flare font-bold">−</dt>
            <dd>{l.hurt}</dd>
            <dt className="t-label pt-[2px]">Fix</dt>
            <dd>{l.fix}</dd>
            <dt className="t-label pt-[2px]">Off to</dt>
            <dd className="text-ink-2">{l.destination}</dd>
          </dl>
          <div className="t-label text-ink-3 mt-3">
            SNOB {snob} · {tierName(snob)}
          </div>
        </div>
      )}
    </li>
  );
}

/** A 0–100 rule with the three opinions on it. */
function Strip({
  you,
  snob,
  crowd,
}: {
  you: number;
  snob: number;
  crowd: number | null;
}) {
  return (
    <div
      className="relative h-5 mt-2"
      role="img"
      aria-label={`You ${you}, SNOB ${snob}${crowd != null ? `, jury median ${Math.round(crowd)}` : ""}`}
    >
      <div className="absolute left-0 right-0 top-1/2 h-px bg-ink-4" />
      {[0, 50, 100].map((t) => (
        <div
          key={t}
          className="absolute top-1/2 -translate-y-1/2 w-px h-2 bg-ink-4"
          style={{ left: `${t}%` }}
        />
      ))}
      <div
        className="absolute top-1/2 h-[2px] -translate-y-1/2 bg-ink-3"
        style={{
          left: `${Math.min(you, snob)}%`,
          width: `${Math.abs(you - snob)}%`,
        }}
      />
      {crowd != null && (
        <div
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[11px] h-[11px] rounded-full bg-bg shadow-[inset_0_0_0_2px_var(--ink)]"
          style={{ left: `${crowd}%` }}
        />
      )}
      <div
        className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[10px] h-[10px] rotate-45 bg-flare shadow-[0_0_0_2px_var(--bg)]"
        style={{ left: `${snob}%` }}
      />
      <div
        className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[11px] h-[11px] rounded-full bg-ink shadow-[0_0_0_2px_var(--bg)]"
        style={{ left: `${you}%` }}
      />
    </div>
  );
}

function IndexExplainer() {
  return (
    <details className="mt-6 group bg-surface">
      <summary className="tap cursor-pointer list-none flex items-center justify-between px-4 py-3.5">
        <span className="t-wide text-[13px] uppercase">
          How the critic scores
        </span>
        <span className="t-label text-ink-2 group-open:hidden">Open</span>
        <span className="t-label text-ink-2 hidden group-open:inline">
          Close
        </span>
      </summary>
      <div className="px-4 pb-4">
        <ul className="space-y-2.5">
          {DIMENSIONS.map((d) => (
            <li key={d.id} className="flex gap-3">
              <span className="t-cond text-[22px] w-8 shrink-0 t-num">
                {d.max}
              </span>
              <div>
                <div className="t-wide text-[13px] uppercase">{d.name}</div>
                <div className="text-[13px] text-ink-2 leading-snug">
                  {d.asks}
                </div>
              </div>
            </li>
          ))}
        </ul>
        <p className="text-[13px] text-ink-2 leading-snug mt-4">
          Never scored: bodies, faces, attractiveness, price tags, logos or
          where the photo was taken. These weights are experimental. Your ballot
          is how we test them.
        </p>
      </div>
    </details>
  );
}

