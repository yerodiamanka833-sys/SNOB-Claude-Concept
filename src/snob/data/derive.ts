import { avg, clamp, hash, rng, round1 } from "../lib/rand";
import { DEMO_DATE, addDays, dow } from "../lib/time";
import { CATEGORIES, catsFor } from "./critic";
import { getFit } from "./fits";
import type { Submission, Vote } from "../store";
import {
  ALIGNMENT,
  CITY_PLAYERS,
  DECK,
  FRIENDS,
  ME_BASE,
  ME_ID,
  MY_HISTORY,
  SEED_GROUPS,
  TODAY_POSTS,
  bestThree,
  cityRankFor,
  dayIndex,
  person,
  weekScores,
  type Group,
  type Person,
} from "./world";

/* ───────── Your scores ───────── */

export function myWeek(sub: Submission | null) {
  const base = weekScores(ME_ID);
  return sub ? [...base, { date: DEMO_DATE, score: sub.score, fitId: sub.fitId }] : base;
}

export function scoresFor(pid: string, sub: Submission | null, includeToday = true) {
  const w = pid === ME_ID ? myWeek(sub) : weekScores(pid);
  return includeToday ? w : w.filter((d) => d.date !== DEMO_DATE);
}

/* ───────── League standings (best three of the week) ───────── */

export type Row = {
  pid: string;
  top: number[];
  avg: number;
  count: number;
  rank: number;
  prevRank: number;
  postedToday: boolean;
  todayScore: number | null;
};

/** League order: best-three average; ties go to the higher single fit, then to whoever posted more. */
const r1 = (n: number) => Math.round(n * 10) / 10;
export function compareRows(a: { avg: number; top: number[]; count: number }, b: { avg: number; top: number[]; count: number }) {
  return r1(b.avg) - r1(a.avg) || (b.top[0] ?? 0) - (a.top[0] ?? 0) || b.count - a.count;
}

export function standings(group: Group, sub: Submission | null): Row[] {
  const calc = (includeToday: boolean) =>
    group.members
      .map((pid) => {
        const s = scoresFor(pid, sub, includeToday);
        const b = bestThree(s.map((x) => x.score));
        const t = s.find((x) => x.date === DEMO_DATE);
        return { pid, top: b.top, avg: b.avg, count: s.length, postedToday: !!t, todayScore: t?.score ?? null };
      })
      .sort(compareRows);
  const prev = calc(false);
  const now = calc(true);
  return now.map((r, i) => ({ ...r, rank: i + 1, prevRank: prev.findIndex((p) => p.pid === r.pid) + 1 }));
}

/**
 * The exact scores that matter today (best-three math), most valuable first.
 * Each rung is the lowest score that lifts you to `rank`. When that score only
 * draws level on the rounded average, `tieWith` names the rival and the rung
 * after it is the score that wins outright. Ties break on the higher single
 * fit, then on who posted more (see compareRows).
 */
export type Rung = { score: number; rank: number; tieWith: string | null; avg: number };
export function stakes(group: Group, sub: Submission | null): Rung[] {
  if (sub) return [];
  const others = standings(group, null).filter((r) => r.pid !== ME_ID);
  const mine = scoresFor(ME_ID, null, false).map((x) => x.score);
  const myNow = bestThree(mine);
  const place = (s: number | null) => {
    const b = s == null ? myNow : bestThree([...mine, s]);
    const me = { pid: ME_ID, avg: b.avg, top: b.top, count: mine.length + (s == null ? 0 : 1) };
    const order = [...others, me].sort(compareRows);
    const i = order.findIndex((r) => r.pid === ME_ID);
    const below = order[i + 1];
    const tieWith = below && r1(below.avg) === r1(me.avg) ? below.pid : null;
    return { rank: i + 1, tieWith, avg: b.avg };
  };
  const rungs: Rung[] = [];
  let prev = place(null);
  for (let s = 40; s <= 100; s++) {
    const p = place(s);
    const better = p.rank < prev.rank;
    const untied = p.rank === prev.rank && prev.tieWith && !p.tieWith;
    if (better || untied) rungs.push({ score: s, rank: p.rank, tieWith: p.tieWith ? person(p.tieWith).name.split(" ")[0] : null, avg: p.avg });
    prev = p;
  }
  // Best outcome first; for each rank keep the tie rung and the outright rung.
  return rungs.filter((r) => r.score <= 99).sort((a, b) => a.rank - b.rank || b.score - a.score);
}

