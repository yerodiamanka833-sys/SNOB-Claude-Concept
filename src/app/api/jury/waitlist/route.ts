import { PERSONAS } from "@/jury/persona";
import { StorageUnavailable, saveSignup } from "@/jury/server/store";
import { json, tooMany } from "@/jury/server/guard";

const clean = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, max) : "");

export async function POST(req: Request) {
  if (tooMany(req, "waitlist", 8)) return json({ error: "slow down" }, 429);
  let b: Record<string, unknown>;
  try {
    b = await req.json();
  } catch {
    return json({ error: "bad json" }, 400);
  }
  // Honeypot: real people never see this field.
  if (clean(b.company, 80)) return json({ ok: true, position: null });
  const name = clean(b.name, 40);
  const email = clean(b.email, 120).toLowerCase();
  const phoneRaw = clean(b.phone, 24);
  const city = clean(b.city, 40) || null;
  const errors: Record<string, string> = {};
  if (!name) errors.name = "We need something to call you.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) errors.email = "That email doesn't look right.";
  const digits = phoneRaw.replace(/\D/g, "");
  if (phoneRaw && (!/^[+\d][\d\s().-]*$/.test(phoneRaw) || digits.length < 7 || digits.length > 15)) errors.phone = "That number doesn't look right.";
  if (b.consent !== true) errors.consent = "Tick the box so we're allowed to invite you.";
  if (Object.keys(errors).length) return json({ error: "invalid", errors }, 422);
  const persona = typeof b.persona === "string" && b.persona in PERSONAS ? b.persona : null;
  const ballot = typeof b.ballot === "string" && /^[A-Za-z0-9-]{8,40}$/.test(b.ballot) ? b.ballot : null;
  const ref = clean(b.ref, 24).replace(/[^\p{L}\p{N} .'-]/gu, "") || null;
  try {
    const position = await saveSignup({
      id: crypto.randomUUID(),
      at: new Date().toISOString(),
      name,
      email,
      phone: phoneRaw || null,
      city,
      consent: true,
      persona,
      ballot,
      ref,
    });
    return json({ ok: true, position });
  } catch (e) {
    if (e instanceof StorageUnavailable) return json({ error: "storage" }, 503);
    console.error("signup failed", e);
    return json({ error: "save failed" }, 500);
  }
}
