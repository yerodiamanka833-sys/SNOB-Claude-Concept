"use client";
import Link from "next/link";
import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { Wordmark } from "@/snob/components/Brand";
import { chime } from "@/snob/lib/feedback";
import { DIMENSIONS, LOOK, snobTotal, tierName } from "../looks";
import { verdictFor } from "../persona";
import type { JuryStats } from "../stats";
import { BigButton, Ticker, shareLink, sharePng, thumb } from "./bits";
import type { JState } from "./JuryApp";

type Patch = (p: Partial<JState>) => void;

function inviteUrl(s: JState, persona: string) {
  const q = new URLSearchParams();
  if (s.signup?.name) q.set("from", s.signup.name.split(" ")[0]);
  q.set("p", persona);
  return `${location.origin}/jury?${q.toString()}`;
}

/* ───────────────────────── 04 · The verdict ───────────────────────── */

export function Verdict({ s, patch }: { s: JState; patch: Patch }) {
  const v = useMemo(() => verdictFor(s.ratings), [s.ratings]);
  const P = v.persona;
  const [stats, setStats] = useState<JuryStats | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => {
    fetch("/api/jury/stats")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && !d.error && setStats(d))
      .catch(() => {});
  }, []);

  const card = `/api/jury/card?${new URLSearchParams({ p: P.id, avg: String(v.avg), match: String(v.match), ev: String(v.evictions), ov: String(v.ovations), beef: `${v.beef.look}:${v.beef.you}:${v.beef.snob}` })}`;
  const shareText = `I'm ${P.name}. Think you have better taste?`;
  const word = P.name.replace(/^The /, "");
  const crowd = (id: string) => {
    const l = stats?.looks.find((x) => x.id === id);
    return l && l.n >= (stats?.minN ?? 5) ? l : null;
  };

  return (
    <>
      <section
        className="relative grain px-5 pt-[calc(env(safe-area-inset-top)+20px)] pb-8"
        style={{ background: P.bg, color: P.ink }}
      >
        <header className="flex items-center justify-between">
          <span style={{ color: P.ink }}>
            <Wordmark
              size={16}
              ring={P.bg === "#ff5a2c" ? P.ink : "var(--flare)"}
            />
          </span>
          <span className="t-label opacity-70">Verdict · Jury No. 001</span>
        </header>
        <div className="t-label mt-10 opacity-70">Your critic type</div>
        <div className="t-display text-[40px] mt-3">The</div>
        {/* Fit the name to the column: expanded caps run ~0.84em per character. */}
        <h1
          className="t-display whitespace-nowrap"
          style={{
            fontSize: `min(76px, calc((min(100vw, 440px) - 40px) / ${((word.length + 1) * 0.84).toFixed(2)}))`,
          }}
        >
          {word}
          <span
            style={{ color: P.accent === P.ink ? "var(--flare)" : P.accent }}
          >
            .
          </span>
        </h1>
        <p className="t-critic text-[26px] leading-[1.1] mt-5">{P.line}</p>
        <p className="t-label mt-4 opacity-60 leading-relaxed">
          How we decided: {P.rule}
        </p>

        <dl
          className="grid grid-cols-2 mt-7"
          style={{ borderTop: `2px solid ${P.ink}` }}
        >
          {(
            [
              ["Avg score", String(v.avg)],
              ["Taste match", `${v.match}%`],
              ["Scored under 50", String(v.evictions)],
              ["Scored 90+", String(v.ovations)],
            ] as const
          ).map(([k, val], i) => (
            <div
              key={k}
              className="py-3.5"
              style={{
                borderBottom: `1px solid ${P.ink}26`,
                borderLeft: i % 2 ? `1px solid ${P.ink}26` : undefined,
                paddingLeft: i % 2 ? 16 : 0,
              }}
            >
              <dt className="t-label opacity-70">{k}</dt>
              <dd className="t-cond text-[64px] leading-[0.85] mt-2 t-num">
                {val}
              </dd>
            </div>
          ))}
        </dl>
        <p className="t-label opacity-60 mt-2 leading-relaxed">
          Taste match = 100 − 2 × your average gap from SNOB&apos;s score.
        </p>

        <div className="mt-6">
          <div className="t-label opacity-70">Biggest beef with the critic</div>
          <p className="t-wide text-[19px] leading-[1.2] mt-1.5">
            You gave &ldquo;{LOOK[v.beef.look].name}&rdquo;{" "}
            {article(v.beef.you)} {v.beef.you}. SNOB gave it{" "}
            {article(v.beef.snob)} {v.beef.snob}.
          </p>
        </div>

        <div className="mt-7 space-y-2.5">
          <button
            onClick={async () => {
              setNote("Printing your card…");
              const r = await sharePng(
                card,
                `snob-${P.id}.png`,
                `${shareText} ${inviteUrl(s, P.id)}`,
              );
              setNote(
                r === "downloaded"
                  ? "Card saved. Post it to your story."
                  : r === "shared"
                    ? "Sent."
                    : null,
              );
            }}
            className="tap w-full h-[56px] rounded-full t-wide text-[14px] uppercase tracking-[0.08em]"
            style={{
              background: P.bg === "#ff5a2c" ? "#070c1f" : "#ff5a2c",
              color: P.bg === "#ff5a2c" ? "#ff5a2c" : "#070c1f",
            }}
          >
            Share my card
          </button>
          <button
            onClick={async () => {
              const r = await shareLink(inviteUrl(s, P.id), shareText);
              setNote(
                r === "copied"
                  ? "Invite link copied."
                  : r === "shared"
                    ? "Sent."
                    : null,
              );
            }}
            className="tap w-full h-[56px] rounded-full t-wide text-[14px] uppercase tracking-[0.08em]"
            style={{ boxShadow: `inset 0 0 0 1.5px ${P.ink}`, color: P.ink }}
          >
            Summon a friend
          </button>
          <p
            className="t-label text-center min-h-4 opacity-80"
            aria-live="polite"
          >
            {note}
          </p>
        </div>
      </section>

      <JoinBlock s={s} patch={patch} persona={P.id} personaName={P.name} />

      <section className="px-5 pt-10 pb-[calc(env(safe-area-inset-bottom)+32px)]">
        <div className="t-label text-ink-2">The reveal</div>
        <h2 className="t-display text-[38px] mt-2">How SNOB scored them</h2>
        <p className="text-[14px] text-ink-2 mt-2 leading-snug">
          The critic scores on the SNOB Index: six categories, 100 points. Tap a
          look for the full breakdown.
        </p>
        <Legend
          hasCrowd={!!stats && stats.looks.some((l) => l.n >= stats.minN)}
        />
        <ul className="mt-2 border-t border-line">
          {s.order.map((id, i) => (
            <LookRow
              key={id}
              n={i + 1}
              id={id}
              you={s.ratings[id]}
              crowd={crowd(id)}
              open={open === id}
              onToggle={() => setOpen(open === id ? null : id)}
            />
          ))}
        </ul>
        <p className="t-label text-ink-3 mt-3 leading-relaxed">
          {stats
            ? stats.ballots >= 1
              ? `${stats.ballots} ballot${stats.ballots === 1 ? "" : "s"} in so far. Jury medians appear once a look has ${stats.minN} ratings.`
              : "You're one of the first. Jury medians appear as ballots come in."
            : "Jury medians appear as ballots come in."}
          {!s.saved &&
            " Your ballot didn't reach us, but your verdict still counts here."}
        </p>
        <IndexExplainer />
        {s.signup && (
          <Link
            href="/"
            className="tap mt-8 flex items-center justify-center w-full h-[56px] rounded-full bg-ink text-bg t-wide text-[13px] uppercase tracking-[0.08em]"
          >
            Poke around the preview →
          </Link>
        )}
      </section>
    </>
  );
}