/* ───────── Your human verdict (simulated live votes) ───────── */

export function liveVerdict(sub: Submission, now: number) {
  const secs = Math.max(0, (now - sub.committedAt) / 1000);
  const votes = Math.min(212, Math.floor(3 + secs * 0.85));
  const r = rng("verdict" + sub.fitId);
  const final = clamp(Math.round(100 / (1 + Math.exp(-(sub.score - 74) / 8)) + (r() - 0.5) * 14), 12, 96);
  const wobble = Math.sin(secs / 3) * Math.max(0, 14 - votes / 6);
  return { votes, approval: clamp(Math.round(final + wobble), 5, 98), final };
}

/* ───────── Stats ───────── */

export function myHistory(sub: Submission | null) {
  const h = MY_HISTORY.map((x) => ({ ...x }));
  if (sub) h.push({ date: DEMO_DATE, fitId: sub.fitId, score: sub.score, approval: liveVerdict(sub, Date.now()).final, votes: 0, prediction: sub.prediction });
  return h;
}

export function myStats(sub: Submission | null) {
  const h = myHistory(sub);
  const start30 = addDays(DEMO_DATE, -30);
  const last30 = h.filter((x) => x.date > start30);
  const scores = h.map((x) => x.score);
  // streaks
  const dates = new Set(h.map((x) => x.date));
  let streak = 0;
  let d = sub ? DEMO_DATE : addDays(DEMO_DATE, -1);
  while (dates.has(d)) {
    streak++;
    d = addDays(d, -1);
  }
  let best = 0;
  let run = 0;
  let cur = h[0]?.date;
  const sorted = [...dates].sort();
  sorted.forEach((x, i) => {
    run = i && addDays(sorted[i - 1], 1) === x ? run + 1 : 1;
    best = Math.max(best, run);
    cur = x;
  });
  void cur;
  const byDow = [1, 2, 3, 4, 5, 6, 0].map((wd) => {
    const s = h.filter((x) => dow(x.date) === wd).map((x) => x.score);
    return { label: ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"][wd], avg: avg(s), min: s.length ? Math.min(...s) : 0, max: s.length ? Math.max(...s) : 0, n: s.length };
  });
  const sat = byDow[5].avg;
  const others = avg(h.filter((x) => dow(x.date) !== 6).map((x) => x.score));
  const cats = CATEGORIES.map((c) => Math.round(avg(h.map((x) => catsFor(x.fitId + x.date, x.score)[c.id]))));
  // palette: most common clothing colors across your archive
  const colorCount: Record<string, number> = {};
  h.forEach((x) => getFit(x.fitId).palette?.slice(0, 2).forEach((c) => (colorCount[c] = (colorCount[c] ?? 0) + 1)));
  const palette = Object.entries(colorCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([c]) => c);
  const tags: Record<string, number> = {};
  h.forEach((x) => getFit(x.fitId).styleTags?.forEach((t) => (tags[t] = (tags[t] ?? 0) + 1)));
  const topTags = Object.entries(tags)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([t]) => t);
  return {
    avg30: round1(avg(last30.map((x) => x.score))),
    avgPrev30: round1(avg(h.filter((x) => x.date <= start30 && x.date > addDays(start30, -30)).map((x) => x.score))),
    pb: Math.max(...scores),
    pbDate: h.find((x) => x.score === Math.max(...scores))?.date ?? DEMO_DATE,
    approval: Math.round(avg(h.map((x) => x.approval))),
    logged: h.length,
    above85: h.filter((x) => x.score >= 85).length,
    above90: h.filter((x) => x.score >= 90).length,
    streak,
    bestStreak: Math.max(best, 23),
    titles: SEED_GROUPS.reduce((n, g) => n + g.champions.filter((c) => c.personId === ME_ID).length, 0),
    weeksPlayed: 7,
    winRate: 58,
    byDow,
    satBonus: Math.round(sat - others),
    cats,
    palette,
    topTags,
    history: h,
    calledIt: h.filter((x) => Math.abs(x.prediction - x.score) <= 1).length,
  };
}

