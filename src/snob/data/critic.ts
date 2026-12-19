import { clamp, hash, pick, rng } from "../lib/rand";
import type { Fit } from "./fits";

export type Intensity = "supportive" | "honest" | "ruthless";
export const INTENSITIES: { id: Intensity; name: string; blurb: string }[] = [
  { id: "supportive", name: "Supportive", blurb: "A friend who works in fashion." },
  { id: "honest", name: "Honest", blurb: "A critic who still likes you." },
  { id: "ruthless", name: "Ruthless", blurb: "A critic who's had a long week." },
];

export const CATEGORIES = [
  { id: "sil", name: "Silhouette" },
  { id: "coh", name: "Cohesion" },
  { id: "col", name: "Color & Texture" },
  { id: "exe", name: "Execution" },
  { id: "ori", name: "Originality" },
] as const;
export type CatId = (typeof CATEGORIES)[number]["id"];
export type Cats = Record<CatId, number>;

export type Tier = { id: string; name: string; min: number };
export const TIERS: Tier[] = [
  { id: "icon", name: "Icon", min: 95 },
  { id: "elite", name: "Elite", min: 90 },
  { id: "sharp", name: "Sharp", min: 85 },
  { id: "strong", name: "Strong", min: 80 },
  { id: "solid", name: "Solid", min: 70 },
  { id: "shaky", name: "Shaky", min: 60 },
  { id: "questionable", name: "Questionable", min: 50 },
  { id: "rough", name: "Rough", min: 40 },
  { id: "rebuild", name: "Rebuilding", min: 0 },
];
export const tierFor = (s: number) => TIERS.find((t) => s >= t.min)!;

/** Category breakdown: deterministic per fit, mean stays on the overall score. */
export function catsFor(seed: string, score: number): Cats {
  const r = rng("cats:" + seed);
  const raw = CATEGORIES.map(() => (r() - 0.5) * 16);
  const mean = raw.reduce((a, b) => a + b, 0) / raw.length;
  const out = {} as Cats;
  CATEGORIES.forEach((c, i) => {
    out[c.id] = Math.round(clamp(score + raw[i] - mean, 18, 99));
  });
  return out;
}