const article = (n: number) =>
  n === 8 || n === 11 || n === 18 || (n >= 80 && n <= 89) ? "an" : "a";

function Legend({ hasCrowd }: { hasCrowd: boolean }) {
  return (
    <div
      className="flex items-center gap-4 mt-5 t-label text-ink-2"
      aria-hidden
    >
      <span className="flex items-center gap-1.5">
        <span className="w-2.5 h-2.5 rounded-full bg-ink" /> You
      </span>
      <span className="flex items-center gap-1.5">
        <span className="w-2.5 h-2.5 rotate-45 bg-flare" /> SNOB
      </span>
      {hasCrowd && (
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full shadow-[inset_0_0_0_2px_var(--ink)]" />{" "}
          Jury median
        </span>
      )}
    </div>
  );
}

function LookRow({
  n,
  id,
  you,
  crowd,
  open,
  onToggle,
}: {
  n: number;
  id: string;
  you: number;
  crowd: { median: number | null; n: number } | null;
  open: boolean;
  onToggle: () => void;
}) {
  const l = LOOK[id];
  const snob = snobTotal(l);
  const diff = you - snob;
  return (
    <li className="border-b border-line">
      <button
        onClick={onToggle}
        aria-expanded={open}
        className="tap w-full text-left flex gap-3.5 py-3.5"
      >
        <div className="w-[52px] h-[78px] shrink-0 bg-bg-3 overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={thumb(l.fit)}
            alt=""
            className="w-full h-full object-cover"
            loading="lazy"
          />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline justify-between gap-2">
            <span className="t-wide text-[15px] uppercase truncate">
              <span className="t-label text-ink-3 mr-1.5">
                {String(n).padStart(2, "0")}
              </span>
              {l.name}
            </span>
            <span className="t-label text-ink-3 shrink-0">
              {open ? "Close" : "Why?"}
            </span>
          </div>
          <Strip you={you} snob={snob} crowd={crowd?.median ?? null} />
          <div className="flex items-baseline gap-3 mt-1 text-[12.5px] text-ink-2 t-num">
            <span>
              You <b className="text-ink">{you}</b>
            </span>
            <span>
              SNOB <b className="text-ink">{snob}</b>
            </span>
            {crowd?.median != null && (
              <span>
                Jury <b className="text-ink">{Math.round(crowd.median)}</b>
              </span>
            )}
            <span className="ml-auto t-label" style={{ fontSize: 9.5 }}>
              {Math.abs(diff) <= 5
                ? "Same page"
                : diff > 0
                  ? `You +${diff}`
                  : `You ${diff}`}
            </span>
          </div>
        </div>
      </button>
      {open && (
        <div className="pb-5 -mt-1">
          <p className="t-critic text-[21px] leading-[1.15]">
            &ldquo;{l.verdict}&rdquo;
          </p>
          <div className="mt-4 space-y-2">
            {DIMENSIONS.map((d) => (
              <div key={d.id} className="flex items-center gap-3">
                <span className="t-label text-ink-2 w-[78px] shrink-0">
                  {d.name}
                </span>
                <div className="flex-1 h-[6px] bg-ink-4 relative">
                  <div
                    className="absolute inset-y-0 left-0 bg-ink"
                    style={{ width: `${(l.snob[d.id] / d.max) * 100}%` }}
                  />
                </div>
                <span className="t-label w-11 text-right t-num">
                  {l.snob[d.id]}/{d.max}
                </span>
              </div>
            ))}
          </div>
          <dl className="mt-4 grid grid-cols-[56px_1fr] gap-y-1.5 text-[13.5px] leading-snug">
            <dt className="text-up font-bold">+</dt>
            <dd>{l.worked}</dd>
            <dt className="text-flare font-bold">−</dt>
            <dd>{l.hurt}</dd>
            <dt className="t-label pt-[2px]">Fix</dt>
            <dd>{l.fix}</dd>
            <dt className="t-label pt-[2px]">Off to</dt>
            <dd className="text-ink-2">{l.destination}</dd>
          </dl>
          <div className="t-label text-ink-3 mt-3">
            SNOB {snob} · {tierName(snob)}
          </div>
        </div>
      )}
    </li>
  );
}

