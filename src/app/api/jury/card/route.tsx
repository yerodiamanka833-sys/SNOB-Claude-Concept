import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { LOOK } from "@/jury/looks";
import { PERSONAS, type PersonaId } from "@/jury/persona";

/**
 * Share cards.
 *   /api/jury/card?p=executioner&avg=37&match=64&ev=8&ov=0&beef=L10:88:41  → 1080×1920 story card
 *   /api/jury/card?og=1                                                    → 1200×630 invite preview
 * Everything on the card comes from the query string; nothing is looked up.
 */

const FONT_DIR = path.join(process.cwd(), "src/jury/fonts");
let fontCache: Promise<{ name: string; data: Buffer; weight: 500 | 800; style: "normal" | "italic" }[]> | null = null;
function fonts() {
  fontCache ??= Promise.all([
    readFile(path.join(FONT_DIR, "Archivo-ExpandedExtraBold.ttf")).then((data) => ({ name: "Wide", data, weight: 800 as const, style: "normal" as const })),
    readFile(path.join(FONT_DIR, "Archivo-CondensedExtraBold.ttf")).then((data) => ({ name: "Cond", data, weight: 800 as const, style: "normal" as const })),
    readFile(path.join(FONT_DIR, "Archivo-Medium.ttf")).then((data) => ({ name: "Sans", data, weight: 500 as const, style: "normal" as const })),
    readFile(path.join(FONT_DIR, "BodoniModa-Italic.ttf")).then((data) => ({ name: "Critic", data, weight: 500 as const, style: "italic" as const })),
    readFile(path.join(FONT_DIR, "JetBrainsMono-Medium.ttf")).then((data) => ({ name: "Mono", data, weight: 500 as const, style: "normal" as const })),
  ]);
  return fontCache;
}

const int = (v: string | null, lo: number, hi: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, Math.round(n))) : null;
};

