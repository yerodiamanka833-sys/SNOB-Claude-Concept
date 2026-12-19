/**
 * The seeded SNOB world — fictional people, leagues, history and city boards.
 * Everything is deterministic so the prototype behaves identically on every load.
 * All people, scores and votes are simulated demonstration data.
 */
import { FIT, FITS, type Fit } from "./fits";
import { avg, clamp, hash, rng, round1 } from "../lib/rand";
import { DEMO_DATE, addDays, dow } from "../lib/time";

/* ───────────────────────── People ───────────────────────── */

export type Person = {
  id: string;
  name: string;
  handle: string;
  hood: string;
  rating: number;
  skill: number;
  style: string;
  /** emoji-free monogram */
  mono?: string;
};

export const ME_ID = "me";

export const ME_BASE: Person = {
  id: ME_ID,
  name: "Yero",
  handle: "yero",
  hood: "Hyde Park",
  rating: 2236,
  skill: 85,
  style: "The Quiet Overachiever",
};

export const FRIENDS: Person[] = [
  { id: "maya", name: "Maya Okafor", handle: "maya.ok", hood: "West Loop", rating: 2291, skill: 88, style: "Sharp minimalist" },
  { id: "luca", name: "Luca Moretti", handle: "luca.m", hood: "Gold Coast", rating: 2344, skill: 89, style: "Soft tailoring" },
  { id: "kemi", name: "Kemi Bello", handle: "kemib", hood: "Bronzeville", rating: 2208, skill: 86, style: "Maximalist with a plan" },
  { id: "priya", name: "Priya Raman", handle: "priyaaa", hood: "Lincoln Park", rating: 2163, skill: 85, style: "Color theorist" },
  { id: "noor", name: "Noor Haddad", handle: "noorhaddad", hood: "Hyde Park", rating: 2047, skill: 83, style: "New prep" },
  { id: "jordan", name: "Jordan Reyes", handle: "jrdn", hood: "Pilsen", rating: 1984, skill: 81, style: "Streetwear lifer" },
  { id: "devin", name: "Devin Park", handle: "devinpk", hood: "River North", rating: 1893, skill: 79, style: "Athleisure apologist" },
  { id: "zoe", name: "Zoe Kim", handle: "zoe.k", hood: "Hyde Park", rating: 1815, skill: 80, style: "Thrift-store minimalist" },
  { id: "theo", name: "Theo Lindqvist", handle: "theo.l", hood: "Wicker Park", rating: 1742, skill: 77, style: "Vintage hunter" },
  { id: "sam", name: "Sam Adeyemi", handle: "samadeyemi", hood: "Logan Square", rating: 1618, skill: 74, style: "Workwear uniform" },
  { id: "ari", name: "Ari Cohen", handle: "aric", hood: "Andersonville", rating: 1552, skill: 72, style: "Graphic tees, earnestly" },
  { id: "wes", name: "Wes Tran", handle: "westran", hood: "Uptown", rating: 1431, skill: 68, style: "Fleece-forward" },
];

const FIRST = ["Sade", "Kai", "Amara", "Milo", "Nia", "Omar", "Wren", "Ines", "Jae", "Rafa", "Talia", "Hugo", "Esme", "Malik", "Rosa", "Leo", "Chidi", "Oona", "Remy", "Yara", "Nico", "Iris", "Bo", "Femi", "Lior", "Mina", "Quinn", "Dani", "Ezra", "Hana", "Tomas", "Zara", "Cam", "Ugo", "Vera", "Paz", "Jonah", "Kira", "Siddh", "Gia", "Arlo", "Noa", "Teo", "Lux", "Ama", "Rui", "Sol", "Dev"];
const LAST = ["W", "M", "O", "A", "K", "R", "T", "L", "B", "D", "N", "S", "C", "V", "H", "P", "E", "F", "G", "J", "Y", "Z"];
export const HOODS = ["West Loop", "Wicker Park", "Logan Square", "Pilsen", "Gold Coast", "River North", "Lincoln Park", "Hyde Park", "Bronzeville", "Andersonville", "Fulton Market", "Ukrainian Village", "Bucktown", "Uptown", "South Loop", "Lakeview"];