/** A 0–100 rule with the three opinions on it. */
function Strip({
  you,
  snob,
  crowd,
}: {
  you: number;
  snob: number;
  crowd: number | null;
}) {
  return (
    <div
      className="relative h-5 mt-2"
      role="img"
      aria-label={`You ${you}, SNOB ${snob}${crowd != null ? `, jury median ${Math.round(crowd)}` : ""}`}
    >
      <div className="absolute left-0 right-0 top-1/2 h-px bg-ink-4" />
      {[0, 50, 100].map((t) => (
        <div
          key={t}
          className="absolute top-1/2 -translate-y-1/2 w-px h-2 bg-ink-4"
          style={{ left: `${t}%` }}
        />
      ))}
      <div
        className="absolute top-1/2 h-[2px] -translate-y-1/2 bg-ink-3"
        style={{
          left: `${Math.min(you, snob)}%`,
          width: `${Math.abs(you - snob)}%`,
        }}
      />
      {crowd != null && (
        <div
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[11px] h-[11px] rounded-full bg-bg shadow-[inset_0_0_0_2px_var(--ink)]"
          style={{ left: `${crowd}%` }}
        />
      )}
      <div
        className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[10px] h-[10px] rotate-45 bg-flare shadow-[0_0_0_2px_var(--bg)]"
        style={{ left: `${snob}%` }}
      />
      <div
        className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[11px] h-[11px] rounded-full bg-ink shadow-[0_0_0_2px_var(--bg)]"
        style={{ left: `${you}%` }}
      />
    </div>
  );
}

