import { timingSafeEqual } from "node:crypto";
import { LOOKS } from "@/jury/looks";
import { readBallots, readSignups } from "@/jury/server/store";
import { tooMany } from "@/jury/server/guard";

const cell = (v: unknown) => {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // keep spreadsheet formulas inert
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const csv = (rows: unknown[][]) => rows.map((r) => r.map(cell).join(",")).join("\n") + "\n";

function keyOk(given: string) {
  const want = process.env.JURY_ADMIN_KEY ?? "";
  if (want.length < 16 || given.length !== want.length) return false;
  return timingSafeEqual(Buffer.from(given), Buffer.from(want));
}

export async function POST(req: Request) {
  if (tooMany(req, "export", 30)) return new Response("Slow down.", { status: 429 });
  const form = await req.formData();
  const key = String(form.get("key") ?? "");
  const what = String(form.get("what") ?? "");
  if (!keyOk(key)) return new Response("Wrong key.", { status: 403, headers: { "cache-control": "no-store" } });
  const day = new Date().toISOString().slice(0, 10);
  let body: string;
  if (what === "waitlist") {
    // Latest entry per email wins.
    const seen = new Map<string, Awaited<ReturnType<typeof readSignups>>[number]>();
    for (const s of await readSignups()) seen.set(s.email, s);
    body = csv([["joined_at", "name", "email", "phone", "city", "critic_type", "invited_by", "ballot_id"], ...[...seen.values()].map((s) => [s.at, s.name, s.email, s.phone, s.city, s.persona, s.ref, s.ballot])]);
  } else if (what === "ballots") {
    const bs = (await readBallots()).sort((a, b) => a.at.localeCompare(b.at));
    body = csv([["submitted_at", "ballot_id", "critic_type", "invited_by", "seconds", ...LOOKS.map((l) => `${l.id} ${l.name}`)], ...bs.map((b) => [b.at, b.id, b.persona, b.ref, b.ms == null ? "" : Math.round(b.ms / 1000), ...LOOKS.map((l) => b.ratings[l.id] ?? "")])]);
  } else {
    return new Response("Unknown export.", { status: 400 });
  }
  return new Response(body, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="snob-${what}-${day}.csv"`,
      "cache-control": "no-store",
    },
  });
}