/** Chicago's public board: rating-ranked players (human-vote driven, distinct from AI scores). */
export const CITY_PLAYERS: Person[] = (() => {
  const r = rng("city-players");
  const out: Person[] = [];
  const used = new Set<string>();
  for (let i = 0; i < 168; i++) {
    let first = FIRST[Math.floor(r() * FIRST.length)];
    let last = LAST[Math.floor(r() * LAST.length)];
    let key = first + last;
    let guard = 0;
    while (used.has(key) && guard++ < 20) {
      first = FIRST[Math.floor(r() * FIRST.length)];
      last = LAST[Math.floor(r() * LAST.length)];
      key = first + last;
    }
    used.add(key);
    const rank = i + 1;
    const rating = Math.round(2868 - 128 * Math.log(rank) + (r() - 0.5) * 10);
    const sep = r() > 0.5 ? "." : "_";
    out.push({
      id: "c" + i,
      name: `${first} ${last}.`,
      handle: `${first.toLowerCase()}${sep}${last.toLowerCase()}`,
      hood: HOODS[Math.floor(r() * HOODS.length)],
      rating,
      skill: clamp(Math.round(70 + (rating - 1800) / 45), 60, 96),
      style: "",
    });
  }
  return out;
})();

export const CHICAGO_PLAYERS_TOTAL = 41208;
export const US_PLAYERS_TOTAL = 1284902;

const ALL_PEOPLE: Record<string, Person> = Object.fromEntries([ME_BASE, ...FRIENDS, ...CITY_PLAYERS].map((p) => [p.id, p]));
export const person = (id: string): Person => ALL_PEOPLE[id] ?? ME_BASE;

/* ───────────────────────── Divisions ───────────────────────── */

export type Division = { id: "bronze" | "silver" | "gold" | "platinum" | "diamond" | "elite"; name: string; step: string; color: string; min: number };
const DIVS = [
  { id: "elite", name: "Elite", min: 2400, color: "#ff5a2c" },
  { id: "diamond", name: "Diamond", min: 2100, color: "#9cc2ff" },
  { id: "platinum", name: "Platinum", min: 1800, color: "#8fd3c8" },
  { id: "gold", name: "Gold", min: 1500, color: "#d9b45b" },
  { id: "silver", name: "Silver", min: 1200, color: "#aeb8c6" },
  { id: "bronze", name: "Bronze", min: 0, color: "#b8835a" },
] as const;

export function divisionFor(rating: number): Division {
  const d = DIVS.find((x) => rating >= x.min)!;
  if (d.id === "elite") return { ...d, step: "", id: d.id } as Division;
  const span = d.id === "bronze" ? 1200 : 300;
  const base = d.id === "bronze" ? 0 : d.min;
  const pos = clamp(Math.floor(((rating - base) / span) * 3), 0, 2);
  return { ...d, step: ["III", "II", "I"][pos] } as Division;
}
export const DIVISION_LADDER = [...DIVS].reverse();

/* ───────────────────────── Fit allocation ───────────────────────── */

const used = new Set<string>();
function take(target: number, opts: { prefer?: string[]; avoid?: Set<string>; allowUsed?: boolean; seed?: string } = {}): Fit {
  let best: Fit | null = null;
  let bestCost = Infinity;
  for (const f of FITS) {
    if (!opts.allowUsed && used.has(f.id)) continue;
    if (opts.avoid?.has(f.id)) continue;
    let cost = Math.abs(f.suggestedScore - target);
    if (opts.prefer) cost -= f.styleTags.filter((t) => opts.prefer!.includes(t)).length * 2.5;
    if (opts.seed) cost += (hash(opts.seed + f.id) % 100) / 60;
    if (cost < bestCost) {
      bestCost = cost;
      best = f;
    }
  }
  const f = best ?? FITS[hash(String(target)) % FITS.length];
  used.add(f.id);
  return f;
}