/* ───────── Ratings & boards ───────── */

export function ratingDeltas(votes: Record<string, Vote>) {
  const out: Record<string, number> = {};
  DECK.forEach((d) => {
    const v = votes[d.id];
    if (!v) return;
    const k = v === "ovation" ? 22 : v === "yes" ? 6 + (hash(d.id) % 5) : -(4 + (hash(d.id) % 4));
    out[d.ownerId] = (out[d.ownerId] ?? 0) + k;
  });
  return out;
}

export function myRating(sub: Submission | null) {
  if (!sub) return ME_BASE.rating;
  const v = liveVerdict(sub, Date.now());
  return ME_BASE.rating + Math.round((v.approval - 55) * 0.28 * Math.min(1, v.votes / 60));
}

export type BoardRow = Person & { rank: number; base: number; delta: number; isMe?: boolean; friend?: boolean };

export function cityBoard(votes: Record<string, Vote>, sub: Submission | null, me: { name: string; handle: string }): BoardRow[] {
  const d = ratingDeltas(votes);
  const base = [...CITY_PLAYERS.map((p) => ({ ...p })), ...FRIENDS.map((p) => ({ ...p, friend: true })), { ...ME_BASE, name: me.name, handle: me.handle, isMe: true, rating: myRating(sub) }];
  const baseRank = [...base].sort((a, b) => b.rating - a.rating).map((p) => p.id);
  const withD = base.map((p) => ({ ...p, rating: p.rating + (d[p.id] ?? 0) }));
  const sorted = withD.sort((a, b) => b.rating - a.rating);
  // the generated board is the top of a 41k-player city; scale positions beyond it
  return sorted.map((p, i) => {
    const rank = i + 1;
    return { ...p, rank, base: baseRank.indexOf(p.id) + 1, delta: baseRank.indexOf(p.id) + 1 - rank } as BoardRow;
  });
}

export function myCityRank(board: BoardRow[]) {
  const me = board.find((r) => r.isMe)!;
  // board holds the top ~180 of the city; your position is real within it
  return me ? me.rank : cityRankFor(ME_BASE.rating);
}

/* ───────── Taste ───────── */

export function taste(votes: Record<string, Vote>) {
  const cast = DECK.filter((d) => votes[d.id]);
  const agree = cast.map((d) => (votes[d.id] === "no" ? 100 - d.approval : d.approval));
  const agreement = cast.length ? Math.round(avg(agree)) : 64;
  const align = FRIENDS.map((f) => {
    if (!cast.length) return { pid: f.id, pct: ALIGNMENT[f.id] };
    const same = cast.filter((d) => (votes[d.id] !== "no") === d.friendYes[f.id]).length;
    const live = (same / cast.length) * 100;
    // blend live ballot with season history
    return { pid: f.id, pct: Math.round(ALIGNMENT[f.id] * 0.7 + live * 0.3) };
  }).sort((a, b) => b.pct - a.pct);
  const yesTags: Record<string, number> = {};
  cast.filter((d) => votes[d.id] !== "no").forEach((d) => getFit(d.fitId).styleTags?.forEach((t) => (yesTags[t] = (yesTags[t] ?? 0) + 1)));
  const favTags = Object.entries(yesTags)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([t]) => t);
  const contrarian = 100 - agreement;
  const archetype =
    contrarian > 48 ? "Certified Contrarian" : contrarian > 38 ? "Contrarian Classicist" : contrarian > 28 ? "Selective Traditionalist" : "Voice of the People";
  return { cast: cast.length, agreement, contrarian, align, favTags: favTags.length ? favTags : ["tailored", "outerwear", "neutral"], archetype };
}

export const friendsFeed = () => TODAY_POSTS;
export const firstName = (pid: string, meName: string) => (pid === ME_ID ? meName : person(pid).name.split(" ")[0]);
export const nameOf = (pid: string, meName: string) => (pid === ME_ID ? meName : person(pid).name);
export { dayIndex };
