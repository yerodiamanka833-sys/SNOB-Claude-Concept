"use client";
/**
 * SNOB's sheets, in the iOS idiom: a bar with a centred title and a way out,
 * content in inset grouped blocks, interactive detents from the apple Sheet.
 */
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode, type RefObject, type SVGProps } from "react";
import { useSnob, type Submission } from "../store";
import { useUI } from "../ui";
import { getFit } from "../data/fits";
import { CATEGORIES, INTENSITIES, critique } from "../data/critic";
import { ALIGNMENT, FRIENDS, ME_ID, RIVALRY, avatarFit, person, weekScores, bestThree, TODAY_POSTS } from "../data/world";
import { myStats, myWeek } from "../data/derive";
import { hash } from "../lib/rand";
import { DEMO_DATE, parseISO } from "../lib/time";
import { chime, tap, thud } from "../lib/feedback";
import { Avatar, FitImg, Portal, TierTag } from "../components/Bits";
import { Ring, Stamp, Wordmark } from "../components/Brand";
import { MirrorBars } from "../components/Charts";
import { IBookmark, IDownload, IGavel, ISound } from "../components/Icons";
import { Sheet } from "../apple/Sheet";
import { Button, GlassButton, Group, IconTile, Row, Switch, toast } from "../apple/Controls";
import { SCamera, SCheck, SJudge, SShare, SXmark } from "../apple/Symbols";
import { fade, springs } from "../apple/motion";
import { BoxScore, CriticNotes, MarkedPhoto } from "./Breakdown";
import { useNow } from "./Today";

/* ───────── Shared pieces ───────── */

type IconType = ComponentType<SVGProps<SVGSVGElement> & { size?: number }>;

const DOW3 = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MON3 = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function dayLabel(iso: string) {
  const d = parseISO(iso);
  return `${DOW3[d.getUTCDay()]} ${d.getUTCDate()} ${MON3[d.getUTCMonth()]}`;
}
const firstOf = (full: string) => full.split(" ")[0];
const scoreColor = (s: number) => (s >= 90 ? "var(--tint-text)" : undefined);
const TINTED = "bg-[color-mix(in_srgb,var(--tint)_15%,transparent)] text-tint-text";

/** Close for view sheets: a glass X, always top-right. */
function CloseButton({ onClick, label = "Close" }: { onClick: () => void; label?: string }) {
  return <GlassButton icon={SXmark} label={label} onClick={onClick} size={36} />;
}

/** Section inside a sheet: sentence-case title, content on the 20pt margin. */
function Section({ title, children, className = "" }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={`mt-9 ${className}`}>
      <h3 className="t-title-3 text-label px-5 pb-2 pt-1">{title}</h3>
      <div className="px-4">{children}</div>
    </section>
  );
}

/** A row of tinted action buttons, glyph over label (the Contacts / Maps idiom). */
function ActionRow({
  actions,
  className = "",
}: {
  actions: {
    label: string;
    icon: ReactNode;
    onClick: () => void;
    pressed?: boolean;
    ariaLabel?: string;
  }[];
  className?: string;
}) {
  return (
    <div
      className={`px-4 grid gap-2 ${className}`}
      style={{
        gridTemplateColumns: `repeat(${actions.length}, minmax(0, 1fr))`,
      }}
    >
      {actions.map((a, k) => (
        <button
          key={k}
          aria-label={a.ariaLabel}
          aria-pressed={a.pressed}
          onClick={() => {
            tap();
            a.onClick();
          }}
          className="press h-[60px] rounded-[16px] bg-card text-tint-text flex flex-col items-center justify-center gap-[3px]"
        >
          {a.icon}
          <span className="t-caption-1 font-semibold">{a.label}</span>
        </button>
      ))}
    </div>
  );
}

