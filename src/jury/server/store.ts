/**
 * Jury storage.
 *
 * Production: a PRIVATE Vercel Blob store (free on the Hobby plan). Every
 * ballot and every signup is its own small JSON object, so concurrent writes
 * never collide. Ballot ratings are also encoded in the object's pathname,
 * which lets the stats endpoint read every ballot with a single `list()` call
 * instead of downloading each file.
 *
 * Local dev: plain JSON files under ./.data (git-ignored).
 */
import { promises as fs } from "node:fs";
import path from "node:path";
import { BALLOT_ID, LOOKS } from "../looks";

export type StoredBallot = { id: string; at: string; ratings: Record<string, number>; persona: string; ref: string | null; ms: number | null };
export type Signup = {
  id: string;
  at: string;
  name: string;
  email: string;
  phone: string | null;
  city: string | null;
  consent: true;
  persona: string | null;
  ballot: string | null;
  ref: string | null;
};

const BALLOTS = `jury/${BALLOT_ID}/ballots/`;
const WAITLIST = "jury/waitlist/";
const LOCAL = path.join(process.cwd(), ".data");

export function storageMode(): "blob" | "local" | "none" {
  if (process.env.BLOB_READ_WRITE_TOKEN || (process.env.BLOB_STORE_ID && process.env.VERCEL_OIDC_TOKEN)) return "blob";
  if (process.env.VERCEL) return "none"; // read-only filesystem: refuse rather than silently drop data
  return "local";
}

export class StorageUnavailable extends Error {}

const encode = (r: Record<string, number>) => LOOKS.map((l) => (typeof r[l.id] === "number" ? String(r[l.id]) : "x")).join(".");
function decode(s: string): Record<string, number> {
  const parts = s.split(".");
  const out: Record<string, number> = {};
  LOOKS.forEach((l, i) => {
    const n = Number(parts[i]);
    if (parts[i] !== "x" && Number.isInteger(n) && n >= 0 && n <= 100) out[l.id] = n;
  });
  return out;
}
// <base36 time>_<id>_<ratings>_<persona>.json
const ballotName = (b: StoredBallot) => `${Date.parse(b.at).toString(36)}_${b.id}_${encode(b.ratings)}_${b.persona}.json`;
function parseBallotName(name: string): Pick<StoredBallot, "id" | "at" | "ratings" | "persona"> | null {
  const m = /^([0-9a-z]+)_([A-Za-z0-9-]+)_([0-9x.]+)_([a-z]+)\.json$/.exec(name);
  if (!m) return null;
  return { at: new Date(parseInt(m[1], 36)).toISOString(), id: m[2], ratings: decode(m[3]), persona: m[4] };
}

async function blob() {
  return import("@vercel/blob");
}

async function putJSON(pathname: string, data: unknown) {
  const mode = storageMode();
  if (mode === "none") throw new StorageUnavailable("No storage configured");
  const body = JSON.stringify(data);
  if (mode === "blob") {
    const { put } = await blob();
    await put(pathname, body, { access: "private", contentType: "application/json", addRandomSuffix: false });
    return;
  }
  const file = path.join(LOCAL, pathname);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, body);
}

async function listNames(prefix: string): Promise<string[]> {
  const mode = storageMode();
  if (mode === "none") throw new StorageUnavailable("No storage configured");
  if (mode === "blob") {
    const { list } = await blob();
    const names: string[] = [];
    let cursor: string | undefined;
    do {
      const page = await list({ prefix, cursor, limit: 1000 });
      for (const b of page.blobs) names.push(b.pathname.slice(prefix.length));
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    return names;
  }
  try {
    return await fs.readdir(path.join(LOCAL, prefix));
  } catch {
    return [];
  }
}

async function readJSON<T>(pathname: string): Promise<T | null> {
  if (storageMode() === "blob") {
    const { get } = await blob();
    const res = await get(pathname, { access: "private", useCache: false });
    if (!res || !res.stream) return null;
    return JSON.parse(await new Response(res.stream).text()) as T;
  }
  try {
    return JSON.parse(await fs.readFile(path.join(LOCAL, pathname), "utf8")) as T;
  } catch {
    return null;
  }
}

export async function saveBallot(b: StoredBallot) {
  await putJSON(BALLOTS + ballotName(b), b);
}

/** One ballot per judge: if a retry saved twice, the latest one counts. */
export async function listBallots() {
  const names = await listNames(BALLOTS);
  const latest = new Map<string, NonNullable<ReturnType<typeof parseBallotName>>>();
  for (const b of names.map(parseBallotName)) {
    if (!b) continue;
    const prev = latest.get(b.id);
    if (!prev || b.at >= prev.at) latest.set(b.id, b);
  }
  return [...latest.values()];
}

/** Full ballot records (includes referral + timing). Admin export only. */
export async function readBallots(): Promise<StoredBallot[]> {
  const names = await listNames(BALLOTS);
  const out = await Promise.all(names.map((n) => readJSON<StoredBallot>(BALLOTS + n)));
  return out.filter((x): x is StoredBallot => !!x);
}

export async function saveSignup(s: Signup): Promise<number> {
  await putJSON(`${WAITLIST}${Date.parse(s.at).toString(36)}_${s.id}.json`, s);
  return (await listNames(WAITLIST)).length;
}

export async function countSignups() {
  return (await listNames(WAITLIST)).length;
}

export async function readSignups(): Promise<Signup[]> {
  const names = await listNames(WAITLIST);
  const out = await Promise.all(names.map((n) => readJSON<Signup>(WAITLIST + n)));
  return out.filter((x): x is Signup => !!x).sort((a, b) => a.at.localeCompare(b.at));
}
