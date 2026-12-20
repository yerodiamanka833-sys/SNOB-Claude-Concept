/**
 * SNOB Blind Jury · Ballot 001
 *
 * Ten real street-style looks (collar-down crops, credited on /credits),
 * scored by SNOB's critic on the SNOB Index. Judges never see these numbers
 * until they have rated all ten.
 *
 * The SNOB Index (experimental weights, under calibration):
 *   Silhouette 25 · Colour 20 · Cohesion 20 · Depth 15 · Finishing 10 · Signature 10
 *
 * Every line here is about the clothes and the styling. Never bodies,
 * attractiveness, ethnicity, wealth or physical characteristics.
 */

export const BALLOT_ID = "b001";

export const DIMENSIONS = [
  { id: "sil", name: "Silhouette", max: 25, asks: "Do the shapes, lengths and volumes relate to each other on purpose?" },
  { id: "col", name: "Colour", max: 20, asks: "Contrast, temperature and repetition: does the palette hold together?" },
  { id: "coh", name: "Cohesion", max: 20, asks: "Do the pieces agree on what the outfit is about?" },
  { id: "dep", name: "Depth", max: 15, asks: "Texture, print and layering: is there something to look at twice?" },
  { id: "fin", name: "Finishing", max: 10, asks: "Shoes, accessories, hems and tucks, or a deliberate lack of them." },
  { id: "sig", name: "Signature", max: 10, asks: "Would you recognise this person's styling tomorrow?" },
] as const;
export type DimId = (typeof DIMENSIONS)[number]["id"];

export type Look = {
  id: string;
  fit: string; // photo id in /public/fits
  name: string;
  snob: Record<DimId, number>;
  verdict: string; // the critic, one line
  worked: string;
  hurt: string;
  fix: string;
  destination: string;
};