/* Local symbols in the SF manner (same grid and weight as apple/Symbols). */
const sym = (size = 24): SVGProps<SVGSVGElement> => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
});
type SP = SVGProps<SVGSVGElement> & { size?: number };
const SPeople = ({ size, ...p }: SP) => (
  <svg {...sym(size)} {...p}>
    <circle cx="9" cy="8.5" r="3.2" />
    <path d="M3.5 19c.8-3.2 3-5 5.5-5s4.7 1.8 5.5 5" />
    <path d="M15.5 5.6a3.2 3.2 0 010 5.8M17.6 14.4c1.5.7 2.5 2.3 2.9 4.6" />
  </svg>
);
const SArrowsUpDown = ({ size, ...p }: SP) => (
  <svg {...sym(size)} {...p}>
    <path d="M8 19V5M4.5 8.5L8 5l3.5 3.5" />
    <path d="M16 5v14M12.5 15.5L16 19l3.5-3.5" />
  </svg>
);
const SOnce = ({ size, ...p }: SP) => (
  <svg {...sym(size)} {...p}>
    <rect x="3.5" y="5" width="17" height="15.5" rx="4" />
    <path d="M3.5 10h17M8 3v3.5M16 3v3.5" />
    <path d="M11 13.6l1.4-.9v5" />
  </svg>
);
const SMessage = ({ size, ...p }: SP) => (
  <svg {...sym(size)} {...p}>
    <path d="M12 4.5c4.7 0 8.5 3.1 8.5 7s-3.8 7-8.5 7c-1 0-2-.1-2.9-.4L5 19.5l1.1-3.3C4.5 14.9 3.5 13.3 3.5 11.5c0-3.9 3.8-7 8.5-7z" fill="currentColor" stroke="none" />
  </svg>
);
const SEnvelope = ({ size, ...p }: SP) => (
  <svg {...sym(size)} {...p}>
    <rect x="3.5" y="5.5" width="17" height="13" rx="3" />
    <path d="M4.5 7.5l7.5 5.5 7.5-5.5" />
  </svg>
);
const SCopy = ({ size, ...p }: SP) => (
  <svg {...sym(size)} {...p}>
    <rect x="8.5" y="8.5" width="11" height="12" rx="2.6" />
    <path d="M15.5 8.5V6.1A2.6 2.6 0 0012.9 3.5H7.1A2.6 2.6 0 004.5 6.1v7.8a2.6 2.6 0 002.6 2.6h1.4" />
  </svg>
);
const SPhoto = ({ size, ...p }: SP) => (
  <svg {...sym(size)} {...p}>
    <rect x="3.5" y="5" width="17" height="14" rx="3.2" />
    <circle cx="9" cy="10" r="1.6" />
    <path d="M20.5 15.5l-4.3-4.3-7.7 7.8" />
  </svg>
);
/* ───────── Any fit ───────── */

export function FitSheet() {
  const ui = useUI();
  const name = useSnob((s) => s.name);
  const saved = useSnob((s) => s.saved);
  const toggleSave = useSnob((s) => s.toggleSave);
  // Keep the last fit while the sheet slides away, so it leaves with its content.
  const [kept, setKept] = useState(ui.fit);
  if (ui.fit && ui.fit !== kept) setKept(ui.fit);
  const f = ui.fit ?? kept;
  const close = () => ui.showFit(null);
  const fit = f ? getFit(f.fitId) : null;
  const intensity = f?.intensity ?? "honest";
  const c = fit && f && f.score ? critique(fit, f.score, intensity, f.seed ?? (f.personId === ME_ID ? fit.id : f.fitId + f.personId), f.variant ?? 0) : null;
  const mine = f?.personId === ME_ID;
  const who = f ? (mine ? name : person(f.personId).name) : "";
  const isSaved = f ? saved.includes(f.fitId) : false;
  const friend = f && FRIENDS.some((p) => p.id === f.personId);

  const actions = f
    ? [
        {
          label: isSaved ? "Saved" : "Save",
          icon: <IBookmark size={21} filled={isSaved} />,
          pressed: isSaved,
          onClick: () => {
            toggleSave(f.fitId);
            toast(isSaved ? "Removed from saved" : "Saved to your profile");
          },
        },
        ...(friend
          ? [
              {
                label: "Head to head",
                icon: <SPeople size={21} />,
                onClick: () => ui.showH2H(f.personId),
              },
            ]
          : []),
      ]
    : [];

  return (
    <Sheet open={!!ui.fit} onClose={close} label="Fit review" title={mine ? "Your fit" : f ? `${firstOf(who)}’s fit` : ""} trailing={<CloseButton onClick={close} />}>
      {f && fit && (
        <div className="pb-12">
          <div className="px-5 pt-2 flex items-center gap-3">
            <Avatar fitId={avatarFit(f.personId)} size={44} />
            <div className="flex-1 min-w-0">
              <div className="t-headline text-label truncate">{who}</div>
              <div className="t-footnote text-label-2">
                {dayLabel(f.date)} · {mine ? "Hyde Park" : person(f.personId).hood}
              </div>
            </div>
          </div>

          {c ? (
            <>
              <div className="px-5 mt-5 flex items-end gap-4">
                <span className="t-score text-[88px]" style={{ color: scoreColor(f.score) }}>
                  {f.score}
                </span>
                <div className="pb-3 flex flex-col items-start gap-1.5">
                  <TierTag score={f.score} />
                  {f.approval != null && <span className="t-footnote text-label-2 t-num">{f.approval}% public approval</span>}
                </div>
              </div>
              <p className="px-5 mt-3 t-critic text-[26px] leading-[1.12] text-label">“{c.headline}”</p>
              <ActionRow className="mt-6" actions={actions} />
              <div className="px-4 mt-7">
                <MarkedPhoto fit={fit} maxHeight={480} />
              </div>
              <Section title="Box score">
                <BoxScore cats={c.cats} />
              </Section>
              <Section title="The critic’s notes">
                <CriticNotes c={c} intensity={intensity} fit={fit} />
              </Section>
            </>
          ) : (
            <>
              <div className="px-5 mt-5 flex items-end gap-3">
                <span className="t-score text-[80px]">
                  {f.approval}
                  <span className="text-[44px] text-label-2">%</span>
                </span>
                <span className="t-subhead text-label-2 pb-3">public approval today</span>
              </div>
              <p className="px-5 t-subhead text-label-2 mt-2">AI scores are private to each player. Public boards only ever show what strangers voted.</p>
              <ActionRow className="mt-6" actions={actions} />
              <div className="px-4 mt-7">
                <MarkedPhoto fit={{ ...fit, standoutIdx: null, weaknessIdx: null }} maxHeight={500} />
              </div>
            </>
          )}
        </div>
      )}
    </Sheet>
  );
}

