"use client";
/* eslint-disable @next/next/no-img-element */
import { motion } from "framer-motion";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { chime } from "@/snob/lib/feedback";
import { LOOK, snobTotal } from "../looks";
import { verdictFor, type Verdict } from "../persona";
import InvitePass from "@/vendor/kokonutui/invite-pass";
import ParticleButton, { type ParticleButtonStatus } from "@/vendor/kokonutui/particle-button";
import ReceiptPrinter from "@/vendor/kokonutui/receipt-printer";
import { FloatingInput } from "@/vendor/watermelon/floating-input";
import { Scramble, SplitChars } from "./anime";
import { article } from "./Breakdown";
import { img, shareLink, sharePng } from "./bits";
import { Count, FLARE, ICE, INK, POWDER, Rise, ease } from "./Story";
import type { JState } from "./JuryApp";

type Patch = (p: Partial<JState>) => void;
const TOP = "pt-[calc(env(safe-area-inset-top)+70px)]";
const BOTTOM = "pb-[calc(env(safe-area-inset-bottom)+30px)]";

export type VerdictId = "persona" | "numbers" | "split" | "beef" | "list";
export const VERDICT_LIST: VerdictId[] = ["persona", "numbers", "split", "beef", "list"];
export function verdictTone(id: VerdictId, v: Verdict) {
  const P = v.persona;
  if (id === "persona") return { bg: P.bg, ink: P.ink, d: 6800 };
  if (id === "numbers") return { bg: P.bg, ink: P.ink, d: 6500 };
  if (id === "split") return { bg: ICE, ink: INK, d: 9500 };
  if (id === "beef") return { bg: POWDER, ink: INK, d: 7200 };
  return { bg: ICE, ink: INK, d: null };
}

function Kicker({ children, d = 0 }: { children: ReactNode; d?: number }) {
  return (
    <motion.div
      className="t-label"
      initial={{ opacity: 0 }}
      animate={{ opacity: 0.65 }}
      transition={{ duration: 0.5, delay: d }}
    >
      {typeof children === "string" ? <Scramble text={children} delay={d} /> : children}
    </motion.div>
  );
}
const fade = (d: number) => ({
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, delay: d, ease },
});

export function cardUrl(v: Verdict) {
  return `/api/jury/card?${new URLSearchParams({
    p: v.persona.id,
    avg: String(v.avg),
    match: String(v.match),
    ev: String(v.evictions),
    ov: String(v.ovations),
    beef: `${v.beef.look}:${v.beef.you}:${v.beef.snob}`,
  })}`;
}
export function inviteUrl(s: JState, persona: string) {
  const q = new URLSearchParams();
  if (s.signup?.name) q.set("from", s.signup.name.split(" ")[0]);
  q.set("p", persona);
  return `${location.origin}/jury?${q.toString()}`;
}

/* ─── The beat between the last vote and the verdict (also saves the ballot) ─── */
const shortDate = () =>
  new Date().toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const ballotNo = (id: string) => {
  let n = 7;
  for (const c of id) n = (n * 31 + c.charCodeAt(0)) % 9973;
  return String(n).padStart(4, "0");
};