const LINES: Record<string, Record<Intensity, string[]>> = {
  icon: {
    honest: [
      "Unfortunately for everyone else in Chicago, you woke up today.",
      "I came here to criticize. I'm leaving to take notes.",
      "This is the fit other fits get compared to in group chats.",
      "Close the app. Nobody is beating this today.",
    ],
    supportive: [
      "Honestly? Iconic. Save this one somewhere safe.",
      "Every single choice is landing. Take the win and walk slowly.",
      "This is what it looks like when taste and nerve show up together.",
    ],
    ruthless: [
      "I'm furious. I have nothing. Go away.",
      "I sharpened every knife I own for this. Unnecessary.",
      "Rude. Elite. Rude again. In that order.",
    ],
  },
  elite: {
    honest: [
      "Annoyingly good. I had notes until I saw the shoes.",
      "Every piece is pulling its weight and nobody's showing off.",
      "This isn't getting dressed. This is casting.",
      "Rude to everyone you'll stand next to today.",
    ],
    supportive: [
      "This is you at your best. Every choice lands.",
      "You clearly know what you're doing, and it shows from across the street.",
      "Considered, confident, completely yours.",
    ],
    ruthless: [
      "Fine. FINE. It's elite. Don't let it go to your head.",
      "I looked for a weakness for eleven minutes. Billing you for my time.",
      "Good enough that I'm suspicious you had help.",
    ],
  },
  sharp: {
    honest: [
      "You dress like your favorite restaurant has stopped accepting reservations.",
      "One small edit away from being a problem for your friends.",
      "Quietly considered. Loudly correct.",
      "Confident, considered, and only slightly smug about it.",
    ],
    supportive: [
      "Polished and personal. Tiny tweaks from elite.",
      "Really strong instincts on display today.",
      "You're one detail away from your best score this month.",
    ],
    ruthless: [
      "Good. Not 'post it twice' good, but good.",
      "Sharp. Like a knife someone forgot to finish.",
      "Strong fit. Weak courage. Pick one next time.",
    ],
  },
  strong: {
    honest: [
      "Strong. Like a B+ from a professor who doesn't give A's.",
      "The idea is there. The execution is mostly there.",
      "Good enough to get stopped once. Not twice.",
      "This works. It just didn't try to win.",
    ],
    supportive: [
      "Solid foundation, great energy. One edit and you're there.",
      "A really wearable, really good look. Push one piece further.",
      "You're in form. Keep this energy for the weekend.",
    ],
    ruthless: [
      "Competent. Like a hotel lobby.",
      "You got dressed. Congratulations on completing the task.",
      "Strong in the way a firm handshake is strong. Forgettable.",
    ],
  },
  solid: {
    honest: [
      "You have taste. You've chosen to exercise approximately {s}% of it today.",
      "Respectable. Forgettable. In that order.",
      "Every piece is fine. Together they're filing a group complaint.",
      "This outfit has excellent attendance and no highlights.",
    ],
    supportive: [
      "Good bones here. Let's sharpen one thing tomorrow.",
      "Comfortable and coherent. A little risk would go a long way.",
      "The basics are right. Now give it a point of view.",
    ],
    ruthless: [
      "Dressed like you had an opinion once and let it go.",
      "You have taste. You used {s}% of it. The rest is in a drawer.",
      "The fashion equivalent of 'sounds good, thanks.'",
    ],
  },
  shaky: {
    honest: [
      "The pieces are talking. They are not talking to each other.",
      "A safe choice, made nervously.",
      "Somewhere in here is a great outfit. It left early.",
    ],
    supportive: [
      "There's a good idea in here. Let's give it some structure.",
      "A couple of these pieces are great. Build tomorrow around them.",
      "Not your day, but the instincts are there.",
    ],
    ruthless: [
      "The outfit equivalent of 'per my last email.'",
      "Every piece is a solo artist. None of them can sing.",
      "This is an outfit in the way a pile is a building.",
    ],
  },
  questionable: {
    honest: [
      "The jacket has requested a transfer.",
      "Bold strategy. Strategy not found.",
      "This is what happens when every piece wants to be the main character.",
    ],
    supportive: [
      "Brave choices! Not all of them paid off, but you're experimenting.",
      "You took a swing today. Respect the swing.",
      "Fearless. Next time, let one piece lead.",
    ],
    ruthless: [
      "The jacket has requested a transfer. Approved.",
      "I've seen more cohesion in a lost-and-found.",
      "Confident in the way only a mistake can be.",
    ],
  },
  rough: {
    honest: [
      "Generational performance from the socks. Unfortunately, this is a team sport.",
      "The vision was clear. The mirror was not consulted.",
      "We'll call this a learning experience.",
    ],
    supportive: [
      "Today's a reset. The best fits come after days like this.",
      "One great piece and a few that need new friends. Easy fix.",
      "Rough day for the fit, not for you.",
    ],
    ruthless: [
      "Even the socks are embarrassed, and they were trying.",
      "Who hurt you, and was it the shoes?",
      "I'd ask what happened but I'm afraid you'll tell me.",
    ],
  },
  rebuild: {
    honest: [
      "A rebuilding season.",
      "The clothes showed up. The plan didn't.",
      "Respectfully, we're starting from scratch tomorrow.",
    ],
    supportive: [
      "Everyone has a rebuilding day. Tomorrow's a clean slate.",
      "Low score, high learning. We go again tomorrow.",
    ],
    ruthless: [
      "A rebuilding season. Possibly a rebuilding decade.",
      "This fit is under investigation.",
      "Bold of you to leave the house. Bolder to post it.",
    ],
  },
};

export const SECTION_TITLES: Record<Intensity, { carried: string; held: string; fix: string; dest: string }> = {
  supportive: { carried: "What's working", held: "Room to grow", fix: "Try this", dest: "Where you're headed" },
  honest: { carried: "What carried it", held: "What held it back", fix: "One fix", dest: "Where you're going (allegedly)" },
  ruthless: { carried: "The only thing saving you", held: "The problem", fix: "Do this. Immediately.", dest: "Where you're clearly going" },
};