/** Your camera roll for today — a range of outfits so every tier of the reveal can be experienced. */
export const ROLL: Fit[] = [97, 92, 88, 84, 78, 70, 58, 42].map((t) => take(t));

/* ───────────────────────── Today ───────────────────────── */

export type Post = {
  id: string;
  personId: string;
  fitId: string;
  date: string;
  time: string;
  score: number;
  approval: number;
  votes: number;
  respects: number;
};

const TODAY_PLAN: [string, string, number][] = [
  ["luca", "7:52", 92],
  ["maya", "8:14", 91],
  ["noor", "8:47", 84],
  ["kemi", "9:03", 89],
  ["zoe", "9:20", 80],
  ["priya", "9:41", 87],
  ["jordan", "10:12", 83],
  ["theo", "11:05", 78],
  ["devin", "11:38", 74],
];
export const NOT_POSTED = ["sam", "ari", "wes"];

function approvalFor(score: number, seed: string) {
  const r = rng("ap" + seed);
  const base = 100 / (1 + Math.exp(-(score - 73) / 7.5));
  return Math.round(clamp(base + (r() - 0.5) * 22, 6, 97));
}

export const TODAY_POSTS: Post[] = TODAY_PLAN.map(([pid, time, target]) => {
  const f = take(target);
  return {
    id: `p-${pid}-${DEMO_DATE}`,
    personId: pid,
    fitId: f.id,
    date: DEMO_DATE,
    time,
    score: f.suggestedScore,
    approval: approvalFor(f.suggestedScore, pid),
    votes: 40 + (hash(pid) % 160),
    respects: 3 + (hash(pid + "r") % 18),
  };
});

/* ───────────────────────── The daily ballot (anonymous) ───────────────────────── */

export type DeckItem = { id: string; fitId: string; approval: number; ownerId: string; friendYes: Record<string, boolean> };
const DECK_TARGETS = [93, 57, 86, 71, 90, 46, 82, 65, 88, 76, 52, 91, 74, 62];
export const DECK: DeckItem[] = DECK_TARGETS.map((t, i) => {
  const f = take(t);
  const approval = approvalFor(f.suggestedScore, "deck" + i);
  const ownerRank = 18 + ((hash("own" + i) % 70) | 0);
  const friendYes: Record<string, boolean> = {};
  FRIENDS.forEach((p) => {
    const lean = (hash(p.id + f.id) % 100) / 100;
    friendYes[p.id] = lean < approval / 100 + (p.id === "maya" ? 0.05 : p.id === "jordan" ? -0.2 : 0);
  });
  return { id: "d" + i, fitId: f.id, approval, ownerId: CITY_PLAYERS[ownerRank].id, friendYes };
});

/** Chicago's top performing fits today (public, post-vote). */
export const CITY_TODAY = [0, 1, 2, 3, 4, 5].map((i) => {
  const f = take(96 - i * 2);
  const owner = CITY_PLAYERS[[2, 0, 7, 4, 11, 19][i]];
  return { fitId: f.id, ownerId: owner.id, approval: 97 - i * 2 - (hash(f.id) % 2), votes: 1900 - i * 230 + (hash(f.id) % 120) };
});

/* ───────────────────────── Your history ───────────────────────── */

export type HistoryEntry = { date: string; fitId: string; score: number; approval: number; votes: number; prediction: number };

const MY_SCORES: Record<string, number> = {
  "2026-11-04": 71, "2026-11-05": 76, "2026-11-06": 74, "2026-11-07": 86, "2026-11-09": 72, "2026-11-10": 78,
  "2026-11-11": 69, "2026-11-12": 80, "2026-11-13": 77, "2026-11-14": 89, "2026-11-16": 75, "2026-11-17": 81,
  "2026-11-18": 79, "2026-11-19": 83, "2026-11-20": 76, "2026-11-21": 91, "2026-11-23": 81, "2026-11-24": 84,
  "2026-11-25": 82, "2026-11-27": 75, "2026-11-28": 90, "2026-11-30": 83, "2026-12-01": 86, "2026-12-02": 85,
  "2026-12-04": 88, "2026-12-05": 96, "2026-12-06": 87, "2026-12-08": 82, "2026-12-09": 86, "2026-12-10": 91,
  "2026-12-11": 89, "2026-12-12": 93, "2026-12-13": 84, "2026-12-14": 81, "2026-12-15": 74, "2026-12-16": 77,
  "2026-12-17": 88, "2026-12-18": 84,
};
const APPROVAL_OVERRIDES: Record<string, number> = { "2026-12-08": 84, "2026-12-09": 51, "2026-12-05": 93 };