export function Deliberate({ s, patch }: { s: JState; patch: Patch }) {
  const lines = ["Counting the evictions…", "Arguing with the critic…", "Reaching a verdict…"];
  const [i, setI] = useState(0);
  const [printed, setPrinted] = useState(false);
  const save = useRef<Promise<boolean> | null>(null);
  const [date] = useState(shortDate);
  const v = verdictFor(s.ratings);
  const snobAvg = Math.round(s.order.reduce((a, id) => a + snobTotal(LOOK[id]), 0) / s.order.length);

  // Fetch the chart code for the "split" scene while the ballot prints.
  useEffect(() => {
    void import("./taste-chart");
  }, []);
  useEffect(() => {
    const t = setInterval(() => setI((x) => Math.min(lines.length - 1, x + 1)), 900);
    save.current = s.saved
      ? Promise.resolve(true)
      : fetch("/api/jury/ballot", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ id: s.judge, ratings: s.ratings, ref: s.ref, ms: s.ms }),
        })
          .then((r) => r.ok)
          .catch(() => false);
    // If the printer never reports in, don't strand anyone here.
    const bail = setTimeout(() => setPrinted(true), 7000);
    return () => {
      clearInterval(t);
      clearTimeout(bail);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!printed) return;
    let live = true;
    const t = setTimeout(async () => {
      const ok = await (save.current ?? Promise.resolve(false));
      if (!live) return;
      chime();
      patch({ step: "verdict", at: 0, saved: ok });
    }, 1300);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [printed, patch]);

  return (
    <div className="absolute inset-0 flex flex-col items-center px-6 pt-[calc(env(safe-area-inset-top)+34px)] pb-[calc(env(safe-area-inset-bottom)+20px)]" style={{ color: INK }}>
      <div className="t-label opacity-60">The jury is deliberating</div>
      <motion.p
        key={i}
        className="t-critic text-[7.4cqw] leading-[1.05] mt-1.5 text-center"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        aria-live="polite"
      >
        {lines[i]}
      </motion.p>
      {/* KokonutUI receipt printer: your ballot, itemised. Pull it to tear it off. */}
      <div className="relative flex-1 min-h-0 w-full mt-5 grid place-items-center" data-interactive>
        <ReceiptPrinter
          className="h-full max-h-[30rem] w-[min(18rem,86cqw)] shadow-[0_30px_60px_-30px_rgb(10_18_48/0.5)]"
          merchant="SNOB Blind Jury"
          order={`Ballot No. ${ballotNo(s.judge || "x")}`}
          date={date}
          rows={s.order.map((id) => ({ name: LOOK[id].name, value: String(s.ratings[id]) }))}
          summary={[
            { name: "Your average", value: String(v.avg) },
            { name: "SNOB average", value: String(snobAvg) },
          ]}
          total={{ name: "Verdict", value: "Sealed" }}
          footer="Everybody's a critic."
          speed={2.4}
          onPrinted={() => setPrinted(true)}
          doneLabel="Sealed ✓"
        />
      </div>
    </div>
  );
}

/* ─── Your critic type ─── */
function BigRing({ value, color, track }: { value: number; color: string; track: string }) {
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90" aria-hidden>
      <circle cx="50" cy="50" r="45" fill="none" stroke={track} strokeWidth="5" />
      <motion.circle
        cx="50"
        cy="50"
        r="45"
        fill="none"
        stroke={color}
        strokeWidth="5"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: value / 100 }}
        transition={{ duration: 1.5, delay: 0.3, ease }}
      />
    </svg>
  );
}

export function PersonaScene({ v }: { v: Verdict }) {
  const P = v.persona;
  const word = P.name.replace(/^The /, "");
  const ring = P.bg === FLARE ? INK : FLARE;
  return (
    <div className={`absolute inset-0 flex flex-col px-6 ${TOP} ${BOTTOM}`}>
      <div className="relative flex-1 min-h-0 grid place-items-center">
        <motion.div
          className="relative aspect-square h-full max-h-[64cqw]"
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.9, ease }}
        >
          <BigRing value={v.avg} color={ring} track={`color-mix(in srgb, ${P.ink} 14%, transparent)`} />
          <div className="absolute inset-0 grid place-items-center text-center">
            <div>
              <div className="t-cond text-[24cqw] leading-[0.8]">
                <Count to={v.avg} delay={0.3} duration={1.5} />
              </div>
              <div className="t-label mt-2 opacity-65">Your average</div>
            </div>
          </div>
        </motion.div>
      </div>
      <Kicker d={0.6}>Your critic type</Kicker>
      <div className="mt-2">
        <Rise className="t-display text-[9cqw] leading-[0.9]" delay={0.7} lines={["The"]} />
        <h1
          className="t-display whitespace-nowrap leading-[0.86] overflow-hidden pb-[0.06em]"
          style={{
            fontSize: `min(19cqw, calc((100cqw - 48px) / ${((word.length + 1) * 0.84).toFixed(2)}))`,
          }}
        >
          <SplitChars as="span" className="block" text={word} dot={ring} delay={0.8} step={45} from="center" />
        </h1>
      </div>
      <motion.p className="t-critic text-[6.6cqw] leading-[1.08] mt-4" {...fade(1.3)}>
        {P.line}
      </motion.p>
      <motion.p
        className="t-label mt-4 leading-relaxed"
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.55 }}
        transition={{ delay: 1.8 }}
        style={{ fontSize: 9.5 }}
      >
        How we decided: {P.rule}
      </motion.p>
    </div>
  );
}