/* ───────── Head to head ───────── */

export function H2HSheet() {
  const ui = useUI();
  const [kept, setKept] = useState(ui.h2h);
  if (ui.h2h && ui.h2h !== kept) setKept(ui.h2h);
  const pid = ui.h2h ?? kept;
  const close = () => ui.showH2H(null);
  return (
    <Sheet open={!!ui.h2h} onClose={close} label="Head to head" title="Head to head" trailing={<CloseButton onClick={close} />}>
      {pid && <H2HBody pid={pid} />}
    </Sheet>
  );
}

function H2HBody({ pid }: { pid: string }) {
  const sub = useSnob((s) => s.submission);
  const name = useSnob((s) => s.name);
  const st = useMemo(() => myStats(sub), [sub]);
  const p = person(pid);
  const them = firstOf(p.name);
  const r = RIVALRY[pid] ?? { w: 5, l: 5 };
  const mine = bestThree(myWeek(sub).map((x) => x.score));
  const theirs = bestThree(weekScores(pid).map((x) => x.score));
  const theirCats = CATEGORIES.map((c, i) => {
    const base = p.skill + ((hash(pid + c.id) % 11) - 5);
    return Math.max(50, Math.min(97, Math.round(base + (i === 4 ? 2 : 0))));
  });
  const theirToday = TODAY_POSTS.find((x) => x.personId === pid);
  const last5 = [0, 1, 2, 3, 4].map((k) => (hash(pid + "w" + k) % (r.w + r.l) < r.w ? "W" : "L"));
  const align = ALIGNMENT[pid] ?? 50;

  return (
    <div className="pb-12">
      {/* the matchup */}
      <div className="px-5 pt-3 grid grid-cols-[1fr_auto_1fr] items-start gap-2">
        <div className="flex flex-col items-center gap-2 min-w-0">
          <Avatar fitId={sub?.fitId ?? avatarFit(ME_ID)} size={68} ring="var(--tint)" />
          <span className="t-subhead font-semibold text-label truncate max-w-full">{name}</span>
        </div>
        <div className="text-center pt-2.5">
          <div className="t-score text-[56px] t-num text-label">
            {r.w}
            <span className="text-label-3">–</span>
            {r.l}
          </div>
          <div className="t-footnote text-label-2 mt-1">All-time weekly record</div>
        </div>
        <div className="flex flex-col items-center gap-2 min-w-0">
          <Avatar fitId={avatarFit(pid)} size={68} ring="var(--label-3)" />
          <span className="t-subhead font-semibold text-label truncate max-w-full">{them}</span>
        </div>
      </div>
      {r.tag && (
        <div className="flex justify-center mt-4">
          <span className={`h-7 px-3 rounded-full inline-flex items-center t-subhead font-semibold ${TINTED}`}>{r.tag}</span>
        </div>
      )}

      <Group header="Last five weeks" className="mt-8" footer="Oldest first.">
        <div className="flex items-center justify-between px-4 py-3.5" aria-label={`Last five weeks: ${last5.map((x) => (x === "W" ? "won" : "lost")).join(", ")}`}>
          {last5.map((x, k) => (
            <span key={k} aria-hidden className={`w-11 h-11 rounded-full grid place-items-center t-headline ${x === "W" ? "bg-label text-bg" : "bg-fill text-label-2"}`}>
              {x}
            </span>
          ))}
        </div>
      </Group>

      <Group header="This week" className="mt-8" footer="Average of each player’s best three days.">
        <div className="grid grid-cols-2">
          {[
            { who: "You", v: mine.avg, win: mine.avg > theirs.avg },
            { who: them, v: theirs.avg, win: theirs.avg > mine.avg },
          ].map((x, k) => (
            <div key={x.who} className={`px-4 py-3.5 ${k ? "shadow-[inset_0.5px_0_0_var(--separator)]" : ""}`}>
              <div className="t-footnote font-semibold text-label-2">{x.who}</div>
              <div className="t-score text-[36px] t-num mt-1" style={{ color: x.win ? "var(--tint-text)" : undefined }}>
                {x.v.toFixed(1)}
              </div>
            </div>
          ))}
        </div>
      </Group>

      {sub && theirToday && (
        <section className="mt-8 px-4">
          <h3 className="t-title-3 text-label px-1 pb-2 pt-1">Today, side by side</h3>
          <div className="grid grid-cols-2 gap-3">
            {[
              { fitId: sub.fitId, score: sub.score, who: "You" },
              { fitId: theirToday.fitId, score: theirToday.score, who: them },
            ].map((x) => (
              <div key={x.who}>
                <div className="aspect-[3/4.2] relative overflow-hidden rounded-[18px] bg-card">
                  <FitImg fit={x.fitId} thumb className="w-full h-full" />
                </div>
                <div className="flex justify-between items-baseline mt-2 px-1">
                  <span className="t-subhead font-semibold text-label">{x.who}</span>
                  <span className="t-score text-[24px]" style={{ color: scoreColor(x.score) }}>
                    {x.score}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <Group header="Season categories" className="mt-8">
        <div className="p-4">
          <MirrorBars
            leftName={name}
            rightName={them}
            rows={CATEGORIES.map((c, i) => ({
              label: c.name,
              a: st.cats[i],
              b: theirCats[i],
            }))}
          />
        </div>
      </Group>

      <Group header="Taste alignment" className="mt-8">
        <div className="p-4 flex items-center gap-4">
          <Ring size={72} stroke={5} value={align} color="var(--tint)" track="var(--fill-2)">
            <span className="t-score text-[20px] t-num">{align}%</span>
          </Ring>
          <p className="t-subhead text-label flex-1">
            {align > 65 ? "You vote alike. Suspiciously alike." : align < 45 ? "You agree on almost nothing. This is why it’s fun." : "You agree just often enough to argue about the rest."}
          </p>
        </div>
      </Group>
    </div>
  );
}

/* ───────── Settings ───────── */

/** A text field inside a grouped row: label on the left, value editable in place on the right. */
function FieldRow({
  label,
  value,
  onChange,
  prefix,
  placeholder,
  last,
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  prefix?: string;
  placeholder?: string;
  last?: boolean;
  autoComplete?: string;
}) {
  return (
    <label className="flex items-center gap-3 pl-4 pr-4 min-h-[48px] cursor-text">
      <div className={`flex-1 min-w-0 flex items-center gap-3 self-stretch ${last ? "" : "shadow-[inset_0_-0.5px_0_var(--separator)]"}`}>
        <span className="t-body text-label shrink-0">{label}</span>
        <span className="flex-1 min-w-0 flex items-center justify-end t-body text-label-2">
          {prefix && <span aria-hidden>{prefix}</span>}
          <span className="inline-grid min-w-0 max-w-full">
            <span aria-hidden className="invisible whitespace-pre col-start-1 row-start-1 pl-px">
              {value || placeholder}
            </span>
            <input
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder={placeholder}
              autoComplete={autoComplete}
              size={1}
              autoCapitalize={prefix ? "none" : "words"}
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="done"
              onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
              className="col-start-1 row-start-1 w-0 min-w-full bg-transparent text-right text-label-2 focus:text-label outline-none placeholder:text-label-3 caret-[var(--tint)]"
              aria-label={label}
              data-no-drag
            />
          </span>
        </span>
      </div>
    </label>
  );
}

export function SettingsSheet() {
  const ui = useUI();
  const s = useSnob();
  const [confirm, setConfirm] = useState(false);
  const close = () => ui.close("settings");
  return (
    <>
      <Sheet
        open={ui.settings}
        onClose={close}
        label="Settings"
        title="Settings"
        trailing={
          <Button variant="plain" size="sm" onClick={close} className="-mr-2">
            Done
          </Button>
        }
      >
        <div className="pt-3 pb-14 flex flex-col gap-8">
          <Group header="Profile" footer="Friends find you by your handle. Your city was set from your location when you joined.">
            <FieldRow label="Name" value={s.name} onChange={(v) => s.set({ name: v.slice(0, 14) })} placeholder="Your name" autoComplete="given-name" />
            <FieldRow
              label="Handle"
              prefix="@"
              value={s.handle}
              onChange={(v) =>
                s.set({
                  handle: v
                    .toLowerCase()
                    .replace(/[^a-z0-9._]/g, "")
                    .slice(0, 20),
                })
              }
              placeholder="handle"
              autoComplete="username"
            />
            <Row title="City" detail={s.city} last />
          </Group>

          <Group header="Default critic" footer="The standard never changes. Only the bedside manner.">
            {INTENSITIES.map((it, k) => {
              const on = s.criticDefault === it.id;
              return (
                <Row
                  key={it.id}
                  title={it.name}
                  subtitle={it.blurb}
                  last={k === INTENSITIES.length - 1}
                  onPress={() => s.set({ criticDefault: it.id })}
                  ariaLabel={`${it.name}. ${it.blurb}${on ? " Selected." : ""}`}
                  trailing={<SCheck size={20} className={`shrink-0 text-tint-text transition-opacity duration-150 ${on ? "opacity-100" : "opacity-0"}`} />}
                />
              );
            })}
          </Group>

          <Group>
            <Row
              leading={<IconTile icon={ISound} color="var(--tint)" fg="var(--on-tint)" />}
              title="Sound & haptics"
              trailing={<Switch checked={s.sound} onChange={(v) => s.set({ sound: v })} label="Sound and haptics" />}
              last
            />
          </Group>

          <Group header="Demo" footer="Prototype tools. They only change this device.">
            <Row
              leading={<IconTile icon={SCamera} color="var(--label)" fg="var(--bg)" />}
              title="Reset today’s fit"
              onPress={() => {
                s.resetToday();
                close();
                toast("Today’s fit cleared");
              }}
            />
            <Row
              leading={<IconTile icon={SJudge} color="var(--label)" fg="var(--bg)" />}
              title="Reset today’s ballot"
              onPress={() => {
                s.resetBallot();
                toast("Ballot reset");
              }}
              last
            />
          </Group>

          <Group footer="Clears your fit, votes, groups and settings, then replays onboarding.">
            <button
              onClick={() => {
                tap();
                setConfirm(true);
              }}
              className="press-row w-full min-h-[48px] px-4 t-body font-semibold text-tint-text"
            >
              Reset everything
            </button>
          </Group>

          <Group
            header="About"
            footer="Concept prototype. All people, scores, votes and rankings are simulated. Photography: Fashionpedia dataset (Creative Commons, Unsplash and Pexels licences), cropped collar-down and background-removed."
          >
            <a href="/credits" className="press-row w-full flex items-center gap-3 pl-4 pr-4 min-h-[48px]">
              <IconTile icon={SPhoto} color="var(--label)" fg="var(--bg)" />
              <span className="flex-1 t-body text-label">Photo credits</span>
              <svg width="8" height="14" viewBox="0 0 8 14" className="shrink-0 text-label-3 -mr-0.5" aria-hidden>
                <path d="M1.5 1.5L6.5 7l-5 5.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </a>
          </Group>
        </div>
      </Sheet>

      <ConfirmSheet
        open={confirm}
        title="Reset everything?"
        message="Your fit, votes, groups and settings will be cleared, and onboarding will start again. This can’t be undone."
        action="Reset everything"
        onCancel={() => setConfirm(false)}
        onConfirm={() => {
          setConfirm(false);
          s.resetDemo();
          ui.close("settings");
        }}
      />
    </>
  );
}

/**
 * Confirmation for a destructive action, as an iOS action sheet: it rises from
 * the bottom, near the row that asked for it, and leaves the same way.
 */
function ConfirmSheet({ open, title, message, action, onConfirm, onCancel }: { open: boolean; title: string; message: string; action: string; onConfirm: () => void; onCancel: () => void }) {
  const reduce = useReducedMotion();
  // Escape cancels the confirmation only, not the sheet underneath.
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopImmediatePropagation();
      onCancel();
    };
    window.addEventListener("keydown", k, true);
    return () => window.removeEventListener("keydown", k, true);
  }, [open, onCancel]);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open) panel.current?.querySelector<HTMLButtonElement>("button[data-cancel]")?.focus({ preventScroll: true });
  }, [open]);
  return (
    <Portal>
      <AnimatePresence>
        {open && (
          <motion.div key="confirm" className="absolute inset-0 z-[55]">
            <motion.div
              className="absolute inset-0"
              style={{ background: "var(--scrim-modal)" }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={fade}
              onClick={onCancel}
              aria-hidden
            />
            <motion.div
              ref={panel}
              role="alertdialog"
              aria-modal="true"
              aria-label={title}
              aria-describedby="snob-confirm-msg"
              className="absolute left-2 right-2 flex flex-col gap-2"
              style={{ bottom: "calc(max(var(--sab), 8px) + 4px)" }}
              initial={reduce ? { opacity: 0 } : { y: "130%" }}
              animate={reduce ? { opacity: 1 } : { y: 0 }}
              exit={reduce ? { opacity: 0 } : { y: "130%" }}
              transition={reduce ? fade : springs.sheet}
            >
              <div className="rounded-[24px] bg-card shadow-[var(--mat-shadow)] overflow-hidden">
                <div className="px-6 pt-4 pb-3.5 text-center">
                  <div className="t-footnote font-semibold text-label">{title}</div>
                  <div id="snob-confirm-msg" className="t-footnote text-label-2 mt-0.5">
                    {message}
                  </div>
                </div>
                <button
                  onClick={() => {
                    thud();
                    onConfirm();
                  }}
                  className="press-row w-full h-[56px] t-title-3 font-semibold text-tint-text shadow-[inset_0_0.5px_0_var(--separator)]"
                >
                  {action}
                </button>
              </div>
              <button
                data-cancel
                onClick={() => {
                  tap();
                  onCancel();
                }}
                className="press w-full h-[56px] rounded-[24px] bg-card shadow-[var(--mat-shadow)] t-title-3 font-semibold text-label"
              >
                Cancel
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Portal>
  );
}

/* ───────── Today's full result ───────── */

export function ResultSheet() {
  const ui = useUI();
  const sub = useSnob((s) => s.submission);
  const saved = useSnob((s) => s.saved);
  const toggleSave = useSnob((s) => s.toggleSave);
  if (!sub) return null;
  const fit = sub.userFit ?? getFit(sub.fitId);
  const c = critique(fit, sub.score, sub.intensity, fit.id);
  const critic = INTENSITIES.find((i) => i.id === sub.intensity)?.name ?? sub.intensity;
  const isSaved = saved.includes(sub.fitId);
  const appeal = sub.appeal;
  const close = () => ui.close("result");
  return (
    <Sheet open={ui.result} onClose={close} label="Today's result" title="Today" trailing={<CloseButton onClick={close} />}>
      <div className="pb-12">
        <div className="px-5 pt-1 t-footnote font-semibold text-label-2">
          {dayLabel(DEMO_DATE)} · {critic} critic
        </div>
        <div className="px-5 mt-1 flex items-end gap-4">
          <span className="t-score text-[104px]" style={{ color: scoreColor(sub.score) }}>
            {sub.score}
          </span>
          <div className="pb-4 min-w-0">
            <div className="t-title-2 text-label">{c.tier.name}</div>
            {appeal?.status === "done" && <div className="t-footnote text-label-2 mt-0.5">Amended by the jury</div>}
          </div>
        </div>
        <p className="px-5 mt-3 t-critic text-[26px] leading-[1.12] text-label">“{c.headline}”</p>

        <ActionRow
          className="mt-6"
          actions={[
            {
              label: "Share",
              icon: <SShare size={21} />,
              onClick: () => ui.open("share"),
            },
            {
              label: appeal ? (appeal.status === "done" ? "Verdict" : "Jury out") : "Appeal",
              ariaLabel: appeal ? (appeal.status === "done" ? "Appeal verdict" : "Appeal pending") : "Appeal",
              icon: <IGavel size={21} />,
              onClick: () => ui.open("appeal"),
            },
            {
              label: isSaved ? "Saved" : "Save",
              icon: <IBookmark size={21} filled={isSaved} />,
              pressed: isSaved,
              onClick: () => {
                toggleSave(sub.fitId);
                toast(isSaved ? "Removed from saved" : "Saved to your profile");
              },
            },
          ]}
        />

        {appeal && (
          <div className="mx-4 mt-4 rounded-[18px] bg-card p-4">
            <JuryStatus sub={sub} />
          </div>
        )}

        <div className="px-4 mt-7">
          <MarkedPhoto fit={fit} maxHeight={470} />
        </div>
        <Section title="Box score">
          <BoxScore cats={c.cats} />
        </Section>
        <Section title="The critic’s notes">
          <CriticNotes c={c} intensity={sub.intensity} fit={fit} />
        </Section>
      </div>
    </Sheet>
  );
}

/* ───────── Appeal ───────── */

const JURY_MS = 14000;

/** Calm, continuous progress: a linear fill toward the verdict, no spinner. */
function JuryProgress({ startedAt }: { startedAt: number }) {
  const p = useMotionValue(0);
  const width = useTransform(p, (v) => `${Math.max(4, v * 100)}%`);
  useEffect(() => {
    const elapsed = Date.now() - startedAt;
    p.set(Math.min(1, elapsed / JURY_MS));
    const a = animate(p, 1, {
      duration: Math.max(0, JURY_MS - elapsed) / 1000,
      ease: "linear",
    });
    return () => a.stop();
  }, [startedAt, p]);
  return (
    <div className="mt-3 h-[6px] rounded-full bg-fill-2 overflow-hidden" role="progressbar" aria-label="Jury progress">
      <motion.div className="h-full rounded-full bg-tint" style={{ width }} />
    </div>
  );
}

function JuryStatus({ sub }: { sub: Submission }) {
  const now = useNow(500);
  const a = sub.appeal;
  if (!a) return null;
  const from = a.originalScore ?? sub.score;
  if (a.status === "done") {
    const up = a.humanScore > from;
    const same = a.humanScore === from;
    return (
      <div className="flex items-center justify-between gap-4" role="status">
        <div className="min-w-0">
          <div className="t-headline text-label">{up ? "Appeal upheld" : same ? "Score affirmed" : "Appeal backfired"}</div>
          <div className="t-subhead text-label-2 mt-0.5">{up ? "The jury sided with you. Official score amended." : "The jury agreed with SNOB. Or worse."}</div>
        </div>
        <div className="shrink-0 flex items-baseline gap-1.5" aria-label={`From ${from} to ${a.humanScore}`}>
          <span className="t-score text-[26px] text-label-3">{from}</span>
          <span className="t-subhead text-label-3" aria-hidden>
            →
          </span>
          <span className="t-score text-[40px]" style={{ color: up ? "var(--tint-text)" : undefined }}>
            {a.humanScore}
          </span>
        </div>
      </div>
    );
  }
  const jurors = Math.max(1, Math.min(49, Math.round(((now - a.startedAt) / JURY_MS) * 50)));
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <div className="t-headline text-label">The jury is out</div>
        <div className="t-subhead text-label-2 t-num">{jurors} of 50 voted</div>
      </div>
      <JuryProgress startedAt={a.startedAt} />
      <div className="t-footnote text-label-2 mt-2">Scoring blind, without the critic’s number.</div>
    </div>
  );
}

function Explainer({ icon: Icon, title, text }: { icon: IconType; title: string; text: string }) {
  return (
    <li className="flex items-start gap-3.5">
      <span className="w-8 shrink-0 grid place-items-center text-tint-text pt-px">
        <Icon size={26} />
      </span>
      <div className="min-w-0">
        <div className="t-headline text-label">{title}</div>
        <div className="t-subhead text-label-2">{text}</div>
      </div>
    </li>
  );
}

export function AppealSheet() {
  const ui = useUI();
  const sub = useSnob((s) => s.submission);
  const startAppeal = useSnob((s) => s.startAppeal);
  const open = ui.appeal;
  // The verdict lands while you're watching: a thud, on the same frame it appears.
  const status = sub?.appeal?.status;
  const prev = useRef(status);
  useEffect(() => {
    if (open && prev.current === "pending" && status === "done") thud();
    prev.current = status;
  }, [status, open]);
  if (!sub) return null;
  // Juries are blunt but rarely generous at the top: high scores move less, and nobody gets a 100 on appeal.
  const h = hash(sub.fitId + "jury");
  const delta = sub.score >= 90 ? (h % 5) - 2 : (h % 9) - 3;
  const human = Math.max(0, Math.min(98, sub.score + delta));
  const filed = !!sub.appeal;
  const critic = (INTENSITIES.find((i) => i.id === sub.intensity)?.name ?? sub.intensity).toLowerCase();
  const close = () => ui.close("appeal");
  const bar = (label: string) => (
    <Button variant="plain" size="sm" onClick={close} className={label === "Cancel" ? "-ml-2" : "-mr-2"}>
      {label}
    </Button>
  );

  return (
    <Sheet open={open} onClose={close} detents={["medium", "large"]} label="Appeal" title="Appeal" leading={filed ? undefined : bar("Cancel")} trailing={filed ? bar("Done") : undefined}>
      <AnimatePresence mode="popLayout" initial={false}>
        {!filed ? (
          <motion.div key="ask" className="px-5 pt-2 pb-10" exit={{ opacity: 0, scale: 0.98 }} transition={springs.ui}>
            <div className="flex items-center gap-4">
              <div className="w-[68px] h-[68px] shrink-0 rounded-[20px] bg-card grid place-items-center t-score text-[32px]" style={{ color: scoreColor(sub.score) }}>
                {sub.score}
              </div>
              <div className="min-w-0">
                <h2 className="t-title-2 text-label">Take it to the people</h2>
                <p className="t-subhead text-label-2">Your score from the {critic} critic. The jury never sees it.</p>
              </div>
            </div>
            <ul className="mt-6 flex flex-col gap-4">
              <Explainer icon={SPeople} title="50 strangers score it blind" text="Anonymous Chicagoans judge the fit, not the number." />
              <Explainer icon={SArrowsUpDown} title="Their score becomes yours" text="Higher, and your score goes up. Lower, and it goes down." />
              <Explainer icon={SOnce} title="One appeal a day" text="No take-backs. Courage." />
            </ul>
            <Button
              variant="filled"
              icon={IGavel}
              className="w-full mt-7"
              onClick={() => {
                startAppeal(human);
                chime();
              }}
            >
              Send to the jury
            </Button>
          </motion.div>
        ) : (
          <motion.div key="status" className="px-5 pt-2 pb-10" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={springs.ui}>
            <div className="rounded-[18px] bg-card p-4">
              <JuryStatus sub={sub} />
            </div>
            <p className="t-footnote text-label-2 mt-3 px-1">
              {sub.appeal?.status === "done" ? "The jury’s score is now your official score for today." : "You can close this. We’ll let you know the moment the jury is back."}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </Sheet>
  );
}

/* ───────── Share ───────── */

const STORY_SCALE = 0.46;

type ShareTarget = "share" | "messages" | "mail";
const SHARE_TARGETS: {
  id: ShareTarget;
  label: string;
  icon: ReactNode;
  bg: string;
  fg: string;
}[] = [
  {
    id: "share",
    label: "Share…",
    icon: <SShare size={28} />,
    bg: "var(--tint)",
    fg: "var(--on-tint)",
  },
  {
    id: "messages",
    label: "Messages",
    icon: <SMessage size={30} />,
    bg: "#34c759",
    fg: "#fff",
  },
  {
    id: "mail",
    label: "Mail",
    icon: <SEnvelope size={28} />,
    bg: "#1a7cf5",
    fg: "#fff",
  },
];

export function ShareSheet() {
  const ui = useUI();
  const sub = useSnob((s) => s.submission);
  const name = useSnob((s) => s.name);
  const handle = useSnob((s) => s.handle);
  const cardRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  if (!sub) return null;
  const fit = sub.userFit ?? getFit(sub.fitId);
  const c = critique(fit, sub.score, sub.intensity, fit.id);
  const hot = sub.score >= 90;
  const bg = hot ? "#ff5a2c" : "#c9d8ec";
  const caption = `${sub.score}/100 on SNOB today. "${c.headline}" Everybody's a critic.`;
  const close = () => ui.close("share");

  const render = async () => {
    const { toPng } = await import("html-to-image");
    return toPng(cardRef.current!, {
      pixelRatio: 3,
      cacheBust: true,
      backgroundColor: bg,
    });
  };
  const run = async (fn: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };
  const shareImage = () =>
    run(async () => {
      try {
        const url = await render();
        const blob = await (await fetch(url)).blob();
        const file = new File([blob], `snob-${sub.score}.png`, {
          type: "image/png",
        });
        if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text: caption });
        else if (navigator.share) await navigator.share({ text: caption });
        else {
          await navigator.clipboard.writeText(caption);
          toast("Caption copied");
        }
      } catch {
        /* dismissed */
      }
    });
  const saveImage = () =>
    run(async () => {
      try {
        const url = await render();
        const a = document.createElement("a");
        a.href = url;
        a.download = `snob-${DEMO_DATE}-${sub.score}.png`;
        a.click();
        toast("Image saved");
      } catch {
        toast("Couldn’t render the image here");
      }
    });
  const copyCaption = () => {
    void navigator.clipboard
      ?.writeText(caption)
      .then(() => toast("Caption copied"))
      .catch(() => toast(caption));
  };
  const openLink = (href: string) => {
    window.location.assign(href);
  };

  const onTarget = (id: ShareTarget) => {
    if (id === "share") void shareImage();
    else if (id === "messages") openLink(`sms:?&body=${encodeURIComponent(caption)}`);
    else openLink(`mailto:?subject=${encodeURIComponent(`${sub.score} on SNOB today`)}&body=${encodeURIComponent(caption)}`);
  };

  return (
    <Sheet open={ui.share} onClose={close} detents={["medium", "large"]} label="Share" title="Share" trailing={<CloseButton onClick={close} />}>
      <div className="pb-12">
        {/* the story card, previewed at a glance; the full-size card is what gets exported */}
        <div className="flex justify-center pt-1">
          <div
            className="relative rounded-[16px] overflow-hidden shadow-[0_10px_30px_-10px_rgb(7_12_31/0.35),0_0_0_0.5px_rgb(7_12_31/0.08)]"
            style={{ width: 270 * STORY_SCALE, height: 480 * STORY_SCALE }}
          >
            <div className="absolute left-0 top-0 origin-top-left" style={{ transform: `scale(${STORY_SCALE})` }}>
              <StoryCard cardRef={cardRef} sub={sub} headline={c.headline} tier={c.tier.name} handle={handle || name.toLowerCase()} bg={bg} hot={hot} />
            </div>
          </div>
        </div>
        <div className="t-footnote text-label-2 text-center mt-2">Story card · 1080 × 1920</div>

        <div className="mt-4 px-4 flex gap-3 overflow-x-auto no-scrollbar" role="group" aria-label="Share to">
          {SHARE_TARGETS.map((t) => (
            <button
              key={t.label}
              disabled={busy}
              onClick={() => {
                tap();
                onTarget(t.id);
              }}
              className="press w-[72px] shrink-0 flex flex-col items-center gap-1.5 disabled:opacity-50"
            >
              <span className="w-[60px] h-[60px] rounded-[16px] grid place-items-center" style={{ background: t.bg, color: t.fg }}>
                {t.icon}
              </span>
              <span className="t-caption-1 text-label">{t.label}</span>
            </button>
          ))}
        </div>

        <Group className="mt-6">
          <Row title="Save image" onPress={saveImage} trailing={<IDownload size={22} className="text-label" />} />
          <Row title="Copy caption" onPress={copyCaption} trailing={<SCopy size={22} className="text-label" />} last />
        </Group>
      </div>
    </Sheet>
  );
}

/** The exported story card. Fixed brand colours, so it looks the same wherever it's posted. */
function StoryCard({
  cardRef,
  sub,
  headline,
  tier,
  handle,
  bg,
  hot,
}: {
  cardRef: RefObject<HTMLDivElement | null>;
  sub: Submission;
  headline: string;
  tier: string;
  handle: string;
  bg: string;
  hot: boolean;
}) {
  const fit = sub.userFit ?? getFit(sub.fitId);
  return (
    <div
      ref={cardRef}
      className="relative overflow-hidden"
      style={{
        width: 270,
        height: 480,
        background: bg,
        color: "#070c1f",
        fontFamily: "var(--font-ui)",
      }}
    >
      <div className="absolute left-4 top-4 right-4 flex items-center justify-between">
        <Wordmark size={11} ring={hot ? "#070c1f" : "#ff5a2c"} />
        <span className="t-caption-2 font-semibold" style={{ color: "#070c1f", opacity: 0.7 }}>
          {dayLabel(DEMO_DATE)} · Chicago
        </span>
      </div>
      <div className="absolute inset-x-0 top-[34px] bottom-[150px]">
        {fit.cutout ? <FitImg fit={fit} cutout className="w-full h-full" eager position="50% 100%" /> : <FitImg fit={fit} className="w-full h-full" eager />}
      </div>
      <div
        className="absolute left-3.5 bottom-[116px] t-score"
        style={{
          fontSize: 96,
          lineHeight: 0.85,
          color: hot ? "#070c1f" : "#ff5a2c",
        }}
      >
        {sub.score}
      </div>
      <div className="absolute right-4 bottom-[132px]">
        <Stamp text={tier} color="#070c1f" size={0.42} rotate={-8} />
      </div>
      <div className="absolute inset-x-0 bottom-0 p-4 pt-3.5" style={{ background: "#070c1f", color: "#eef3fb", height: 112 }}>
        <div className="t-critic text-[15.5px] leading-[1.14]">“{headline}”</div>
        <div className="absolute left-4 right-4 bottom-3 flex justify-between t-caption-2 font-semibold" style={{ color: "#eef3fb", opacity: 0.6 }}>
          <span>@{handle}</span>
          <span>Everybody’s a critic</span>
        </div>
      </div>
    </div>
  );
}