const historyPoolAvoid = new Set<string>([...ROLL, ...DECK.map((d) => d.fitId)].map((x) => (typeof x === "string" ? x : x.id)));
const useCount: Record<string, number> = {};
/** Week 50's recap story: four different jackets/coats, each scoring higher than the last. */
export const OUTERWEAR_STREAK = ["2026-12-08", "2026-12-09", "2026-12-11", "2026-12-12"];
export const outerwearOf = (f: Fit) => f.garments.find((g) => /blazer|jacket|coat/i.test(g.label))?.label ?? null;
// The streak dates are allocated first (four distinct jackets), and those looks are then reserved.
const streakFits: Record<string, string> = {};
const reserved = new Set<string>();
for (const date of OUTERWEAR_STREAK) {
  const score = MY_SCORES[date];
  const pool = FITS.filter((f) => !historyPoolAvoid.has(f.id) && !reserved.has(f.id) && outerwearOf(f));
  const pickF = pool.sort((a, b) => Math.abs(a.suggestedScore - score) - Math.abs(b.suggestedScore - score))[0];
  if (pickF) {
    streakFits[date] = pickF.id;
    reserved.add(pickF.id);
  }
}
export const MY_HISTORY: HistoryEntry[] = Object.entries(MY_SCORES).map(([date, score]) => {
  // Prefer outfits that fit "your" style and haven't been worn much
  let best: Fit = FITS[0];
  let bestCost = Infinity;
  for (const f of FITS) {
    if (streakFits[date]) {
      best = FIT[streakFits[date]];
      break;
    }
    if (historyPoolAvoid.has(f.id) || reserved.has(f.id)) continue;
    let cost = Math.abs(f.suggestedScore - score) * 1.2 + (useCount[f.id] ?? 0) * 7;
    cost -= f.styleTags.filter((t) => ["tailored", "minimal", "neutral", "outerwear", "layered", "monochrome", "preppy"].includes(t)).length * 1.5;
    cost += (hash(date + f.id) % 100) / 50;
    if (cost < bestCost) {
      bestCost = cost;
      best = f;
    }
  }
  useCount[best.id] = (useCount[best.id] ?? 0) + 1;
  const r = rng("h" + date);
  return {
    date,
    fitId: best.id,
    score,
    approval: APPROVAL_OVERRIDES[date] ?? clamp(Math.round(57 + (score - 70) * 1.05 + (r() - 0.5) * 16), 30, 95),
    votes: 30 + Math.floor(r() * 140),
    prediction: clamp(Math.round(score + (r() - 0.45) * 12), 40, 99),
  };
});

/* ───────────────────────── Week 51 (Mon 14 – Sun 20 Dec) ───────────────────────── */

export const WEEK_START = "2026-12-14";
export const WEEK_DAYS = [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(WEEK_START, i));

const WEEK51: Record<string, (number | null)[]> = {
  me: [81, 74, 77, 88, 84],
  maya: [86, null, 88, 84, null],
  priya: [85, 83, null, 87, 80],
  jordan: [79, 84, 80, null, 82],
  theo: [72, 75, 79, 74, 81],
  sam: [76, 76, null, 75, 77],
  devin: [70, null, 78, 73, null],
  luca: [90, 87, null, 92, 88],
  kemi: [84, 89, 86, null, 85],
  noor: [83, null, 81, 85, 84],
  zoe: [78, 80, null, 79, 82],
  ari: [71, null, 68, 74, null],
  wes: [null, 66, 70, null, 64],
};

