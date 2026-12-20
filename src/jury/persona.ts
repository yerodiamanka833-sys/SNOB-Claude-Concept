import { LOOK, LOOKS, snobTotal } from "./looks";

export type PersonaId = "executioner" | "hype" | "wildcard" | "curator" | "contrarian" | "editor" | "diplomat";

export type Persona = {
  id: PersonaId;
  name: string;
  line: string;
  /** how we decided — shown under the card so the label feels earned */
  rule: string;
  bg: string;
  ink: string;
  accent: string;
};

export const PERSONAS: Record<PersonaId, Persona> = {
  executioner: {
    id: "executioner",
    name: "The Executioner",
    line: "You didn't judge ten outfits. You sentenced them.",
    rule: "Your average score was under 45.",
    bg: "#070c1f",
    ink: "#eef3fb",
    accent: "#ff5a2c",
  },
  hype: {
    id: "hype",
    name: "The Hype Friend",
    line: "You could sell a cardigan to a heatwave.",
    rule: "Your average score was 82 or higher.",
    bg: "#ff5a2c",
    ink: "#070c1f",
    accent: "#070c1f",
  },
  wildcard: {
    id: "wildcard",
    name: "The Wildcard",
    line: "A standing ovation and a public eviction in one sitting. Nobody can predict you. Including you.",
    rule: "Your scores swung wider than almost anyone's.",
    bg: "#f4f1ea",
    ink: "#070c1f",
    accent: "#ff5a2c",
  },
  curator: {
    id: "curator",
    name: "The Curator",
    line: "You and the critic agree to an unsettling degree. We're checking whether you work here.",
    rule: "You landed within 9 points of SNOB on average.",
    bg: "#c9d8ec",
    ink: "#0a1230",
    accent: "#ff5a2c",
  },
  contrarian: {
    id: "contrarian",
    name: "The Contrarian",
    line: "Everything SNOB loved, you hated. Everything SNOB hated, you loved. We need to see your closet.",
    rule: "Your scores ran opposite to SNOB's.",
    bg: "#0a1230",
    ink: "#c9d8ec",
    accent: "#ff5a2c",
  },
  editor: {
    id: "editor",
    name: "The Editor",
    line: "Tough, specific, occasionally right. You left room for improvement. A lot of room.",
    rule: "You scored tough (under 64 on average) but consistently.",
    bg: "#f4f1ea",
    ink: "#0a1230",
    accent: "#0a1230",
  },
  diplomat: {
    id: "diplomat",
    name: "The Diplomat",
    line: "You found something nice to say about everyone. Some of it was even true.",
    rule: "Generous, steady, never cruel.",
    bg: "#dbe7f7",
    ink: "#0a1230",
    accent: "#ff5a2c",
  },
};

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / (xs.length || 1);
const sd = (xs: number[]) => {
  const m = mean(xs);
  return Math.sqrt(mean(xs.map((x) => (x - m) ** 2)));
};
function pearson(a: number[], b: number[]) {
  const ma = mean(a);
  const mb = mean(b);
  let n = 0;
  let da = 0;
  let db = 0;
  for (let i = 0; i < a.length; i++) {
    n += (a[i] - ma) * (b[i] - mb);
    da += (a[i] - ma) ** 2;
    db += (b[i] - mb) ** 2;
  }
  return da && db ? n / Math.sqrt(da * db) : 0;
}

export type Verdict = {
  persona: Persona;
  avg: number;
  spread: number;
  /** 100 − 2 × average gap from SNOB, floored at 0 */
  match: number;
  gap: number;
  corr: number;
  evictions: number; // scored under 50
  ovations: number; // scored 90+
  beef: { look: string; you: number; snob: number }; // biggest disagreement with SNOB
  harshest: { look: string; you: number };
  softest: { look: string; you: number };
};

export function verdictFor(ratings: Record<string, number>): Verdict {
  const ids = LOOKS.map((l) => l.id).filter((id) => typeof ratings[id] === "number");
  const you = ids.map((id) => ratings[id]);
  const snob = ids.map((id) => snobTotal(LOOK[id]));
  const avg = mean(you);
  const spread = sd(you);
  const gaps = ids.map((_, i) => Math.abs(you[i] - snob[i]));
  const gap = mean(gaps);
  const corr = pearson(you, snob);
  const bi = gaps.indexOf(Math.max(...gaps));
  const lo = you.indexOf(Math.min(...you));
  const hi = you.indexOf(Math.max(...you));

  let id: PersonaId;
  if (corr <= -0.2 && spread >= 8) id = "contrarian";
  else if (avg < 45) id = "executioner";
  else if (avg >= 82) id = "hype";
  else if (spread >= 26) id = "wildcard";
  else if (gap <= 9) id = "curator";
  else if (avg < 64) id = "editor";
  else id = "diplomat";

  return {
    persona: PERSONAS[id],
    avg: Math.round(avg),
    spread: Math.round(spread),
    match: Math.max(0, Math.round(100 - 2 * gap)),
    gap: Math.round(gap * 10) / 10,
    corr: Math.round(corr * 100) / 100,
    evictions: you.filter((x) => x < 50).length,
    ovations: you.filter((x) => x >= 90).length,
    beef: { look: ids[bi], you: you[bi], snob: snob[bi] },
    harshest: { look: ids[lo], you: you[lo] },
    softest: { look: ids[hi], you: you[hi] },
  };
}