/* ─── Your numbers ─── */
export function Numbers({ v, ms }: { v: Verdict; ms: number | null }) {
  const P = v.persona;
  const secs = ms ? Math.max(1, Math.round(ms / 1000)) : null;
  const time = secs ? `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}` : "—";
  const line = `color-mix(in srgb, ${P.ink} 18%, transparent)`;
  return (
    <div className={`absolute inset-0 flex flex-col justify-end px-6 ${BOTTOM}`}>
      <Kicker>Taste match with the critic</Kicker>
      <div className="t-cond text-[46cqw] leading-[0.78] mt-2">
        <Count to={v.match} delay={0.2} duration={1.3} suffix="%" />
      </div>
      <motion.p className="t-critic text-[6.4cqw] leading-[1.08] mt-3" {...fade(0.9)}>
        {v.match >= 80
          ? "Suspiciously close. Do you work here?"
          : v.match >= 60
            ? "You see what the critic sees. Mostly."
            : v.match >= 40
              ? "You and the critic would argue at dinner."
              : "You and the critic have never met."}
      </motion.p>
      <motion.dl className="grid grid-cols-3 mt-8" style={{ borderTop: `2px solid ${P.ink}` }} {...fade(1.2)}>
        {(
          [
            ["Under 50", String(v.evictions)],
            ["90 or more", String(v.ovations)],
            ["Time", time],
          ] as const
        ).map(([k, val], i) => (
          <div key={k} className="pt-3" style={{ borderLeft: i ? `1px solid ${line}` : undefined, paddingLeft: i ? 14 : 0 }}>
            <dt className="t-label opacity-65" style={{ fontSize: 9.5 }}>
              {k}
            </dt>
            <dd className="t-cond text-[13cqw] leading-[0.85] mt-1.5 t-num">{val}</dd>
          </div>
        ))}
      </motion.dl>
      <motion.p
        className="t-label mt-5 opacity-50 leading-relaxed"
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.5 }}
        transition={{ delay: 1.6 }}
        style={{ fontSize: 9 }}
      >
        Taste match = 100 − 2 × your average gap from SNOB&apos;s score.
      </motion.p>
    </div>
  );
}

/* ─── Where you split: all ten, you vs SNOB (Apache ECharts) ─── */
export function Split({ s, v }: { s: JState; v: Verdict }) {
  const box = useRef<HTMLDivElement>(null);
  const legend = useRef<HTMLDivElement>(null);
  const rows = s.order
    .filter((id) => typeof s.ratings[id] === "number")
    .map((id) => ({ id, name: LOOK[id].name, you: s.ratings[id], snob: snobTotal(LOOK[id]) }))
    .sort((a, b) => b.snob - a.snob || a.name.localeCompare(b.name));
  const close = rows.filter((r) => Math.abs(r.you - r.snob) <= 10).length;
  const beefName = LOOK[v.beef.look].name;
  const key = rows.map((r) => `${r.id}:${r.you}`).join(",");

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let live = true;
    let chart: { dispose: () => void } | null = null;
    const font = legend.current ? getComputedStyle(legend.current).fontFamily : "monospace";
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    import("./taste-chart").then(({ mountSplit }) => {
      if (live) chart = mountSplit(el, rows, { beef: v.beef.look, font, reduced });
    });
    return () => {
      live = false;
      chart?.dispose();
    };
    // rows is derived from `key`
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, v.beef.look]);

  return (
    <div className={`absolute inset-0 flex flex-col px-6 ${TOP} ${BOTTOM}`}>
      <Kicker>All ten, side by side</Kicker>
      <Rise
        className="t-display text-[8.6cqw] leading-[0.92] mt-2"
        lines={[close >= 7 ? "Mostly in step." : "Where you split."]}
      />
      <motion.div
        ref={legend}
        className="t-label flex items-center gap-4 mt-4"
        style={{ fontSize: 9.5 }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.8 }}
        transition={{ delay: 0.3 }}
        aria-hidden
      >
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full" style={{ background: "#2f55c8" }} />
          You
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rotate-45 scale-90" style={{ background: "#e04a1c" }} />
          SNOB
        </span>
        <span className="flex items-center gap-1.5 opacity-70">
          <span className="w-4 h-0.5 rounded-full" style={{ background: INK }} />
          The gap
        </span>
      </motion.div>
      <motion.div
        className="relative flex-1 min-h-0 mt-2 -mx-1"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.25, duration: 0.4 }}
        data-interactive
      >
        <div
          ref={box}
          className="absolute inset-0"
          role="img"
          aria-label={`Your scores against SNOB's for all ten looks. You were within 10 points on ${close} of 10. Furthest apart on ${beefName}.`}
        />
        <table className="sr-only">
          <caption>Your score and SNOB&apos;s score for each look, sorted by SNOB&apos;s score</caption>
          <thead>
            <tr>
              <th scope="col">Look</th>
              <th scope="col">You</th>
              <th scope="col">SNOB</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <th scope="row">{r.name}</th>
                <td>{r.you}</td>
                <td>{r.snob}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </motion.div>
      <motion.p className="t-critic text-[6.2cqw] leading-[1.08] mt-3" {...fade(1.2)}>
        Within 10 of the critic on {close} of 10. Furthest apart on {beefName}.
      </motion.p>
      <motion.div
        className="t-label mt-2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.5 }}
        transition={{ delay: 1.5 }}
        style={{ fontSize: 9.5 }}
      >
        Sorted by SNOB&apos;s score. Tap a row for both numbers.
      </motion.div>
    </div>
  );
}