export type DayScore = { date: string; score: number; fitId: string };

const weekCache: Record<string, DayScore[]> = {};
/** Mon–Fri scores (+ Saturday if they posted) for a person this week. */
export function weekScores(pid: string): DayScore[] {
  if (pid === ME_ID) {
    return MY_HISTORY.filter((h) => h.date >= WEEK_START).map((h) => ({ date: h.date, score: h.score, fitId: h.fitId }));
  }
  if (weekCache[pid]) return weekCache[pid];
  let arr = WEEK51[pid];
  if (!arr) {
    const p = person(pid);
    const r = rng("wk" + pid);
    arr = [0, 1, 2, 3, 4].map(() => (r() < 0.22 ? null : clamp(Math.round(p.skill + (r() - 0.5) * 14), 40, 98)));
  }
  const out: DayScore[] = [];
  arr.forEach((s, i) => {
    if (s == null) return;
    const f = take(s, { allowUsed: true, avoid: historyPoolAvoid, seed: pid + i });
    out.push({ date: WEEK_DAYS[i], score: s, fitId: f.id });
  });
  const tp = TODAY_POSTS.find((p) => p.personId === pid);
  if (tp) out.push({ date: DEMO_DATE, score: tp.score, fitId: tp.fitId });
  else if (!FRIENDS.find((f) => f.id === pid)) {
    // generated members: some posted today
    const r = rng("sat" + pid);
    if (r() > 0.45) {
      const s = clamp(Math.round(person(pid).skill + (r() - 0.5) * 12), 45, 97);
      out.push({ date: DEMO_DATE, score: s, fitId: take(s, { allowUsed: true, avoid: historyPoolAvoid, seed: "s" + pid }).id });
    }
  }
  weekCache[pid] = out;
  return out;
}

export const bestThree = (xs: number[]) => {
  const top = [...xs].sort((a, b) => b - a).slice(0, 3);
  return { top, avg: top.length ? round1(avg(top)) : 0 };
};

/* ───────────────────────── Leagues ───────────────────────── */

export type Emblem = "ring" | "dot" | "square" | "triangle" | "diamond" | "plus" | "bars" | "half";
export type Group = {
  id: string;
  name: string;
  color: string;
  emblem: Emblem;
  members: string[];
  code: string;
  tagline?: string;
  champions: { week: number; personId: string; avg: number }[];
  records: { label: string; value: string; personId: string; note: string }[];
  rivalry?: [string, string];
  created?: boolean;
};

const UCHI_MEMBERS = CITY_PLAYERS.slice(40, 54).map((p) => p.id);