function Wordmark({ size, ink, ring }: { size: number; ink: string; ring: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", fontFamily: "Wide", fontSize: size * 1.4, color: ink, lineHeight: 1 }}>
      <span>SN</span>
      <div style={{ width: size * 1.08, height: size * 1.08, borderRadius: 999, border: `${Math.max(3, size * 0.2)}px solid ${ring}`, margin: `0 ${size * 0.06}px 0 ${size * 0.1}px` }} />
      <span>B</span>
    </div>
  );
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = url.searchParams;
  const host = (req.headers.get("x-forwarded-host") ?? url.host).replace(/^www\./, "");
  const link = `${host}/jury`;
  const fontList = await fonts();

  if (q.get("og")) {
    return new ImageResponse(
      (
        <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#c9d8ec", color: "#0a1230", padding: 64 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Wordmark size={34} ink="#0a1230" ring="#ff5a2c" />
            <div style={{ fontFamily: "Mono", fontSize: 22, letterSpacing: 3 }}>BLIND JURY · NO. 001</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontFamily: "Wide", fontSize: 112, lineHeight: 0.9, letterSpacing: -3 }}>YOU&apos;VE GOT</div>
            <div style={{ fontFamily: "Wide", fontSize: 112, lineHeight: 0.9, letterSpacing: -3 }}>OPINIONS.</div>
            <div style={{ fontFamily: "Critic", fontStyle: "italic", fontSize: 54, marginTop: 18 }}>We need ten of them.</div>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "Mono", fontSize: 22, letterSpacing: 2 }}>
            <span>10 OUTFITS · NO FACES · 2 MINUTES</span>
            <span style={{ color: "#ff5a2c" }}>{link.toUpperCase()}</span>
          </div>
        </div>
      ),
      { width: 1200, height: 630, fonts: fontList, headers: { "cache-control": "public, max-age=86400, s-maxage=604800" } },
    );
  }

  const pid = (q.get("p") ?? "") as PersonaId;
  const P = PERSONAS[pid] ?? PERSONAS.diplomat;
  const avg = int(q.get("avg"), 0, 100);
  const match = int(q.get("match"), 0, 100);
  const ev = int(q.get("ev"), 0, 10);
  const ov = int(q.get("ov"), 0, 10);
  const [bl, by, bs] = (q.get("beef") ?? "").split(":");
  const beefLook = LOOK[bl];
  const beefYou = int(by ?? null, 0, 100);
  const beefSnob = int(bs ?? null, 0, 100);

  const word = P.name.replace(/^The /, "").toUpperCase() + ".";
  const nameSize = Math.min(190, Math.floor(952 / (word.length * 0.84)));
  const stats: [string, string][] = [
    ["AVG SCORE", avg == null ? "—" : String(avg)],
    ["TASTE MATCH", match == null ? "—" : `${match}%`],
    ["SCORED UNDER 50", ev == null ? "—" : String(ev)],
    ["SCORED 90+", ov == null ? "—" : String(ov)],
  ];

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: P.bg, color: P.ink, padding: "84px 64px 0" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Wordmark size={40} ink={P.ink} ring={P.accent === P.bg ? P.ink : P.accent === P.ink ? "#ff5a2c" : P.accent} />
          <div style={{ fontFamily: "Mono", fontSize: 26, letterSpacing: 4 }}>BLIND JURY · NO. 001</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", marginTop: 150 }}>
          <div style={{ fontFamily: "Mono", fontSize: 30, letterSpacing: 6, opacity: 0.7 }}>MY CRITIC TYPE</div>
          <div style={{ fontFamily: "Wide", fontSize: 96, lineHeight: 0.9, marginTop: 30, letterSpacing: -2 }}>THE</div>
          <div style={{ fontFamily: "Wide", fontSize: nameSize, lineHeight: 0.9, letterSpacing: -3 }}>{word}</div>
          <div style={{ fontFamily: "Critic", fontStyle: "italic", fontSize: 56, lineHeight: 1.15, marginTop: 44 }}>{P.line}</div>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", marginTop: 72, borderTop: `3px solid ${P.ink}` }}>
          {stats.map(([k, v], i) => (
            <div
              key={k}
              style={{
                width: "50%",
                display: "flex",
                flexDirection: "column",
                padding: "26px 0 22px",
                paddingLeft: i % 2 ? 32 : 0,
                borderBottom: `2px solid ${P.ink}33`,
                borderLeft: i % 2 ? `2px solid ${P.ink}33` : "none",
              }}
            >
              <div style={{ fontFamily: "Mono", fontSize: 24, letterSpacing: 4, opacity: 0.7 }}>{k}</div>
              <div style={{ fontFamily: "Cond", fontSize: 168, lineHeight: 0.86, marginTop: 14 }}>{v}</div>
            </div>
          ))}
        </div>

        {beefLook && beefYou != null && beefSnob != null && (
          <div style={{ display: "flex", flexDirection: "column", marginTop: 40 }}>
            <div style={{ fontFamily: "Mono", fontSize: 24, letterSpacing: 4, opacity: 0.7 }}>BIGGEST BEEF WITH THE CRITIC</div>
            <div style={{ fontFamily: "Sans", fontSize: 40, lineHeight: 1.25, marginTop: 12 }}>
              {`I gave “${beefLook.name}” a ${beefYou}. SNOB gave it a ${beefSnob}.`}
            </div>
          </div>
        )}

        <div style={{ flex: 1 }} />
        <div style={{ display: "flex", flexDirection: "column", background: "#ff5a2c", color: "#070c1f", margin: "0 -64px", padding: "46px 64px 70px" }}>
          <div style={{ fontFamily: "Wide", fontSize: 62, lineHeight: 0.95, letterSpacing: -1 }}>THINK YOU HAVE</div>
          <div style={{ fontFamily: "Wide", fontSize: 62, lineHeight: 0.95, letterSpacing: -1 }}>BETTER TASTE?</div>
          <div style={{ fontFamily: "Mono", fontSize: 30, letterSpacing: 3, marginTop: 24 }}>{link.toUpperCase()}</div>
        </div>
      </div>
    ),
    { width: 1080, height: 1920, fonts: fontList, headers: { "cache-control": "public, max-age=86400, s-maxage=604800, immutable" } },
  );
}