const cap = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const end = (s: string) => (/[.!?]$/.test(s) ? s : s + ".");

export type Critique = {
  score: number;
  tier: Tier;
  headline: string;
  carried: string;
  held: string;
  fix: string;
  destination: string;
  cats: Cats;
};

/** `variant` offsets the line choice so neighbouring posts in a feed never repeat a headline. */
export function critique(fit: Fit, score: number, intensity: Intensity, seed = fit.id, variant = 0): Critique {
  const tier = tierFor(score);
  const bank = LINES[tier.id][intensity];
  const headline = bank[(hash(seed + intensity + tier.id) + variant) % bank.length].replace("{s}", String(score));
  const standout = fit.standout || "the confidence of the palette";
  const weakness = fit.weakness || "the proportions between top and bottom";
  let carried = cap(end(standout));
  let held = cap(end(weakness));
  let fix = cap(end(fit.fix || "Commit to one hero piece and let everything else support it"));
  if (intensity === "ruthless") {
    carried = cap(end(standout)) + " Barely.";
    held = cap(end(weakness)) + " Obviously.";
  } else if (intensity === "supportive") {
    held = "Small thing: " + end(weakness);
  }
  return {
    score,
    tier,
    headline,
    carried,
    held,
    fix,
    destination: cap(end(fit.destination || "Somewhere with a guest list")),
    cats: catsFor(seed, score),
  };
}

/** Playful processing copy, shown while the critic "looks". */
export const PROCESSING_LINES = [
  "Locking it in. No take-backs.",
  "Removing the background. And your excuses.",
  "Identifying garments…",
  "Measuring trouser break to the millimeter",
  "Checking if the shoes were a choice",
  "Pretending to understand barrel-leg jeans",
  "Consulting the group chat",
  "Comparing against 41,208 Chicagoans",
  "Drafting something mean. Deleting it.",
  "Finalizing the verdict",
];

/** Uploads get a simulated score from real color analysis of the photo. */
export function scoreFromPalette(palette: string[], seed: string): { score: number; standout: string; weakness: string; fix: string } {
  const hsl = palette.map(hexToHsl);
  const sats = hsl.map((c) => c.s);
  const lums = hsl.map((c) => c.l);
  const satMean = sats.reduce((a, b) => a + b, 0) / Math.max(1, sats.length);
  const contrast = Math.max(...lums) - Math.min(...lums);
  const hueSpread = spread(hsl.filter((c) => c.s > 0.18).map((c) => c.h));
  let s = 74;
  s += contrast > 0.35 && contrast < 0.8 ? 6 : contrast >= 0.8 ? 3 : -3;
  s += satMean < 0.22 ? 5 : satMean > 0.55 ? -2 : 2;
  s += hueSpread < 50 ? 4 : hueSpread > 140 ? -5 : 0;
  s += (hash(seed) % 9) - 4;
  s = clamp(Math.round(s), 48, 93);
  const tonal = satMean < 0.22;
  return {
    score: s,
    standout: tonal ? "the restraint of a tonal, low-saturation palette" : contrast > 0.5 ? "the confident light-to-dark contrast" : "a color story that actually agrees with itself",
    weakness: hueSpread > 140 ? "too many hues competing for attention" : contrast < 0.25 ? "everything sits at one value, so nothing reads" : "the proportions between top and bottom",
    fix: tonal ? "Add one texture — suede, knit or leather — to break the flatness" : "Pull one color from the top into the shoes or bag to tie it together",
  };
}

function spread(hues: number[]) {
  if (hues.length < 2) return 0;
  const s = [...hues].sort((a, b) => a - b);
  let maxGap = 0;
  for (let i = 0; i < s.length; i++) {
    const gap = (s[(i + 1) % s.length] - s[i] + 360) % 360;
    maxGap = Math.max(maxGap, gap);
  }
  return 360 - maxGap;
}

export function hexToHsl(hex: string) {
  const n = parseInt(hex.replace("#", ""), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60;
  }
  return { h, s, l };
}