export const SEED_GROUPS: Group[] = [
  {
    id: "g-chat",
    name: "The Group Chat",
    color: "#ff5a2c",
    emblem: "ring",
    members: [ME_ID, "maya", "priya", "jordan", "theo", "sam", "devin"],
    code: "GRPCHT",
    tagline: "Founded in a group chat. Settled in public.",
    champions: [
      { week: 50, personId: "maya", avg: 91.3 },
      { week: 49, personId: ME_ID, avg: 88.7 },
      { week: 48, personId: "priya", avg: 89.0 },
      { week: 47, personId: "maya", avg: 87.7 },
      { week: 46, personId: ME_ID, avg: 90.3 },
      { week: 45, personId: "jordan", avg: 86.0 },
      { week: 44, personId: "maya", avg: 92.7 },
      { week: 43, personId: "priya", avg: 88.3 },
      { week: 42, personId: "theo", avg: 86.7 },
      { week: 41, personId: "maya", avg: 89.7 },
    ],
    records: [
      { label: "Highest week", value: "92.7", personId: "maya", note: "Week 44" },
      { label: "Highest fit", value: "96", personId: ME_ID, note: "Sat 5 Dec" },
      { label: "Longest streak", value: "31", personId: "priya", note: "days, ongoing" },
      { label: "Lowest fit", value: "38", personId: "devin", note: "Thanksgiving. We don't talk about it." },
    ],
    rivalry: [ME_ID, "maya"],
  },
  {
    id: "g-studio",
    name: "Studio 304",
    color: "#0a1230",
    emblem: "square",
    members: [ME_ID, "luca", "kemi", "priya", "wes"],
    code: "STU304",
    tagline: "The design studio. Everyone has notes.",
    champions: [
      { week: 50, personId: "luca", avg: 91.7 },
      { week: 49, personId: "kemi", avg: 90.0 },
      { week: 48, personId: "luca", avg: 89.3 },
      { week: 47, personId: "priya", avg: 88.0 },
      { week: 46, personId: "luca", avg: 90.7 },
      { week: 45, personId: "kemi", avg: 87.3 },
    ],
    records: [
      { label: "Highest week", value: "93.0", personId: "luca", note: "Week 39" },
      { label: "Highest fit", value: "98", personId: "luca", note: "Fri 2 Oct" },
      { label: "Most titles", value: "9", personId: "luca", note: "this season" },
    ],
    rivalry: ["luca", "kemi"],
  },
  {
    id: "g-friday",
    name: "Friday Regulars",
    color: "#d9b45b",
    emblem: "triangle",
    members: [ME_ID, "jordan", "sam", "ari", "devin", "theo"],
    code: "FRIREG",
    tagline: "Same bar. Same table. Different fits.",
    champions: [
      { week: 50, personId: "jordan", avg: 85.3 },
      { week: 49, personId: "theo", avg: 83.7 },
      { week: 48, personId: "sam", avg: 84.0 },
      { week: 47, personId: "jordan", avg: 86.3 },
      { week: 46, personId: "devin", avg: 82.7 },
    ],
    records: [
      { label: "Highest week", value: "88.0", personId: "jordan", note: "Week 40" },
      { label: "Most improved", value: "+9.1", personId: "theo", note: "since September" },
    ],
    rivalry: ["jordan", "theo"],
  },
  {
    id: "g-uchi",
    name: "UChicago",
    color: "#8c1d2c",
    emblem: "diamond",
    members: [ME_ID, "noor", "zoe", ...UCHI_MEMBERS],
    code: "UCHI26",
    tagline: "Where fun goes to get dressed.",
    champions: [
      { week: 50, personId: "noor", avg: 88.0 },
      { week: 49, personId: UCHI_MEMBERS[0], avg: 89.3 },
      { week: 48, personId: ME_ID, avg: 87.0 },
      { week: 47, personId: UCHI_MEMBERS[1], avg: 86.7 },
    ],
    records: [
      { label: "Highest week", value: "91.3", personId: UCHI_MEMBERS[0], note: "Week 45" },
      { label: "Biggest league", value: "17", personId: "noor", note: "members, campus record" },
    ],
  },
  {
    id: "g-roomies",
    name: "The Roommates",
    color: "#5b7fbf",
    emblem: "plus",
    members: [ME_ID, "zoe", "noor"],
    code: "ROOMIE",
    tagline: "One mirror. Three egos.",
    champions: [
      { week: 50, personId: ME_ID, avg: 91.0 },
      { week: 49, personId: "noor", avg: 86.3 },
      { week: 48, personId: "zoe", avg: 84.0 },
    ],
    records: [{ label: "Mirror disputes", value: "14", personId: "zoe", note: "this month" }],
  },
];

/** A league you can join with a code in the demo. */
export const JOINABLE: Record<string, Omit<Group, "id">> = {
  HYDEPK: {
    name: "Hyde Park Hustle",
    color: "#2f6b4f",
    emblem: "bars",
    members: ["noor", "zoe", ...CITY_PLAYERS.slice(60, 65).map((p) => p.id)],
    code: "HYDEPK",
    tagline: "53rd Street's finest.",
    champions: [{ week: 50, personId: "noor", avg: 87.3 }],
    records: [],
  },
};

export const GROUP_COLORS = ["#ff5a2c", "#0a1230", "#d9b45b", "#8c1d2c", "#5b7fbf", "#2f6b4f", "#b8835a", "#7a5cc4"];
export const EMBLEMS: Emblem[] = ["ring", "dot", "square", "triangle", "diamond", "plus", "bars", "half"];

