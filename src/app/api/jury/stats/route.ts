import { connection } from "next/server";
import { computeStats } from "@/jury/stats";
import { StorageUnavailable, countSignups, listBallots } from "@/jury/server/store";
import { json } from "@/jury/server/guard";

// Cached at the edge for 10 minutes so a busy invite doesn't burn the free
// Blob allowance: one list() per refresh, not per visitor.
export async function GET() {
  await connection();
  try {
    const [ballots, waitlist] = await Promise.all([listBallots(), countSignups().catch(() => null)]);
    return json(computeStats(ballots, waitlist), 200, { "cache-control": "public, max-age=0, s-maxage=600, stale-while-revalidate=86400" });
  } catch (e) {
    if (e instanceof StorageUnavailable) return json({ error: "storage" }, 503);
    console.error("stats failed", e);
    return json({ error: "stats failed" }, 500);
  }
}