/* ─── Your biggest beef ─── */
export function Beef({ v }: { v: Verdict }) {
  const l = LOOK[v.beef.look];
  const gap = Math.abs(v.beef.you - v.beef.snob);
  return (
    <div className={`absolute inset-0 flex flex-col px-6 ${TOP} ${BOTTOM}`}>
      <Kicker>{gap >= 8 ? "Your biggest beef with the critic" : "You barely disagreed. Closest call:"}</Kicker>
      <Rise className="t-display text-[8.6cqw] leading-[0.92] mt-2" lines={[l.name]} />
      <div className="relative flex-1 min-h-0 mt-4">
        <motion.div
          className="absolute inset-y-0 left-0 aspect-[422/680] max-w-[62%] rounded-[22px] overflow-hidden shadow-[0_30px_60px_-24px_rgb(10_18_48/0.45)]"
          initial={{ y: 30, opacity: 0, rotate: -2 }}
          animate={{ y: 0, opacity: 1, rotate: -2 }}
          transition={{ duration: 0.8, delay: 0.1, ease }}
        >
          <img src={img(l.fit)} alt="" className="w-full h-full object-cover" />
        </motion.div>
        <div className="absolute right-0 top-[8%] flex flex-col gap-3 items-end">
          {(
            [
              ["You", v.beef.you, 0.5],
              ["SNOB", v.beef.snob, 0.9],
            ] as const
          ).map(([k, n, d]) => (
            <motion.div
              key={k}
              className={`rounded-2xl px-4 py-3 min-w-[34cqw] shadow-[0_16px_40px_-20px_rgb(10_18_48/0.5)] ${k === "SNOB" ? "bg-flare text-midnight" : "bg-white/85 backdrop-blur-md"}`}
              initial={{ x: 30, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: d, duration: 0.5, ease }}
            >
              <div className="t-label opacity-70" style={{ fontSize: 9 }}>
                {k}
              </div>
              <div className="t-cond text-[19cqw] leading-[0.82] mt-1 t-num">
                <Count to={n} delay={d} duration={0.8} />
              </div>
            </motion.div>
          ))}
        </div>
      </div>
      <motion.p className="t-critic text-[6.2cqw] leading-[1.08] mt-5" {...fade(1.4)}>
        &ldquo;{l.verdict}&rdquo;
      </motion.p>
      <motion.div
        className="t-label mt-2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.5 }}
        transition={{ delay: 1.7 }}
        style={{ fontSize: 9.5 }}
      >
        You gave it {article(v.beef.you)} {v.beef.you}. SNOB gave it {article(v.beef.snob)} {snobTotal(l)}.
      </motion.div>
    </div>
  );
}

/* ─── Join the list → you're in ─── */
type Errors = Partial<Record<"name" | "email" | "phone" | "form", string>>;

export function List({
  s,
  v,
  patch,
  later,
  onJoin,
  onBreakdown,
}: {
  s: JState;
  v: Verdict;
  patch: Patch;
  /** they tapped "Not now" */
  later: boolean;
  onJoin: () => void;
  onBreakdown: () => void;
}) {
  if (s.signup || later) return <Done s={s} v={v} onBreakdown={onBreakdown} onJoin={onJoin} />;
  return <Join s={s} v={v} patch={patch} />;
}