/** Head-to-head weekly record (you vs them). */
export const RIVALRY: Record<string, { w: number; l: number; tag?: string }> = {
  maya: { w: 7, l: 9, tag: "The Derby" },
  priya: { w: 8, l: 8, tag: "Dead even" },
  jordan: { w: 11, l: 4 },
  theo: { w: 13, l: 2 },
  sam: { w: 12, l: 3 },
  devin: { w: 12, l: 2 },
  luca: { w: 3, l: 9, tag: "The final boss" },
  kemi: { w: 6, l: 7, tag: "Too close" },
  noor: { w: 9, l: 5 },
  zoe: { w: 10, l: 4, tag: "Roommate rules" },
  ari: { w: 6, l: 0 },
  wes: { w: 8, l: 1 },
};

/** How often your votes match theirs (taste alignment). */
export const ALIGNMENT: Record<string, number> = {
  maya: 81, luca: 77, noor: 72, zoe: 68, priya: 64, kemi: 59, theo: 57, sam: 49, devin: 44, ari: 41, jordan: 38, wes: 33,
};

/* ───────────────────────── Superlatives (Week 50) ───────────────────────── */

export const AWARDS_W50: { award: string; personId: string; line: string }[] = [
  { award: "Best Dressed", personId: "maya", line: "91.3 best-three. Lost zero sleep." },
  { award: "People's Champion", personId: ME_ID, line: "78% approval from strangers. The people have spoken." },
  { award: "Weekend Merchant", personId: "jordan", line: "+11 on Saturday and Sunday. Weekdays are a rumor." },
  { award: "Most Improved", personId: "theo", line: "+6.4 over his season average. The vintage era is paying off." },
  { award: "Repeat Offender", personId: "sam", line: "Same chore coat, four appearances. Consistent, legally." },
  { award: "The Alleged Errand", personId: "devin", line: "Full matching set for 'a quick coffee run.' Sure." },
  { award: "Creative Differences", personId: "priya", line: "Split the jury 50/50 three times. Divisive genius." },
];

/* ───────────────────────── City + nation ───────────────────────── */

export const CITY_CHAMPIONS = [50, 49, 48, 47, 46, 45].map((w, i) => ({
  week: w,
  personId: CITY_PLAYERS[[0, 3, 1, 0, 5, 2][i]].id,
  rating: 2890 - i * 9,
}));

export const NEIGHBORHOODS = HOODS.map((h) => {
  const r = rng("hood" + h);
  return { name: h, rating: Math.round(1650 + r() * 420 + (h === "West Loop" ? 120 : h === "Wicker Park" ? 90 : 0)), players: 900 + Math.floor(r() * 3800), delta: Math.round((r() - 0.45) * 6) };
}).sort((a, b) => b.rating - a.rating);