function IndexExplainer() {
  return (
    <details className="mt-6 group bg-surface">
      <summary className="tap cursor-pointer list-none flex items-center justify-between px-4 py-3.5">
        <span className="t-wide text-[13px] uppercase">
          How the critic scores
        </span>
        <span className="t-label text-ink-2 group-open:hidden">Open</span>
        <span className="t-label text-ink-2 hidden group-open:inline">
          Close
        </span>
      </summary>
      <div className="px-4 pb-4">
        <ul className="space-y-2.5">
          {DIMENSIONS.map((d) => (
            <li key={d.id} className="flex gap-3">
              <span className="t-cond text-[22px] w-8 shrink-0 t-num">
                {d.max}
              </span>
              <div>
                <div className="t-wide text-[13px] uppercase">{d.name}</div>
                <div className="text-[13px] text-ink-2 leading-snug">
                  {d.asks}
                </div>
              </div>
            </li>
          ))}
        </ul>
        <p className="text-[13px] text-ink-2 leading-snug mt-4">
          Never scored: bodies, faces, attractiveness, price tags, logos or
          where the photo was taken. These weights are experimental. Your ballot
          is how we test them.
        </p>
      </div>
    </details>
  );
}

/* ───────────────────────── 05 · Join the list (inline, right after the verdict) ───────────────────────── */

type Errors = Partial<
  Record<"name" | "email" | "phone" | "consent" | "form", string>
>;