export const LOOKS: Look[] = [
  {
    id: "L01",
    fit: "f01",
    name: "The Plaid Thesis",
    snob: { sil: 24, col: 19, coh: 19, dep: 15, fin: 9, sig: 10 },
    verdict: "Plaid, stripes, fishnet and a yellow heel in one sentence. It shouldn't parse. It parses.",
    worked: "Three prints held together by one shared plan: every pattern is a grid.",
    hurt: "The logo bag is a fourth voice in a conversation that was already full.",
    fix: "A plain black top-handle. Let the prints have the room.",
    destination: "Fashion week, photographed twice before reaching the door.",
  },
  {
    id: "L02",
    fit: "f14",
    name: "Tenured",
    snob: { sil: 23, col: 18, coh: 17, dep: 14, fin: 10, sig: 9 },
    verdict: "Tweed, waistcoat, knit tie and a pocket square. Somewhere a library just extended its opening hours.",
    worked: "The waistcoat and pocket square: finishing done with total commitment.",
    hurt: "Black trousers cut the warm tweed off at the waist.",
    fix: "Charcoal flannel trousers. Same formality, no hard stop.",
    destination: "A literary premiere, quoting the book loudly.",
  },
  {
    id: "L03",
    fit: "f39",
    name: "First in Line",
    snob: { sil: 21, col: 19, coh: 19, dep: 12, fin: 9, sig: 10 },
    verdict: "Orange against snow and black. Planes could land on this. Planes should.",
    worked: "One loud colour, everything else disciplined. That's how you shout properly.",
    hurt: "The track pants bunch at the ankle and blur the runners.",
    fix: "A sharper taper so the hem clears the shoe.",
    destination: "A sneaker drop, camped out since dawn.",
  },
  {
    id: "L04",
    fit: "f57",
    name: "Border Control",
    snob: { sil: 23, col: 18, coh: 17, dep: 14, fin: 6, sig: 8 },
    verdict: "The gold border is doing the work of four accessories and doing it beautifully. The shoes didn't get the memo.",
    worked: "Gold embroidery against saturated teal, repeated from bodice to hem.",
    hurt: "Thin strappy heels vanish under all that embroidery. The look deserved a shoe that finishes the border.",
    fix: "A gold block heel or embroidered juttis to close the sentence.",
    destination: "A sangeet, pulled onto the dance floor first.",
  },
  {
    id: "L05",
    fit: "f33",
    name: "One Loud Sock",
    snob: { sil: 20, col: 18, coh: 18, dep: 10, fin: 9, sig: 8 },
    verdict: "White tee, green shorts, and an orange sock carrying the entire outfit on its back.",
    worked: "The sock is the only colour, so it reads as a decision, not an accident.",
    hurt: "The shorts hang a touch long and soften the line.",
    fix: "Hem the shorts an inch above the knee.",
    destination: "A sneaker release, third in line.",
  },
  {
    id: "L06",
    fit: "f25",
    name: "Mustard Season",
    snob: { sil: 20, col: 16, coh: 16, dep: 13, fin: 6, sig: 8 },
    verdict: "Mustard jacket, embroidered denim: warm, witty, committed. Then the grey boots walked in and turned off the heating.",
    worked: "A cropped jacket over bootcut denim: the proportions know their history.",
    hurt: "Cool grey boots go flat under all that warmth.",
    fix: "Cognac leather boots to carry the mustard down.",
    destination: "A thrift-store crawl with a strict budget, soon ignored.",
  },
  {
    id: "L07",
    fit: "f22",
    name: "Errand Mode",
    snob: { sil: 20, col: 16, coh: 15, dep: 9, fin: 7, sig: 6 },
    verdict: "Clean, navy, functional. It's an outfit the way a weather report is a story.",
    worked: "The matte navy anorak is a good piece doing honest work.",
    hurt: "The grey runners look like they were chosen by the door they were nearest.",
    fix: "Black leather sneakers. Same comfort, actual intent.",
    destination: "A long walk to avoid a phone call.",
  },
  {
    id: "L08",
    fit: "f32",
    name: "Group Chat",
    snob: { sil: 15, col: 12, coh: 9, dep: 11, fin: 5, sig: 6 },
    verdict: "Graphic tee, shredded denim, leopard boot. Three main characters, one scene, nobody got their lines in.",
    worked: "The leopard booties have bite. Keep them.",
    hurt: "A busy graphic and heavily distressed jeans fight for the same attention.",
    fix: "A plain red top and clean dark denim. Let the boots talk.",
    destination: "A musical's opening night, seats in the mezzanine.",
  },
  {
    id: "L09",
    fit: "f38",
    name: "Grey Area",
    snob: { sil: 13, col: 8, coh: 12, dep: 5, fin: 6, sig: 4 },
    verdict: "Grey plaid tucked into grey denim. Even the belt looks like it's trying to leave.",
    worked: "The tuck and the braided belt: someone made one decision.",
    hurt: "Grey on grey with no contrast, no shape and nowhere for the eye to land.",
    fix: "Dark indigo jeans and two rolls of the sleeve.",
    destination: "A convention signing table, somewhere around row G.",
  },
  {
    id: "L10",
    fit: "f21",
    name: "Wrong Turn",
    snob: { sil: 7, col: 11, coh: 8, dep: 7, fin: 4, sig: 4 },
    verdict: "The top came to play. The trousers came to inflate. Nobody told the sandals anything at all.",
    worked: "The candy-stripe wrap top's diagonal lines.",
    hurt: "Ballooning cropped trousers cut the leg at its least useful point.",
    fix: "Straight white jeans. The top already has the personality.",
    destination: "A road-trip pit stop that became a photoshoot.",
  },
];

export const LOOK: Record<string, Look> = Object.fromEntries(LOOKS.map((l) => [l.id, l]));

export const snobTotal = (l: Look) => DIMENSIONS.reduce((a, d) => a + l.snob[d.id], 0);

/** Same tier ladder as the app's critic. */
export const TIERS = [
  { name: "Icon", min: 95 },
  { name: "Elite", min: 90 },
  { name: "Sharp", min: 85 },
  { name: "Strong", min: 80 },
  { name: "Solid", min: 70 },
  { name: "Shaky", min: 60 },
  { name: "Questionable", min: 50 },
  { name: "Rough", min: 40 },
  { name: "Rebuilding", min: 0 },
] as const;
export const tierName = (s: number) => TIERS.find((t) => s >= t.min)!.name;

/** Seeded shuffle so a judge who reloads keeps their order. */
export function orderFor(seed: string): string[] {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  const ids = LOOKS.map((l) => l.id);
  for (let i = ids.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909);
    const j = (h >>> 0) % (i + 1);
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids;
}