export const CITIES = [
  { name: "New York", rating: 1912, players: 214330, delta: 0, thesis: "All black, everything.", rewards: "Tailoring +14% · Outerwear +9%", palette: ["#0d0d0f", "#2a2a2e", "#6b6b70", "#e8e4dc"] },
  { name: "Chicago", rating: 1874, players: 41208, delta: 1, thesis: "Layer or perish.", rewards: "Coats +18% in December · Boots +7%", palette: ["#2f3440", "#8a6f52", "#1d2a44", "#d9d2c3"], you: true },
  { name: "Los Angeles", rating: 1869, players: 188120, delta: -1, thesis: "Vintage denim, zero effort (allegedly).", rewards: "Denim +12% · Sneakers +6%", palette: ["#6d8fb3", "#e9dfcf", "#b5653e", "#2b2b2b"] },
  { name: "Atlanta", rating: 1851, players: 61944, delta: 2, thesis: "The sneakers are the thesis.", rewards: "Color +11% · Footwear +15%", palette: ["#c33b2f", "#f2f2f2", "#1a1a1a", "#e0b13a"] },
  { name: "Philadelphia", rating: 1803, players: 39710, delta: -1, thesis: "Vintage sportswear, unironically.", rewards: "Workwear +8% · Team colors +5%", palette: ["#1f4e79", "#c9b18a", "#2d2d2d", "#a7342b"] },
  { name: "Washington DC", rating: 1788, players: 44102, delta: 0, thesis: "Business casual, aggressively.", rewards: "Blazers +10% · Loafers +9%", palette: ["#1c2541", "#9a8c73", "#f1efe8", "#5c6b73"] },
  { name: "Austin", rating: 1779, players: 35488, delta: 3, thesis: "Western, but make it ironic.", rewards: "Boots +16% · Suede +8%", palette: ["#a5673f", "#e8dcc6", "#3b4a3a", "#c9a26b"] },
  { name: "Seattle", rating: 1741, players: 29961, delta: -2, thesis: "Gorpcore as a civic duty.", rewards: "Technical outerwear +13%", palette: ["#3e4a3d", "#7d8c8b", "#d4cbb8", "#e46b33"] },
  { name: "Miami", rating: 1733, players: 47203, delta: 1, thesis: "Linen is a lifestyle.", rewards: "Linen +17% · Light color +10%", palette: ["#f4ead7", "#e6a57e", "#3a7ca5", "#ffffff"] },
  { name: "Boston", rating: 1702, players: 33650, delta: -1, thesis: "The prep school reunion never ended.", rewards: "Knitwear +12% · Oxford +7%", palette: ["#1f3a5f", "#8b2635", "#e8e3d3", "#567d46"] },
];

export const NATIONAL_TOP = [
  { name: "Ines R.", city: "New York", rating: 3021 },
  { name: "Sade W.", city: "Chicago", rating: 2966 },
  { name: "Tomas K.", city: "Los Angeles", rating: 2958 },
  { name: "Amara O.", city: "Atlanta", rating: 2940 },
  { name: "Wren L.", city: "New York", rating: 2931 },
  { name: "Hugo B.", city: "Washington DC", rating: 2917 },
  { name: "Nia T.", city: "Philadelphia", rating: 2902 },
  { name: "Jae M.", city: "Austin", rating: 2894 },
  { name: "Rafa S.", city: "Miami", rating: 2881 },
  { name: "Esme D.", city: "Seattle", rating: 2875 },
].map((p, i) => ({ ...p, fitId: CITY_TODAY[i % CITY_TODAY.length].fitId }));

export const GLOBAL_WAITLIST = [
  { city: "London", progress: 0.86 },
  { city: "Paris", progress: 0.79 },
  { city: "Seoul", progress: 0.74 },
  { city: "Lagos", progress: 0.61 },
  { city: "Tokyo", progress: 0.58 },
  { city: "Copenhagen", progress: 0.52 },
  { city: "Milan", progress: 0.47 },
  { city: "Mexico City", progress: 0.41 },
];

export const TICKER = [
  "LIVE · 2,318 fits posted in Chicago today",
  "West Loop leads the city for the 3rd straight week",
  "@sade.w posts 97 · new city high for December",
  "Studio 304 · Luca extends lead to 2.4",
  "19°F and somehow nobody wore a hat correctly",
  "Coats rewarded +18% across Chicago this week",
  "Week 51 closes Sunday 11:59 PM",
];

/* ───────────────────────── Avatars: everyone's "face" is their latest fit ───────────────────────── */

export function avatarFit(pid: string): string {
  if (pid === ME_ID) return MY_HISTORY[MY_HISTORY.length - 1].fitId;
  const tp = TODAY_POSTS.find((p) => p.personId === pid);
  if (tp) return tp.fitId;
  const w = weekScores(pid);
  if (w.length) return w[w.length - 1].fitId;
  return FITS[hash(pid) % FITS.length].id;
}

export function cityRankFor(rating: number) {
  // rank implied by the seeded rating curve
  return Math.max(1, Math.round(Math.exp((2868 - rating) / 128)));
}

export const dayIndex = (iso: string) => (dow(iso) + 6) % 7; // Mon=0