function Join({ s, v, patch }: { s: JState; v: Verdict; patch: Patch }) {
  const [f, setF] = useState({ name: "", email: "", phone: "", company: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<ParticleButtonStatus>("idle");
  const edit = (k: "name" | "email" | "phone", val: string) => {
    setF((x) => ({ ...x, [k]: val }));
    setErrors((x) => ({ ...x, [k]: undefined, form: undefined }));
    if (status === "error") setStatus("idle");
  };
  const fail = (e: Errors) => {
    setErrors(e);
    setStatus("error");
    setTimeout(() => setStatus((x) => (x === "error" ? "idle" : x)), 2600);
  };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (status === "pending" || status === "success") return;
    const local: Errors = {};
    if (!f.name.trim()) local.name = "We need something to call you.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) local.email = "That email doesn't look right.";
    if (f.phone.trim() && f.phone.replace(/\D/g, "").length < 7) local.phone = "That number looks short.";
    if (Object.keys(local).length) return fail(local);
    setErrors({});
    setStatus("pending");
    try {
      const r = await fetch("/api/jury/waitlist", {
        method: "POST",
        headers: { "content-type": "application/json" },
        // Pressing "Get my invite" under the disclosure is the consent.
        body: JSON.stringify({ ...f, consent: true, persona: v.persona.id, ballot: s.judge || null, ref: s.ref }),
      });
      const d = await r.json().catch(() => ({}));
      if (r.status === 422 && d.errors) return fail(d.errors);
      if (!r.ok)
        return fail({
          form: r.status === 503 ? "The list isn't open yet. Try again soon." : "Something broke on our end. Try again in a minute.",
        });
      // Let the check and the particle burst land before the ticket prints.
      setStatus("success");
      chime();
      setTimeout(() => patch({ signup: { name: f.name.trim(), position: d.position ?? null } }), 1000);
    } catch {
      fail({ form: "No connection. Try again." });
    }
  };
  return (
    <div className={`absolute inset-0 overflow-y-auto overscroll-contain ${TOP} ${BOTTOM}`} data-interactive>
      <div className="px-6 min-h-full flex flex-col">
        <Kicker>You&apos;re {v.persona.name}. Now get in.</Kicker>
        <Rise as="h1" className="t-display text-[13cqw] leading-[0.86] mt-2" lines={["Join", "the list."]} />
        <motion.p className="t-critic text-[6cqw] leading-[1.08] mt-3" {...fade(0.3)}>
          SNOB opens invite-only, city by city. Tomorrow, they judge you.
        </motion.p>
        <motion.form onSubmit={submit} noValidate className="relative mt-auto pt-4 space-y-3" {...fade(0.45)}>
          <FloatingInput
            label="First name"
            value={f.name}
            onChange={(e) => edit("name", e.target.value)}
            error={errors.name}
            autoComplete="given-name"
            enterKeyHint="next"
            maxLength={40}
            required
          />
          <FloatingInput
            label="Email"
            value={f.email}
            onChange={(e) => edit("email", e.target.value)}
            error={errors.email}
            type="email"
            inputMode="email"
            autoComplete="email"
            enterKeyHint="next"
            maxLength={120}
            required
          />
          <FloatingInput
            label="Phone · optional"
            value={f.phone}
            onChange={(e) => edit("phone", e.target.value)}
            error={errors.phone}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            enterKeyHint="done"
            maxLength={24}
          />
          <div aria-hidden className="absolute -left-[9999px] w-px h-px overflow-hidden">
            <label>
              Company
              <input tabIndex={-1} autoComplete="off" value={f.company} onChange={(e) => setF({ ...f, company: e.target.value })} />
            </label>
          </div>
          {errors.form && <p className="text-[14px] text-flare">{errors.form}</p>}
          {/* KokonutUI particle button: spinner while we save, then a drawn check and a burst. */}
          <div className="pt-3">
            <ParticleButton
              type="submit"
              fill
              status={status}
              particleColor={FLARE}
              pendingLabel="Adding you"
              successLabel="You're in"
              errorLabel="Check the form"
              className="tap w-full h-[60px] rounded-full bg-ink text-bg t-wide text-[15px] uppercase tracking-[0.08em] data-[status=success]:bg-flare data-[status=success]:text-midnight data-[status=error]:bg-flare data-[status=error]:text-midnight"
            >
              Get my invite
            </ParticleButton>
          </div>
          <p className="text-[12px] leading-snug opacity-60">
            We&apos;ll email your invite and launch news, and text once if you add a number. Unsubscribe anytime.{" "}
            <a href="/jury/privacy" target="_blank" className="underline underline-offset-2">
              Privacy
            </a>
          </p>
        </motion.form>
      </div>
    </div>
  );
}

function Done({
  s,
  v,
  onBreakdown,
  onJoin,
}: {
  s: JState;
  v: Verdict;
  onBreakdown: () => void;
  onJoin: () => void;
}) {
  const P = v.persona;
  const [note, setNote] = useState<string | null>(null);
  const [date] = useState(() => new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }));
  const shareText = `I'm ${P.name}. Think you have better taste?`;
  return (
    <div className={`absolute inset-0 overflow-y-auto overscroll-contain ${TOP} ${BOTTOM}`} data-interactive>
      <div className="px-6 min-h-full flex flex-col">
        {s.signup ? (
          <>
            <Kicker>You&apos;re on the list</Kicker>
            <Rise as="h1" className="t-display text-[10cqw] leading-[0.9] mt-2" lines={[`You're in, ${s.signup.name.split(" ")[0]}.`]} />
            {/* KokonutUI boarding pass, reissued as your invite. */}
            <motion.div
              className="mt-5"
              initial={{ opacity: 0, y: 40, rotate: -4 }}
              animate={{ opacity: 1, y: 0, rotate: -1.5 }}
              transition={{ type: "spring", stiffness: 160, damping: 18, delay: 0.15 }}
            >
              <InvitePass
                name={s.signup.name}
                position={s.signup.position}
                critic={P.name.replace(/^The /, "")}
                match={v.match}
                date={date}
              />
            </motion.div>
          </>
        ) : (
          <>
            <Kicker>No pressure</Kicker>
            <Rise as="h1" className="t-display text-[12cqw] leading-[0.88] mt-2" lines={["The list", "stays open."]} />
            <motion.p className="t-critic text-[6.6cqw] leading-[1.08] mt-3" {...fade(0.3)}>
              Show off your verdict in the meantime.
            </motion.p>
          </>
        )}
        <motion.div className="mt-auto pt-6 space-y-2.5" {...fade(0.6)}>
          {!s.signup && (
            <button
              onClick={onJoin}
              className="tap w-full h-[58px] rounded-full bg-ink text-bg t-wide text-[14px] uppercase tracking-[0.08em]"
            >
              Join the list
            </button>
          )}
          <button
            onClick={async () => {
              setNote("Printing your card…");
              const r = await sharePng(cardUrl(v), `snob-${P.id}.png`, `${shareText} ${inviteUrl(s, P.id)}`);
              setNote(r === "downloaded" ? "Card saved. Post it to your story." : r === "shared" ? "Sent." : null);
            }}
            className="tap w-full h-[58px] rounded-full bg-flare text-midnight t-wide text-[14px] uppercase tracking-[0.08em]"
          >
            Share my card
          </button>
          <div className={s.signup ? "grid grid-cols-2 gap-2.5" : ""}>
            <button
              onClick={async () => {
                const r = await shareLink(inviteUrl(s, P.id), shareText);
                setNote(r === "copied" ? "Invite link copied." : r === "shared" ? "Sent." : null);
              }}
              className="tap w-full h-[52px] rounded-full t-wide text-[12px] uppercase tracking-[0.06em] shadow-[inset_0_0_0_1.5px_currentColor]"
            >
              Summon a friend
            </button>
            {s.signup && (
              <Link
                href="/"
                className="tap flex items-center justify-center w-full h-[52px] rounded-full bg-ink text-bg t-wide text-[12px] uppercase tracking-[0.06em]"
              >
                Peek inside →
              </Link>
            )}
          </div>
          <div className="flex items-center justify-between pt-1">
            <button onClick={onBreakdown} className="tap t-label h-9 underline underline-offset-4 opacity-75">
              How SNOB scored all ten
            </button>
            <span className="t-label opacity-70 text-right" aria-live="polite" style={{ fontSize: 9.5 }}>
              {note}
            </span>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