function JoinBlock({
  s,
  patch,
  persona,
  personaName,
}: {
  s: JState;
  patch: Patch;
  persona: string;
  personaName: string;
}) {
  const [f, setF] = useState({
    name: "",
    email: "",
    phone: "",
    city: "",
    consent: false,
    company: "",
  });
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const clear = (k: keyof Errors) =>
    setErrors((x) => ({ ...x, [k]: undefined, form: undefined }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const local: Errors = {};
    if (!f.name.trim()) local.name = "We need something to call you.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim()))
      local.email = "That email doesn't look right.";
    if (!f.consent)
      local.consent = "Tick the box so we're allowed to invite you.";
    setErrors(local);
    if (Object.keys(local).length) return;
    setBusy(true);
    try {
      const r = await fetch("/api/jury/waitlist", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...f,
          persona,
          ballot: s.judge || null,
          ref: s.ref,
        }),
      });
      const d = await r.json().catch(() => ({}));
      if (r.status === 422 && d.errors) setErrors(d.errors);
      else if (!r.ok)
        setErrors({
          form:
            r.status === 503
              ? "The list isn't open yet. Try again soon."
              : "Something broke on our end. Try again in a minute.",
        });
      else {
        chime();
        patch({
          signup: { name: f.name.trim(), position: d.position ?? null },
        });
      }
    } catch {
      setErrors({ form: "No connection. Try again." });
    } finally {
      setBusy(false);
    }
  };

  if (s.signup) {
    return (
      <section
        id="join"
        data-theme="dark"
        className="relative grain bg-midnight text-ink px-5 pt-12 pb-10"
      >
        <div className="t-label text-flare">You&apos;re on the list</div>
        {s.signup.position ? (
          <div className="t-cond text-[150px] leading-[0.8] text-flare mt-4 t-num">
            #{s.signup.position}
          </div>
        ) : null}
        <h2 className="t-display text-[44px] mt-4">
          You&apos;re in, {s.signup.name.split(" ")[0]}.
        </h2>
        <p className="t-critic text-[24px] leading-[1.1] mt-3">
          We&apos;ll be in touch before the critic is.
        </p>
        <div className="mt-7 space-y-3">
          <Link
            href="/"
            className="tap flex items-center justify-center w-full h-[58px] rounded-full bg-flare text-midnight t-wide text-[14px] uppercase tracking-[0.08em]"
          >
            Poke around the preview →
          </Link>
          <BigButton
            tone="ghost"
            onClick={async () => {
              const r = await shareLink(
                inviteUrl(s, persona),
                `I'm ${personaName}. Think you have better taste?`,
              );
              setNote(
                r === "copied"
                  ? "Invite link copied."
                  : r === "shared"
                    ? "Sent."
                    : null,
              );
            }}
          >
            Summon someone with worse taste
          </BigButton>
          <p
            className="t-label text-center min-h-4 text-ink-2"
            aria-live="polite"
          >
            {note}
          </p>
        </div>
      </section>
    );
  }

  return (
    <section
      id="join"
      data-theme="dark"
      className="relative grain bg-midnight text-ink pb-10"
    >
      <Ticker
        items={[
          "Join the list",
          "Invite-only",
          "City by city",
          "Tomorrow, they judge you",
        ]}
      />
      <div className="px-5 pt-10">
        <div className="t-label text-flare">You passed. Now get in</div>
        <h2 className="t-display text-[clamp(48px,14vw,64px)] mt-3">
          Join
          <br />
          the list<span className="text-flare">.</span>
        </h2>
        <p className="t-critic text-[26px] leading-[1.08] mt-3">
          Tomorrow, they judge you.
        </p>
        <p className="text-[15px] text-ink-2 mt-3 leading-snug">
          SNOB opens invite-only, city by city. Leave your details and
          you&apos;re in the first wave, as {personaName}.
        </p>

        <form onSubmit={submit} noValidate className="relative mt-7 space-y-6">
          <Field label="First name" error={errors.name}>
            <input
              value={f.name}
              onChange={(e) => (
                setF({ ...f, name: e.target.value }),
                clear("name")
              )}
              autoComplete="given-name"
              maxLength={40}
              required
              aria-invalid={!!errors.name}
              className="input"
            />
          </Field>
          <Field label="Email" error={errors.email}>
            <input
              value={f.email}
              onChange={(e) => (
                setF({ ...f, email: e.target.value }),
                clear("email")
              )}
              type="email"
              inputMode="email"
              autoComplete="email"
              maxLength={120}
              required
              aria-invalid={!!errors.email}
              className="input"
            />
          </Field>
          <Field
            label="Phone · optional"
            hint="For one text on the day you're in."
            error={errors.phone}
          >
            <input
              value={f.phone}
              onChange={(e) => (
                setF({ ...f, phone: e.target.value }),
                clear("phone")
              )}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              maxLength={24}
              aria-invalid={!!errors.phone}
              className="input"
            />
          </Field>
          <Field
            label="City · optional"
            hint="We open where the waitlist is loudest."
          >
            <input
              value={f.city}
              onChange={(e) => setF({ ...f, city: e.target.value })}
              autoComplete="address-level2"
              maxLength={40}
              placeholder="Chicago"
              className="input"
            />
          </Field>
          <div
            aria-hidden
            className="absolute -left-[9999px] w-px h-px overflow-hidden"
          >
            <label>
              Company
              <input
                tabIndex={-1}
                autoComplete="off"
                value={f.company}
                onChange={(e) => setF({ ...f, company: e.target.value })}
              />
            </label>
          </div>

          <label className="tap flex gap-3 items-start cursor-pointer">
            <input
              type="checkbox"
              checked={f.consent}
              onChange={(e) => (
                setF({ ...f, consent: e.target.checked }),
                clear("consent")
              )}
              className="peer sr-only"
              aria-invalid={!!errors.consent}
            />
            <span
              className={`mt-0.5 w-6 h-6 shrink-0 grid place-items-center peer-focus-visible:outline-2 peer-focus-visible:outline-flare peer-focus-visible:outline-offset-2 ${f.consent ? "bg-ink text-bg" : "shadow-[inset_0_0_0_2px_var(--ink)]"}`}
              aria-hidden
            >
              {f.consent && (
                <svg width="14" height="14" viewBox="0 0 14 14">
                  <path
                    d="M2.5 7.5l3 3 6-7"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    fill="none"
                  />
                </svg>
              )}
            </span>
            <span className="text-[13.5px] leading-snug">
              Send me my SNOB invite and launch news by email (and one text, if
              I left a number). Unsubscribe any time.{" "}
              <a
                href="/jury/privacy"
                className="underline underline-offset-2"
                target="_blank"
              >
                How we use this
              </a>
              .
            </span>
          </label>
          {errors.consent && (
            <p className="t-label text-flare -mt-3">{errors.consent}</p>
          )}
          {errors.form && (
            <p className="text-[14px] text-flare">{errors.form}</p>
          )}

          <BigButton type="submit" disabled={busy}>
            {busy ? "Adding you…" : "Join the list"}
          </BigButton>
        </form>
      </div>
    </section>
  );
}

function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="t-label text-ink">{label}</span>
      {children}
      {error ? (
        <span className="block t-label text-flare mt-1.5">{error}</span>
      ) : hint ? (
        <span className="block text-[12.5px] text-ink-3 mt-1.5">{hint}</span>
      ) : null}
    </label>
  );
}
