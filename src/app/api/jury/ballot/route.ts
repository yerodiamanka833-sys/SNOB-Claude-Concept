import { LOOK, LOOKS } from "@/jury/looks";
import { verdictFor } from "@/jury/persona";
import { StorageUnavailable, saveBallot } from "@/jury/server/store";
import { json, tooMany } from "@/jury/server/guard";

export async function POST(req: Request) {
  if (tooMany(req, "ballot", 20)) return json({ error: "slow down" }, 429);
  let body: { id?: unknown; ratings?: unknown; ref?: unknown; ms?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ error: "bad json" }, 400);
  }
  const id = typeof body.id === "string" && /^[A-Za-z0-9-]{8,40}$/.test(body.id) ? body.id : null;
  const raw = body.ratings && typeof body.ratings === "object" ? (body.ratings as Record<string, unknown>) : null;
  if (!id || !raw) return json({ error: "missing fields" }, 400);
  const ratings: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (!LOOK[k] || typeof v !== "number" || !Number.isInteger(v) || v < 0 || v > 100) return json({ error: `bad rating for ${k}` }, 400);
    ratings[k] = v;
  }
  if (Object.keys(ratings).length !== LOOKS.length) return json({ error: "rate all ten" }, 400);
  const ref = typeof body.ref === "string" ? body.ref.replace(/[^\p{L}\p{N} .'-]/gu, "").slice(0, 24) || null : null;
  const ms = typeof body.ms === "number" && body.ms > 0 && body.ms < 86_400_000 ? Math.round(body.ms) : null;
  const v = verdictFor(ratings);
  try {
    await saveBallot({ id, at: new Date().toISOString(), ratings, persona: v.persona.id, ref, ms });
  } catch (e) {
    if (e instanceof StorageUnavailable) return json({ error: "storage", persona: v.persona.id }, 503);
    console.error("ballot save failed", e);
    return json({ error: "save failed", persona: v.persona.id }, 500);
  }
  return json({ ok: true, persona: v.persona.id });
}
