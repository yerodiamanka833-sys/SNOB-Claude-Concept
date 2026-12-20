import { LOOKS, snobTotal } from "./looks";

export type LookStat = { id: string; snob: number; n: number; median: number | null; q1: number | null; q3: number | null; mean: number | null };
export type JuryStats = {
  ballots: number;
  waitlist: number | null;
  looks: LookStat[];
  personas: Record<string, number>;
  /** mean absolute gap between SNOB and the human median, across looks with ≥ MIN_N ratings */
  mae: number | null;
  /** rank agreement between SNOB and the human medians (−1…1) */
  spearman: number | null;
  minN: number;
  updatedAt: string;
};

export const MIN_N = 5;

function quantile(sorted: number[], q: number) {
  if (!sorted.length) return null;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return Math.round((sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo)) * 10) / 10;
}

function ranks(xs: number[]) {
  const idx = xs.map((x, i) => [x, i] as const).sort((a, b) => a[0] - b[0]);
  const r = new Array<number>(xs.length);
  for (let i = 0; i < idx.length; ) {
    let j = i;
    while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++;
    for (let k = i; k <= j; k++) r[idx[k][1]] = (i + j) / 2 + 1;
    i = j + 1;
  }
  return r;
}
function pearson(a: number[], b: number[]) {
  const ma = a.reduce((s, x) => s + x, 0) / a.length;
  const mb = b.reduce((s, x) => s + x, 0) / b.length;
  let n = 0, da = 0, db = 0;
  for (let i = 0; i < a.length; i++) {
    n += (a[i] - ma) * (b[i] - mb);
    da += (a[i] - ma) ** 2;
    db += (b[i] - mb) ** 2;
  }
  return da && db ? n / Math.sqrt(da * db) : null;
}

export function computeStats(ballots: { ratings: Record<string, number>; persona: string }[], waitlist: number | null): JuryStats {
  const personas: Record<string, number> = {};
  for (const b of ballots) personas[b.persona] = (personas[b.persona] ?? 0) + 1;
  const looks: LookStat[] = LOOKS.map((l) => {
    const xs = ballots.map((b) => b.ratings[l.id]).filter((x): x is number => typeof x === "number").sort((a, b) => a - b);
    return {
      id: l.id,
      snob: snobTotal(l),
      n: xs.length,
      median: quantile(xs, 0.5),
      q1: quantile(xs, 0.25),
      q3: quantile(xs, 0.75),
      mean: xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : null,
    };
  });
  const ready = looks.filter((l) => l.n >= MIN_N && l.median != null);
  const mae = ready.length ? Math.round((ready.reduce((a, l) => a + Math.abs(l.snob - l.median!), 0) / ready.length) * 10) / 10 : null;
  const rho = ready.length >= 4 ? pearson(ranks(ready.map((l) => l.snob)), ranks(ready.map((l) => l.median!))) : null;
  return {
    ballots: ballots.length,
    waitlist,
    looks,
    personas,
    mae,
    spearman: rho == null ? null : Math.round(rho * 100) / 100,
    minN: MIN_N,
    updatedAt: new Date().toISOString(),
  };
}
