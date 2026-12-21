"use client";
/**
 * Ranks: leagues with friends, then the city, the country and the world.
 *
 * Apple rebuild: a large-title Screen with a segmented control for scope,
 * capsule chips for leagues and city views, inset grouped lists for every
 * board, and sheets (with real bars and Cancel / Create) for creating and
 * joining. Switching a league cross-fades on a spring and can be interrupted
 * at any point; rank changes glide with layout springs.
 */
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion } from "framer-motion";
import { useEffect, useMemo, useRef, useState, type ReactNode, type SVGProps } from "react";
import { useSnob } from "../store";
import { useUI } from "../ui";
import {
  AWARDS_W50,
  CHICAGO_PLAYERS_TOTAL,
  CITIES,
  CITY_CHAMPIONS,
  CITY_TODAY,
  DIVISION_LADDER,
  EMBLEMS,
  FRIENDS,
  GLOBAL_WAITLIST,
  GROUP_COLORS,
  ME_ID,
  NATIONAL_TOP,
  NEIGHBORHOODS,
  RIVALRY,
  SEED_GROUPS,
  US_PLAYERS_TOTAL,
  avatarFit,
  divisionFor,
  person,
  type Emblem,
  type Group,
} from "../data/world";
import { cityBoard, myCityRank, myRating, scoresFor, stakes, standings, type BoardRow as BoardEntry, type Row as Standing } from "../data/derive";
import { Avatar, Delta, FitImg, Swatches } from "../components/Bits";
import { DivisionGlyph, EmblemMark } from "../components/Brand";
import { PlayerCard } from "../components/PlayerCard";
import { Screen } from "../apple/Screen";
import { Sheet } from "../apple/Sheet";
import { Button, SegmentedControl, toast } from "../apple/Controls";
import { SCamera, SCheck, SChevronRight, SFlame, SPlus, SRanks, SShare, SStar, SToday } from "../apple/Symbols";
import { fade, springs } from "../apple/motion";
import { chime, tap } from "../lib/feedback";
import { DEMO_DATE, WEEK_NO } from "../lib/time";

type Scope = "groups" | "city" | "national" | "global";

const SCOPES: { id: Scope; label: string }[] = [
  { id: "groups", label: "Leagues" },
  { id: "city", label: "City" },
  { id: "national", label: "National" },
  { id: "global", label: "Global" },
];

export default function Ranks({ active }: { active: boolean }) {
  const [scope, setScope] = useState<Scope>("groups");
  // the first paint arrives with the tab, as on iOS; only a scope change fades
  const [switched, setSwitched] = useState(false);
  const reduce = useReducedMotion();
  void active;
  return (
    <Screen
      title="Ranks"
      tabId="ranks"
      accessory={
        <SegmentedControl
          ariaLabel="Leaderboard"
          options={SCOPES}
          value={scope}
          onChange={(v) => {
            setScope(v);
            setSwitched(true);
          }}
        />
      }
    >
      <motion.div
        key={scope}
        role="tabpanel"
        aria-label={SCOPES.find((s) => s.id === scope)?.label}
        initial={switched ? { opacity: 0 } : false}
        animate={{ opacity: 1 }}
        transition={reduce ? fade : springs.snappy}
      >
        {scope === "groups" && <Leagues />}
        {scope === "city" && <City />}
        {scope === "national" && <National />}
        {scope === "global" && <Global />}
      </motion.div>
    </Screen>
  );
}

/* ───────────────────────── Shared bits ───────────────────────── */

/** Hairline under a grouped row (inset: starts where the row's content starts). */
const SEP = "shadow-[inset_0_-0.5px_0_var(--separator)]";
/** Your row in any list: a low wash of Flare, opaque so avatar rings sit on the same colour. */
const YOU_BG = "bg-[color-mix(in_srgb,var(--tint)_11%,var(--card))]";
const TINTED = "bg-[color-mix(in_srgb,var(--tint)_16%,transparent)] text-tint-text";

function ordinal(n: number) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

const MIDNIGHT = "#0a1230";
/** A league colour as ink on light surfaces (midnight follows the label colour). */
const onLight = (c: string) => (c === MIDNIGHT ? "var(--label)" : c);
/** A league colour on the ink capsule: dark colours flip to powder so the mark stays visible. */
function onInk(c: string) {
  const n = parseInt(c.slice(1), 16);
  const lin = (v: number) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const L = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  return L < 0.13 ? "var(--bg)" : c;
}

const COLOR_NAMES: Record<string, string> = {
  "#ff5a2c": "Flare",
  "#0a1230": "Midnight",
  "#d9b45b": "Gold",
  "#8c1d2c": "Oxblood",
  "#5b7fbf": "Cornflower",
  "#2f6b4f": "Forest",
  "#b8835a": "Camel",
  "#7a5cc4": "Violet",
};

/* Symbols this screen needs that the shared set does not have (same drawing rules). */
type SymProps = SVGProps<SVGSVGElement> & { size?: number };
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
const SClock = ({ size, ...p }: SymProps) => (
  <svg {...sym(size)} {...p}>
    <circle cx="12" cy="12" r="8.6" />
    <path d="M12 7.4V12l3.2 2" />
  </svg>
);
const SPeople = ({ size, ...p }: SymProps) => (
  <svg {...sym(size)} {...p}>
    <circle cx="9" cy="8.5" r="3.2" />
    <path d="M3.2 19.2c.7-3.2 3-5 5.8-5s5.1 1.8 5.8 5" />
    <path d="M15.6 5.6a3 3 0 010 5.8" />
    <path d="M17.6 14.4c1.7.6 2.9 2.2 3.2 4.6" />
  </svg>
);
const SCrown = ({ size, ...p }: SymProps) => (
  <svg {...sym(size)} {...p}>
    <path d="M5.2 16.2L3.7 7.8l4.7 3.6L12 5.3l3.6 6.1 4.7-3.6-1.5 8.4z" fill="currentColor" />
    <path d="M5.6 19.4h12.8" />
  </svg>
);
const SPin = ({ size, ...p }: SymProps) => (
  <svg {...sym(size)} {...p}>
    <path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0113 0c0 5-6.5 11-6.5 11z" />
    <circle cx="12" cy="10" r="2.3" />
  </svg>
);
const SBell = ({ size, ...p }: SymProps) => (
  <svg {...sym(size)} {...p}>
    <path d="M6.5 16.5V11a5.5 5.5 0 0111 0v5.5l1.6 1.6H4.9z" />
    <path d="M10 20.6a2.1 2.1 0 004 0" />
  </svg>
);
const STicket = ({ size, ...p }: SymProps) => (
  <svg {...sym(size)} {...p}>
    <path d="M3.8 8a1.8 1.8 0 011.8-1.8h12.8A1.8 1.8 0 0120.2 8v2.2a1.9 1.9 0 000 3.6V16a1.8 1.8 0 01-1.8 1.8H5.6A1.8 1.8 0 013.8 16v-2.2a1.9 1.9 0 000-3.6z" />
    <path d="M14.5 7v10" strokeDasharray="1.6 2.4" />
  </svg>
);

function SectionHeader({ title, eyebrow, trailing, className = "" }: { title: string; eyebrow?: ReactNode; trailing?: ReactNode; className?: string }) {
  return (
    <div className={`flex items-end justify-between gap-3 px-5 pb-2.5 ${className}`}>
      <div className="min-w-0">
        {eyebrow && <div className="t-footnote font-semibold text-label-2">{eyebrow}</div>}
        <h3 className="t-title-3 text-label">{title}</h3>
      </div>
      {trailing}
    </div>
  );
}

/** Capsule chip: filled ink when selected, card otherwise. Press feedback on pointer-down. */
function Chip({ on, onClick, children, className = "", ariaLabel }: { on: boolean; onClick: () => void; children: ReactNode; className?: string; ariaLabel?: string }) {
  return (
    <button
      aria-pressed={on}
      aria-label={ariaLabel}
      onClick={() => {
        if (on) return;
        tap();
        onClick();
      }}
      className={`press shrink-0 h-9 px-4 rounded-full flex items-center gap-2 t-subhead font-semibold whitespace-nowrap ${on ? "bg-label text-bg" : "bg-card text-label"} ${className}`}
    >
      {children}
    </button>
  );
}

/** Movement under a rank: Delta's arrow, or a quiet dash when nothing changed. */
function Move({ v }: { v: number }) {
  return v ? <Delta v={v} className="t-caption-2" /> : <span className="t-caption-2 text-label-3">–</span>;
}

/** Avatar with a status ring whose inner gap matches the surface it sits on. */
function RingAvatar({ fitId, size, ring, gap = "var(--card)" }: { fitId: string; size: number; ring?: string; gap?: string }) {
  return (
    <span className="block rounded-full shrink-0" style={{ boxShadow: ring ? `0 0 0 2px ${gap}, 0 0 0 3.5px ${ring}` : undefined }}>
      <Avatar fitId={fitId} size={size} />
    </span>
  );
}

function Meta({ icon: Icon, children }: { icon: (p: SymProps) => ReactNode; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <Icon size={15} className="text-label-3 shrink-0" />
      {children}
    </span>
  );
}

function EmblemTile({ emblem, color, size = 52 }: { emblem: Emblem; color: string; size?: number }) {
  return (
    <span
      className="grid place-items-center shrink-0 rounded-[14px]"
      style={{ width: size, height: size, background: `color-mix(in srgb, ${onLight(color)} 15%, var(--card))` }}
      aria-hidden
    >
      <EmblemMark emblem={emblem} color={onLight(color)} size={Math.round(size * 0.46)} />
    </span>
  );
}

/** A thin progress bar; fills on a spring the first time it appears. */
function Bar({ value, tone = "var(--label-2)", className = "" }: { value: number; tone?: string; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <div className={`h-1.5 rounded-full bg-fill overflow-hidden ${className}`}>
      <motion.div
        className="h-full rounded-full"
        style={{ background: tone }}
        initial={reduce ? false : { width: 0 }}
        animate={{ width: `${Math.max(0, Math.min(100, value * 100))}%` }}
        transition={springs.surface}
      />
    </div>
  );
}

async function shareInvite(g: Group) {
  const url = `https://snob.app/join/${g.code}`;
  try {
    if (navigator.share) await navigator.share({ title: `Join ${g.name} on SNOB`, text: `Everybody's a critic. Join ${g.name}: code ${g.code}`, url });
    else {
      await navigator.clipboard.writeText(url);
      toast(`Invite code ${g.code} copied`);
    }
  } catch (e) {
    if ((e as { name?: string })?.name === "AbortError") return; // the share sheet was dismissed
    toast(`Invite link: ${url}`);
  }
}

/* ───────────────────────── Leagues ───────────────────────── */

function useGroups() {
  const created = useSnob((s) => s.createdGroups);
  const joined = useSnob((s) => s.joinedGroupIds);
  return useMemo(() => [...SEED_GROUPS, ...created].filter((g) => joined.includes(g.id)), [created, joined]);
}

function Leagues() {
  const groups = useGroups();
  const activeId = useSnob((s) => s.activeGroupId);
  const set = useSnob((s) => s.set);
  const reduce = useReducedMotion();
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);
  const g = groups.find((x) => x.id === activeId) ?? groups[0];
  return (
    <div>
      <LeagueChips groups={groups} activeId={g?.id} onPick={(id) => set({ activeGroupId: id })} onNew={() => setCreating(true)} onJoin={() => setJoining(true)} />
      {/* Cross-fade between leagues; both layers live at once, so a second tap mid-fade just retargets */}
      <div className="relative">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div key={g?.id ?? "none"} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={reduce ? fade : springs.snappy}>
            {g ? <League g={g} /> : <NoLeagues onNew={() => setCreating(true)} onJoin={() => setJoining(true)} />}
          </motion.div>
        </AnimatePresence>
      </div>
      <CreateLeague open={creating} onClose={() => setCreating(false)} />
      <JoinLeague open={joining} onClose={() => setJoining(false)} />
    </div>
  );
}

function LeagueChips({ groups, activeId, onPick, onNew, onJoin }: { groups: Group[]; activeId?: string; onPick: (id: string) => void; onNew: () => void; onJoin: () => void }) {
  const row = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  // keep the selected league in view (e.g. one you just created lands at the end)
  useEffect(() => {
    const el = row.current;
    const chip = el?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!el || !chip) return;
    const l = chip.offsetLeft - 16;
    const r = chip.offsetLeft + chip.offsetWidth + 16;
    const behavior = reduce ? "auto" : "smooth";
    if (l < el.scrollLeft) el.scrollTo({ left: l, behavior });
    else if (r > el.scrollLeft + el.clientWidth) el.scrollTo({ left: r - el.clientWidth, behavior });
  }, [activeId, groups.length, reduce]);

  return (
    <div ref={row} role="group" aria-label="Your leagues" className="relative flex gap-2 overflow-x-auto no-scrollbar px-4 pb-6">
      {groups.map((x) => {
        const on = x.id === activeId;
        return (
          <Chip key={x.id} on={on} onClick={() => onPick(x.id)} className="pl-3">
            <EmblemMark emblem={x.emblem} color={on ? onInk(x.color) : onLight(x.color)} size={14} />
            {x.name}
          </Chip>
        );
      })}
      <button
        onClick={() => {
          tap();
          onNew();
        }}
        className={`press shrink-0 h-9 pl-3 pr-4 rounded-full flex items-center gap-1.5 t-subhead font-semibold ${TINTED}`}
        aria-label="New league"
      >
        <SPlus size={16} /> New
      </button>
      <button
        onClick={() => {
          tap();
          onJoin();
        }}
        className="press shrink-0 h-9 pl-3 pr-4 rounded-full flex items-center gap-1.5 t-subhead font-semibold bg-fill text-label"
        aria-label="Join a league with a code"
      >
        <STicket size={16} /> Join
      </button>
    </div>
  );
}

function NoLeagues({ onNew, onJoin }: { onNew: () => void; onJoin: () => void }) {
  return (
    <div className="mx-4 rounded-[18px] bg-card px-5 py-7 text-center">
      <SRanks size={34} className="mx-auto text-label-3" />
      <div className="t-headline text-label mt-3">No leagues yet</div>
      <p className="t-subhead text-label-2 mt-1">Start one with friends, or join one with a code.</p>
      <div className="flex justify-center gap-2 mt-5">
        <Button size="md" icon={SPlus} onClick={onNew}>
          New league
        </Button>
        <Button size="md" variant="gray" onClick={onJoin}>
          Join
        </Button>
      </div>
    </div>
  );
}

function League({ g }: { g: Group }) {
  const sub = useSnob((s) => s.submission);
  const leave = useSnob((s) => s.leaveGroup);
  const rows = useMemo(() => standings(g, sub), [g, sub]);
  const live = g.members.length >= 3;
  return (
    <div>
      <LeagueHeader g={g} />
      {!live ? (
        <PendingLeague g={g} />
      ) : (
        <>
          <Stakes g={g} rows={rows} />
          <Standings g={g} rows={rows} />
          <Rivalry g={g} />
          <Champions g={g} />
          <Records g={g} />
          <WeekFits g={g} />
          {g.id === "g-chat" && <Superlatives />}
        </>
      )}
      {g.created && (
        <div className="px-4 mt-9">
          <button
            onClick={() => {
              tap();
              leave(g.id);
              toast(`Left ${g.name}. Code ${g.code} gets you back in.`);
            }}
            className="press-row w-full h-12 px-4 rounded-[18px] bg-card text-left t-body text-tint-text"
          >
            Leave league
          </button>
        </div>
      )}
    </div>
  );
}

function LeagueHeader({ g }: { g: Group }) {
  return (
    <header className="px-5">
      <div className="flex items-center gap-3.5">
        <EmblemTile emblem={g.emblem} color={g.color} size={52} />
        <h2 className="t-title-1 text-label min-w-0 break-words">{g.name}</h2>
      </div>
      {/* the league's own motto gets quoted in the critic's voice; otherwise plain text */}
      {g.tagline ? (
        <p className="t-critic text-[1.125rem] leading-snug text-label-2 mt-2.5">{g.tagline}</p>
      ) : (
        <p className="t-subhead text-label-2 mt-2.5">Best three fits of the week count.</p>
      )}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-3 t-footnote text-label-2">
        <Meta icon={SToday}>Week {WEEK_NO}</Meta>
        <Meta icon={SClock}>Closes Sun 11:59 PM</Meta>
        <Meta icon={SPeople}>{g.members.length} members</Meta>
      </div>
      <div className="mt-4">
        <Button variant="tinted" size="sm" icon={SShare} onClick={() => void shareInvite(g)} ariaLabel={`Share invite code ${g.code}`}>
          Invite <span className="t-num tracking-[0.06em] opacity-80">{g.code}</span>
        </Button>
      </div>
    </header>
  );
}

/** Today's stakes in this league: the exact score that moves you, or where today's fit left you. */
function Stakes({ g, rows }: { g: Group; rows: Standing[] }) {
  const sub = useSnob((s) => s.submission);
  const name = useSnob((s) => s.name);
  const ui = useUI();
  const ladder = useMemo(() => stakes(g, sub), [g, sub]);
  const me = rows.find((r) => r.pid === ME_ID);
  if (!me) return null;
  const leader = rows[0];
  const first = (pid: string) => (pid === ME_ID ? name : person(pid).name.split(" ")[0]);

  if (sub) {
    const lead = me.rank === 1;
    const next = lead ? rows[1] : leader;
    const gap = next ? Math.abs(me.avg - next.avg) : 0;
    const line = lead
      ? gap >= 0.05
        ? `You lead by ${gap.toFixed(1)}`
        : "You lead on the tiebreak"
      : gap >= 0.05
        ? `${ordinal(me.rank)}, ${gap.toFixed(1)} behind ${first(leader.pid)}`
        : `${ordinal(me.rank)}, level with ${first(leader.pid)}`;
    return (
      <div className="mx-4 mt-7 rounded-[18px] bg-card p-4">
        <div className="flex items-center gap-1.5 t-footnote font-semibold text-positive">
          <SCheck size={14} /> Today&apos;s fit is in
        </div>
        <div className="t-title-3 text-label mt-1">{line}</div>
        <p className="t-subhead text-label-2 mt-1">Your {sub.score} counts if it makes your best three. The week closes Sunday at 11:59 PM.</p>
      </div>
    );
  }

  const need = ladder[0];
  const others = rows.filter((x) => x.pid !== ME_ID);
  return (
    <div className="mx-4 mt-7 rounded-[18px] bg-card p-4">
      <div className="flex items-center gap-1.5 t-footnote font-semibold text-tint-text">
        <SFlame size={15} filled /> Today&apos;s stakes
      </div>
      {need ? (
        <p className="t-title-3 text-label mt-1.5">
          A <span className="t-score text-[2.125rem] text-tint-text align-[-0.1em]">{need.score}</span> today takes {ordinal(need.rank)}
          {need.tieWith ? " on the tiebreak" : need.rank === 1 ? " outright" : ""}.
        </p>
      ) : (
        <p className="t-title-3 text-label mt-1.5">{me.rank === 1 ? "You lead. Post to defend it." : "Post anything and you stay in it."}</p>
      )}
      {ladder.length > 1 && (
        <ul className="mt-3">
          {ladder.slice(1, 4).map((r) => {
            const rival = others[r.rank - 1];
            return (
              <li key={r.score} className="flex items-center gap-3 py-2 shadow-[inset_0_0.5px_0_var(--separator)]">
                <span className="t-score text-[1rem] text-label min-w-[2.25rem] h-7 px-2 rounded-full bg-fill grid place-items-center shrink-0">{r.score}</span>
                <span className="t-footnote text-label-2">
                  {r.tieWith ? (
                    <>
                      Ties {r.tieWith} on {r.avg.toFixed(1)}. You&apos;d take {ordinal(r.rank)} on the tiebreak.
                    </>
                  ) : (
                    <>
                      Passes {rival ? first(rival.pid) : "the field"} for {ordinal(r.rank)}
                      {r.rank === 1 ? " outright" : ""}.
                    </>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      <p className="t-footnote text-label-2 mt-2">
        {me.rank === 1 ? `You lead on ${me.avg.toFixed(1)}.` : `You're ${ordinal(me.rank)} on ${me.avg.toFixed(1)}. ${first(leader.pid)} leads on ${leader.avg.toFixed(1)}.`}
      </p>
      <Button size="md" icon={SCamera} className="w-full mt-4" onClick={() => ui.open("capture")}>
        Shoot today&apos;s fit
      </Button>
    </div>
  );
}

/** Columns shared by the standings header and its rows, so they line up. */
const STANDINGS_GRID = "grid grid-cols-[1.75rem_2.25rem_minmax(0,1fr)_auto] items-center gap-x-3";

function Standings({ g, rows }: { g: Group; rows: Standing[] }) {
  const showRows = rows.slice(0, g.members.length > 10 ? 10 : rows.length);
  const meRow = rows.find((r) => r.pid === ME_ID);
  const extra = meRow && meRow.rank > 10 ? meRow : null;
  return (
    <section className="mt-9">
      <SectionHeader title="Standings" trailing={<span className="t-footnote text-label-2 pb-0.5">Average of best three</span>} />
      <div className="mx-4 rounded-[18px] bg-card overflow-hidden">
        {showRows.map((r, i) => (
          <StandingRow key={r.pid} r={r} last={!extra && i === showRows.length - 1} />
        ))}
        {extra && (
          <>
            <div className="h-6 grid place-items-center t-caption-1 text-label-3 bg-fill" aria-hidden>
              •••
            </div>
            <StandingRow r={extra} last />
          </>
        )}
      </div>
      <p className="t-footnote text-label-2 px-8 pt-2">
        Your best three official fits of the week count. Ties go to the best single fit. Provisional until Sunday. Tap anyone for head-to-head.
      </p>
    </section>
  );
}

function StandingRow({ r, last }: { r: Standing; last: boolean }) {
  const sub = useSnob((s) => s.submission);
  const name = useSnob((s) => s.name);
  const ui = useUI();
  const me = r.pid === ME_ID;
  const who = me ? name : person(r.pid).name;
  const streak = r.pid === "priya" ? "31-day streak" : me ? `${sub ? 12 : 11}-day streak` : r.postedToday ? "Posted today" : "No fit yet today";
  const moved = r.prevRank - r.rank;
  const ring = r.postedToday ? (r.todayScore && r.todayScore >= 90 ? "var(--tint)" : "var(--label-3)") : undefined;
  const top = [...r.top, ...Array(Math.max(0, 3 - r.top.length)).fill(null)] as (number | null)[];
  const label = `${ordinal(r.rank)}, ${me ? `${name} (you)` : who}, average ${r.avg ? r.avg.toFixed(1) : "none yet"}, best three ${r.top.join(", ") || "none"}${moved ? `, ${moved > 0 ? "up" : "down"} ${Math.abs(moved)}` : ""}`;

  const inner = (
    <div className={`${STANDINGS_GRID} pr-4 py-2.5 ${last ? "" : SEP}`}>
      <span className="flex flex-col items-center gap-0.5">
        <span className={`t-score text-[1.25rem] ${me ? "text-tint-text" : "text-label"}`}>{r.rank}</span>
        <Move v={moved} />
      </span>
      <RingAvatar fitId={me && sub ? sub.fitId : avatarFit(r.pid)} size={36} ring={ring} gap={me ? "color-mix(in srgb, var(--tint) 11%, var(--card))" : undefined} />
      <span className="min-w-0">
        <span className="flex items-center gap-1 min-w-0">
          <span className="t-callout font-semibold text-label truncate">{who}</span>
          {r.rank === 1 && <SCrown size={14} className="shrink-0 text-tint-text" />}
        </span>
        <span className="block t-footnote text-label-2 truncate">{me ? `You · ${streak}` : streak}</span>
      </span>
      {/* the average, with the three fits it is made of underneath */}
      <span className="flex flex-col items-end gap-1">
        <span className={`t-score text-[1.25rem] ${r.rank === 1 ? "text-tint-text" : "text-label"}`}>{r.avg ? r.avg.toFixed(1) : "—"}</span>
        <span className="flex gap-[3px]">
          {top.map((s, k) =>
            s == null ? (
              <span key={k} className="w-[1.375rem] h-[1.125rem] rounded-full bg-fill grid place-items-center t-caption-2 text-label-3">
                –
              </span>
            ) : (
              <span
                key={k}
                className={`min-w-[1.375rem] h-[1.125rem] px-1 rounded-full grid place-items-center t-caption-2 font-semibold t-num ${s >= 90 ? "bg-tint text-on-tint" : "bg-fill text-label-2"}`}
              >
                {s}
              </span>
            ),
          )}
        </span>
      </span>
    </div>
  );

  // your own row has nothing to open, so it doesn't pretend to be a button
  return me ? (
    <motion.div layout="position" transition={springs.ui} className={`pl-4 ${YOU_BG}`} role="group" aria-label={label}>
      {inner}
    </motion.div>
  ) : (
    <motion.button
      layout="position"
      transition={springs.ui}
      onClick={() => {
        tap();
        ui.showH2H(r.pid);
      }}
      className="press-row block w-full text-left pl-4"
      aria-label={`${label}. Open head-to-head`}
    >
      {inner}
    </motion.button>
  );
}

function Rivalry({ g }: { g: Group }) {
  const ui = useUI();
  const name = useSnob((s) => s.name);
  const sub = useSnob((s) => s.submission);
  const rival = g.rivalry;
  if (!rival) return null;
  const [a, b] = rival;
  const meIn = a === ME_ID;
  const tag = RIVALRY[b]?.tag ?? "The rivalry";
  const record = meIn ? `${RIVALRY[b].w}–${RIVALRY[b].l}` : "11–9";
  const nameA = meIn ? name : person(a).name.split(" ")[0];
  const nameB = person(b).name.split(" ")[0];
  return (
    <section className="mt-9">
      <SectionHeader title="Rivalry of the week" />
      <div className="px-4">
        <button
          onClick={() => {
            tap();
            ui.showH2H(meIn ? b : a);
          }}
          className="press w-full text-left rounded-[18px] bg-card p-4 flex items-center gap-3.5"
          aria-label={`Rivalry of the week: ${tag}, ${nameA} versus ${nameB}, ${record}. Open head-to-head`}
        >
          <span className="flex shrink-0">
            <Avatar fitId={a === ME_ID && sub ? sub.fitId : avatarFit(a)} size={44} className="ring-[2.5px] ring-card" />
            <Avatar fitId={avatarFit(b)} size={44} className="-ml-3 ring-[2.5px] ring-card" />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block t-headline text-label truncate">{tag}</span>
            <span className="block t-subhead text-label-2 truncate">
              {nameA} vs {nameB}
            </span>
          </span>
          <span className="t-score text-[1.875rem] text-label shrink-0">{record}</span>
          <SChevronRight size={15} className="text-label-3 shrink-0" />
        </button>
      </div>
    </section>
  );
}

function Champions({ g }: { g: Group }) {
  const name = useSnob((s) => s.name);
  return (
    <section className="mt-9">
      <SectionHeader title="Hall of champions" />
      {g.champions.length === 0 ? (
        <p className="t-subhead text-label-2 px-5">First champion crowned Sunday night.</p>
      ) : (
        <div className="flex gap-2.5 overflow-x-auto no-scrollbar px-4 snap-x scroll-px-4">
          {g.champions.map((c, i) => (
            <div key={c.week} className="snap-start shrink-0 w-[7.25rem] rounded-[18px] bg-card p-3.5">
              <div className="flex items-center justify-between t-caption-1 font-semibold text-label-2">
                Week {c.week}
                {i === 0 && <SCrown size={14} className="text-tint-text" />}
              </div>
              <div className="mt-3">
                <Avatar fitId={avatarFit(c.personId)} size={40} />
              </div>
              <div className="t-subhead font-semibold text-label mt-2 truncate">{c.personId === ME_ID ? name : person(c.personId).name.split(" ")[0]}</div>
              <div className="t-score text-[1.375rem] text-label mt-0.5">{c.avg.toFixed(1)}</div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function Records({ g }: { g: Group }) {
  const name = useSnob((s) => s.name);
  if (!g.records.length) return null;
  return (
    <section className="mt-9">
      <SectionHeader title="Records" />
      <div className="grid grid-cols-2 gap-2.5 px-4">
        {g.records.map((r) => (
          <div key={r.label} className="rounded-[18px] bg-card p-3.5 min-w-0">
            <div className="t-footnote text-label-2">{r.label}</div>
            <div className="t-score text-[2rem] text-label mt-1.5">{r.value}</div>
            <div className="t-subhead font-semibold text-label mt-1.5 truncate">{r.personId === ME_ID ? name : person(r.personId).name}</div>
            <div className="t-footnote text-label-2">{r.note}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

function WeekFits({ g }: { g: Group }) {
  const sub = useSnob((s) => s.submission);
  const ui = useUI();
  const fits = g.members
    .slice(0, 9)
    .map((pid) => {
      const s = scoresFor(pid, sub);
      const last = s[s.length - 1];
      return last ? { pid, ...last } : null;
    })
    .filter(Boolean) as { pid: string; date: string; score: number; fitId: string }[];
  if (!fits.length) return null;
  return (
    <section className="mt-9">
      <SectionHeader title="Latest fits" trailing={<span className="t-footnote text-label-2 pb-0.5">Tap to review</span>} />
      <div className="grid grid-cols-3 gap-1.5 px-4">
        {fits.map((f) => {
          const who = f.pid === ME_ID ? "You" : person(f.pid).name.split(" ")[0];
          return (
            <button
              key={f.pid}
              onClick={() => {
                tap();
                ui.showFit({ fitId: f.fitId, score: f.score, personId: f.pid, date: f.date });
              }}
              className="press relative aspect-[3/4] rounded-[14px] overflow-hidden bg-fill"
              aria-label={`${who}, ${f.score}. Open review`}
            >
              <FitImg fit={f.fitId} thumb className="absolute inset-0 w-full h-full" />
              <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[rgb(7_12_31/0.72)] to-transparent" />
              <span className="absolute left-2 bottom-2 t-caption-1 font-semibold text-white">{who}</span>
              <span className="absolute right-2 bottom-1.5 t-score text-[1.25rem]" style={{ color: f.score >= 90 ? "var(--tint)" : "#fff" }}>
                {f.score}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function Superlatives() {
  const ui = useUI();
  const name = useSnob((s) => s.name);
  const tones = ["bg-label text-bg", "bg-tint text-on-tint", "bg-card text-label"];
  return (
    <section className="mt-9">
      <SectionHeader
        title="Superlatives"
        eyebrow={`Week ${WEEK_NO - 1} · awarded Sunday`}
        trailing={
          <button
            onClick={() => {
              tap();
              ui.open("recap");
            }}
            className="press t-subhead font-semibold text-tint-text inline-flex items-center gap-0.5 pb-0.5"
          >
            Recap <SChevronRight size={14} />
          </button>
        }
      />
      <div className="flex gap-2.5 overflow-x-auto no-scrollbar px-4 snap-x scroll-px-4">
        {AWARDS_W50.map((a, i) => (
          <div key={a.award} className={`snap-start shrink-0 w-[13.5rem] min-h-[11.5rem] rounded-[20px] p-4 flex flex-col justify-between ${tones[i % 3]}`}>
            <div className="t-caption-1 font-semibold opacity-60 t-num">
              {i + 1} of {AWARDS_W50.length}
            </div>
            <div>
              <div className="t-title-3">{a.award}</div>
              <div className="t-subhead font-semibold mt-1">{a.personId === ME_ID ? `${name} (you)` : person(a.personId).name}</div>
              {/* the critic wrote these */}
              <div className="t-critic text-[0.9375rem] leading-snug mt-1.5 opacity-80">{a.line}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ── Leagues that are not live yet, and inviting ── */

function MemberMeter({ n }: { n: number }) {
  return (
    <div className="flex gap-1.5 mt-4" aria-hidden>
      {[0, 1, 2].map((i) => (
        <span key={i} className={`flex-1 h-1.5 rounded-full transition-colors duration-300 ${i < n ? "bg-tint" : "bg-fill-2"}`} />
      ))}
    </div>
  );
}

function PendingLeague({ g }: { g: Group }) {
  const setMembers = useSnob((s) => s.setMembers);
  const toggle = (pid: string) => {
    const next = g.members.includes(pid) ? g.members.filter((m) => m !== pid) : [...g.members, pid];
    setMembers(g.id, next);
    if (next.length === 3 && g.members.length === 2) chime();
    else tap();
  };
  return (
    <div className="mt-7">
      <div className="mx-4 rounded-[18px] bg-card p-4">
        <div className="flex items-baseline justify-between">
          <span className="t-headline text-label">Not live yet</span>
          <span className="t-score text-[1.75rem] text-label">
            {g.members.length}
            <span className="text-label-3">/3</span>
          </span>
        </div>
        <p className="t-subhead text-label-2 mt-1">A league needs three real members before it starts keeping score. Send the code, or add friends below (in this demo they accept instantly).</p>
        <MemberMeter n={g.members.length} />
      </div>
      <InviteBlock g={g} className="mx-4 mt-3" />
      <FriendPicker g={g} onToggle={toggle} limit={8} verb="Add" className="mt-8" />
    </div>
  );
}

function InviteBlock({ g, className = "" }: { g: Group; className?: string }) {
  return (
    <div className={`rounded-[18px] bg-card p-4 flex items-center gap-3 ${className}`}>
      <div className="flex-1 min-w-0">
        <div className="t-footnote text-label-2">Invite code</div>
        <div className="t-score text-[1.75rem] text-label tracking-[0.08em] mt-1 select-all">{g.code}</div>
      </div>
      <Button size="md" icon={SShare} onClick={() => void shareInvite(g)} ariaLabel="Share invite link">
        Share
      </Button>
    </div>
  );
}

function FriendPicker({ g, onToggle, limit, verb, className = "" }: { g: Group; onToggle: (pid: string) => void; limit: number; verb: string; className?: string }) {
  const list = FRIENDS.slice(0, limit);
  return (
    <section className={className}>
      <SectionHeader title="Friends" />
      <div className="mx-4 rounded-[18px] bg-card overflow-hidden">
        {list.map((f, i) => {
          const on = g.members.includes(f.id);
          return (
            <button key={f.id} onClick={() => onToggle(f.id)} aria-pressed={on} aria-label={`${f.name}, ${on ? "added" : verb.toLowerCase()}`} className="press-row w-full flex items-center gap-3 pl-4 text-left">
              <Avatar fitId={avatarFit(f.id)} size={36} />
              <span className={`flex-1 min-w-0 flex items-center gap-3 pr-4 py-2.5 ${i === list.length - 1 ? "" : SEP}`}>
                <span className="flex-1 min-w-0">
                  <span className="block t-body text-label truncate">{f.name}</span>
                  <span className="block t-footnote text-label-2 truncate">@{f.handle}</span>
                </span>
                <span className={`h-8 min-w-[4.75rem] px-3 rounded-full inline-flex items-center justify-center gap-1 t-subhead font-semibold ${on ? "bg-label text-bg" : TINTED}`}>
                  {on ? (
                    <>
                      <SCheck size={14} /> Added
                    </>
                  ) : (
                    verb
                  )}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

/* ── Create a league (sheet) ── */

function CreateLeague({ open, onClose }: { open: boolean; onClose: () => void }) {
  const create = useSnob((s) => s.createGroup);
  const groups = useSnob((s) => s.createdGroups);
  const [name, setName] = useState("");
  const [color, setColor] = useState(GROUP_COLORS[0]);
  const [emblem, setEmblem] = useState<Emblem>("ring");
  const [tagline, setTagline] = useState("");
  const [createdId, setCreatedId] = useState<string | null>(null);
  const g = groups.find((x) => x.id === createdId);
  const valid = name.trim().length >= 2;
  const close = () => {
    onClose();
    // reset once the sheet has gone
    setTimeout(() => {
      setCreatedId(null);
      setName("");
      setTagline("");
    }, 350);
  };
  const submit = () => {
    if (!valid) return;
    const id = create({ name: name.trim(), color, emblem, tagline: tagline.trim() || undefined });
    setCreatedId(id);
    chime();
  };
  return (
    <Sheet
      open={open}
      onClose={close}
      label={g ? "Invite friends to your league" : "Create a league"}
      title={g ? "Invite friends" : "New league"}
      leading={
        g ? undefined : (
          <Button variant="plain" size="sm" onClick={close} className="-ml-2">
            Cancel
          </Button>
        )
      }
      trailing={
        g ? (
          <Button variant="plain" size="sm" onClick={close} className="-mr-2">
            Done
          </Button>
        ) : (
          <Button variant="plain" size="sm" onClick={submit} disabled={!valid} className="-mr-2">
            Create
          </Button>
        )
      }
    >
      {!g ? (
        <form
          className="px-4 pt-2 pb-12"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          {/* live preview */}
          <div className="rounded-[22px] bg-card p-5 flex items-center gap-4">
            <EmblemTile emblem={emblem} color={color} size={56} />
            <div className="min-w-0">
              <div className={`t-title-2 break-words ${name ? "text-label" : "text-label-3"}`}>{name || "Your league"}</div>
              <div className={`t-critic text-[1rem] leading-snug mt-0.5 ${tagline ? "text-label-2" : "text-label-3"}`}>{tagline || "A tagline, if you must."}</div>
            </div>
          </div>

          <Field label="Name" hint={`${name.length}/28`}>
            <input value={name} onChange={(e) => setName(e.target.value.slice(0, 28))} placeholder="The Group Chat" className={INPUT} autoFocus enterKeyHint="next" />
          </Field>
          <Field label="Tagline" hint="Optional">
            <input value={tagline} onChange={(e) => setTagline(e.target.value.slice(0, 48))} placeholder="Founded in a group chat." className={INPUT} enterKeyHint="done" />
          </Field>

          <div className="mt-6">
            <div className="t-footnote text-label-2 px-4 pb-2" id="ranks-color-label">
              Color
            </div>
            <div role="radiogroup" aria-labelledby="ranks-color-label" className="rounded-[18px] bg-card px-3 py-3.5 grid grid-cols-8 justify-items-center">
              {GROUP_COLORS.map((c) => {
                const on = c === color;
                return (
                  <button
                    key={c}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    aria-label={COLOR_NAMES[c] ?? c}
                    onClick={() => {
                      if (on) return;
                      tap();
                      setColor(c);
                    }}
                    className="press relative w-8 h-8 rounded-full"
                    style={{ background: c, boxShadow: "inset 0 0 0 0.5px rgb(7 12 31 / 0.2)" }}
                  >
                    {on && <motion.span layoutId="ranks-color-ring" transition={springs.snappy} className="absolute -inset-[5px] rounded-full border-[2.5px] border-label" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6">
            <div className="t-footnote text-label-2 px-4 pb-2" id="ranks-emblem-label">
              Emblem
            </div>
            <div role="radiogroup" aria-labelledby="ranks-emblem-label" className="rounded-[18px] bg-card p-2.5 grid grid-cols-8 gap-1">
              {EMBLEMS.map((e) => {
                const on = e === emblem;
                return (
                  <button
                    key={e}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    aria-label={`Emblem: ${e}`}
                    onClick={() => {
                      if (on) return;
                      tap();
                      setEmblem(e);
                    }}
                    className="press relative aspect-square rounded-[10px] grid place-items-center"
                  >
                    {on && <motion.span layoutId="ranks-emblem-ring" transition={springs.snappy} className="absolute inset-0 rounded-[10px] bg-fill shadow-[inset_0_0_0_2px_var(--label)]" />}
                    <span className="relative">
                      <EmblemMark emblem={e} color={on ? onLight(color) : "var(--label-2)"} size={18} />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <Button type="submit" size="lg" className="w-full mt-8" disabled={!valid}>
            Create league
          </Button>
        </form>
      ) : (
        <div className="pt-2 pb-12">
          <div className="px-5 flex items-center gap-3.5">
            <EmblemTile emblem={g.emblem} color={g.color} size={48} />
            <div className="min-w-0">
              <div className="t-title-2 text-label break-words">{g.name}</div>
              <div className="t-footnote text-label-2">Step 2 of 2 · Bring three</div>
            </div>
          </div>
          <p className="t-subhead text-label-2 px-5 mt-3">Leagues go live at three members. Until then, nobody&apos;s keeping score, which is the worst possible outcome.</p>
          <CreatedInvite id={g.id} />
        </div>
      )}
    </Sheet>
  );
}

const INPUT = "block w-full h-11 px-4 rounded-[12px] bg-card t-body text-label placeholder:text-label-3 outline-none";

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block mt-6">
      <span className="flex justify-between t-footnote text-label-2 px-4 pb-2">
        <span>{label}</span>
        {hint && <span className="text-label-3 t-num">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

function CreatedInvite({ id }: { id: string }) {
  const g = useSnob((s) => s.createdGroups.find((x) => x.id === id));
  const setMembers = useSnob((s) => s.setMembers);
  const reduce = useReducedMotion();
  if (!g) return null;
  const live = g.members.length >= 3;
  const toggle = (pid: string) => {
    const on = g.members.includes(pid);
    const next = on ? g.members.filter((m) => m !== pid) : [...g.members, pid];
    setMembers(g.id, next);
    if (next.length === 3 && !on) chime();
    else tap();
  };
  return (
    <div>
      <InviteBlock g={g} className="mx-4 mt-5" />
      <div className="mx-4 mt-3 rounded-[18px] bg-card p-4">
        <div className="flex items-center justify-between h-7">
          <span className="t-subhead text-label">
            <span className="t-num font-semibold">{g.members.length}</span> of 3 members
          </span>
          <AnimatePresence>
            {live && (
              <motion.span
                initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={reduce ? fade : springs.ui}
                className="h-7 pl-2 pr-3 rounded-full bg-tint text-on-tint inline-flex items-center gap-1 t-subhead font-semibold"
              >
                <SCheck size={14} /> Live
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        <MemberMeter n={g.members.length} />
      </div>
      <FriendPicker g={g} onToggle={toggle} limit={6} verb="Invite" className="mt-8" />
    </div>
  );
}

/* ── Join with a code (sheet) ── */

function JoinLeague({ open, onClose }: { open: boolean; onClose: () => void }) {
  const join = useSnob((s) => s.joinWithCode);
  const reduce = useReducedMotion();
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const x = useMotionValue(0);
  const close = () => {
    setErr("");
    onClose();
  };
  const submit = () => {
    if (code.length < 4) return;
    const g = join(code);
    if (g) {
      chime();
      toast(`Joined ${g.name}`, "flare");
      setCode("");
      close();
    } else {
      setErr("No league with that code. Suspicious.");
      // the passcode shake: a spring kicked sideways that settles back home
      if (!reduce) animate(x, 0, { type: "spring", stiffness: 1100, damping: 16, velocity: -900 });
    }
  };
  return (
    <Sheet
      open={open}
      onClose={close}
      label="Join a league"
      detents={["medium", "large"]}
      title="Join a league"
      leading={
        <Button variant="plain" size="sm" onClick={close} className="-ml-2">
          Cancel
        </Button>
      }
      trailing={
        <Button variant="plain" size="sm" onClick={submit} disabled={code.length < 4} className="-mr-2">
          Join
        </Button>
      }
    >
      <form
        className="px-4 pt-3 pb-10"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <h3 className="t-title-2 text-label px-1">Got a code?</h3>
        <p className="t-subhead text-label-2 px-1 mt-1">Six letters, from whoever invited you.</p>
        <motion.input
          style={{ x }}
          value={code}
          onChange={(e) => {
            setCode(e.target.value.replace(/[^a-z0-9]/gi, "").toUpperCase().slice(0, 6));
            setErr("");
          }}
          placeholder="HYDEPK"
          className="block mt-5 w-full h-16 rounded-[12px] bg-card t-score text-[2rem] tracking-[0.2em] text-center text-label placeholder:text-label-4 outline-none"
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="go"
          aria-label="League code"
          aria-invalid={!!err}
          aria-describedby="ranks-join-err"
        />
        <div id="ranks-join-err" role="alert" className="t-footnote font-semibold text-tint-text px-1 mt-2 min-h-[1.15rem]">
          {err}
        </div>
        <p className="t-footnote text-label-2 px-1 mt-0.5">Demo codes: HYDEPK, or any code from your leagues.</p>
      </form>
    </Sheet>
  );
}

/* ───────────────────────── City ───────────────────────── */

type CityTab = "today" | "board" | "champs" | "hoods" | "watch";
const CITY_TABS: { id: CityTab; label: string }[] = [
  { id: "today", label: "Today's best" },
  { id: "board", label: "The board" },
  { id: "champs", label: "Champions" },
  { id: "hoods", label: "Hoods" },
  { id: "watch", label: "Watchlist" },
];

function City() {
  const votes = useSnob((s) => s.votes);
  const sub = useSnob((s) => s.submission);
  const name = useSnob((s) => s.name);
  const handle = useSnob((s) => s.handle);
  const city = useSnob((s) => s.city);
  const reduce = useReducedMotion();
  const [tab, setTab] = useState<CityTab>("today");
  const [picking, setPicking] = useState(false);
  const board = useMemo(() => cityBoard(votes, sub, { name, handle }), [votes, sub, name, handle]);
  const myRank = myCityRank(board);
  const rating = myRating(sub);
  const div = divisionFor(rating);
  const pct = ((myRank / CHICAGO_PLAYERS_TOTAL) * 100).toFixed(1);
  const visitor = city !== "Chicago";
  return (
    <div>
      <header className="px-5 pt-2">
        <button
          onClick={() => {
            tap();
            setPicking(true);
          }}
          className="press inline-flex items-center gap-1.5 h-8 pl-2.5 pr-3 rounded-full bg-fill t-footnote font-semibold text-label"
        >
          <SPin size={15} />
          {visitor ? `Visiting ${city}` : "Nearest participating city"}
          <span className="text-tint-text">Change</span>
        </button>
        <h2 className="t-title-1 text-label mt-3">{visitor ? city : "Chicago"}</h2>
        <p className="t-critic text-[1.125rem] leading-snug text-label-2 mt-1">{CITIES.find((c) => c.name === city)?.thesis}</p>
      </header>

      {visitor ? (
        <div className="mx-4 mt-5 rounded-[18px] bg-card p-4 t-subhead text-label-2">You compete in Chicago. Visitor view shows the city, not your standing.</div>
      ) : (
        <>
          <div className="mx-4 mt-5 rounded-[18px] bg-card p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="t-footnote font-semibold text-label-2">You, publicly</div>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="t-score text-[2.75rem] text-label">#{myRank}</span>
                  <span className="t-subhead text-label-2">of {CHICAGO_PLAYERS_TOTAL.toLocaleString()}</span>
                </div>
              </div>
              <div className="text-right pt-0.5">
                <Delta v={31} className="t-headline" />
                <div className="t-caption-1 text-label-2 mt-0.5">this week</div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-3 t-footnote text-label-2">
              <span className="inline-flex items-center gap-1.5 font-semibold text-label">
                <DivisionGlyph div={div} size={14} />
                {div.name} {div.step}
              </span>
              <span>· {rating.toLocaleString()} rating</span>
              <span>· top {pct}%</span>
            </div>
          </div>
          <p className="t-footnote text-label-2 px-8 pt-2">Public rank moves on anonymous human votes only. Your AI scores stay separate: the critic doesn&apos;t get a vote here.</p>
        </>
      )}

      <div role="group" aria-label="City view" className="flex gap-2 overflow-x-auto no-scrollbar px-4 mt-7 pb-1">
        {CITY_TABS.map((t) => (
          <Chip key={t.id} on={tab === t.id} onClick={() => setTab(t.id)}>
            {t.label}
          </Chip>
        ))}
      </div>

      <motion.div key={tab} className="mt-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={reduce ? fade : springs.snappy}>
        {tab === "today" && <CityToday />}
        {tab === "board" && <CityBoard board={board} myRank={myRank} />}
        {tab === "champs" && <CityChampions />}
        {tab === "hoods" && <Hoods />}
        {tab === "watch" && <Watchlist board={board} />}
      </motion.div>
      <CityPicker open={picking} onClose={() => setPicking(false)} />
    </div>
  );
}

function CityToday() {
  const ui = useUI();
  return (
    <div className="grid grid-cols-2 gap-2 px-4">
      {CITY_TODAY.map((c, i) => {
        const p = person(c.ownerId);
        return (
          <button
            key={c.fitId}
            onClick={() => {
              tap();
              ui.showFit({ fitId: c.fitId, score: 0, personId: c.ownerId, date: DEMO_DATE, approval: c.approval });
            }}
            className="press relative aspect-[3/4.2] rounded-[18px] overflow-hidden bg-fill text-left"
            aria-label={`${ordinal(i + 1)}: @${p.handle}, ${c.approval}% approval. Open review`}
          >
            <FitImg fit={c.fitId} thumb className="absolute inset-0 w-full h-full" />
            <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[rgb(7_12_31/0.8)] to-transparent" />
            <span className="absolute left-2 top-2 w-7 h-7 rounded-full material-regular material-edge grid place-items-center t-score text-[0.9375rem] text-label">{i + 1}</span>
            <div className="absolute left-3 right-3 bottom-2.5 text-white">
              <div className="flex items-baseline justify-between gap-2">
                <span className="t-footnote font-semibold truncate">@{p.handle}</span>
                <span className="t-score text-[1.25rem] shrink-0">
                  {c.approval}
                  <span className="text-[0.8125rem]">%</span>
                </span>
              </div>
              <div className="t-caption-2 opacity-75 truncate">
                {p.hood} · {c.votes.toLocaleString()} votes
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}

/** Columns for the city board, shared by every row (including the pinned one). */
const BOARD_GRID = "grid grid-cols-[2.25rem_2rem_minmax(0,1fr)_auto_2.5rem] items-center gap-x-3";

function CityBoard({ board, myRank }: { board: BoardEntry[]; myRank: number }) {
  const watch = useSnob((s) => s.watch);
  const toggleWatch = useSnob((s) => s.toggleWatch);
  const top = board.slice(0, 60);
  const me = board.find((x) => x.isMe);
  return (
    <div>
      <div className="mx-4 rounded-[18px] bg-card overflow-hidden">
        {top.map((r, i) => (
          <BoardRowView key={r.id} r={r} watched={watch.includes(r.id)} onWatch={() => toggleWatch(r.id)} last={i === top.length - 1} />
        ))}
      </div>
      {/* Your position stays pinned just above the tab bar while the board scrolls. Sticky
          offsets count from the Screen's padded content edge (var(--sab) + 104px), so this
          lands 10px above the floating tab bar (max(--sab, 12px) + 66px tall). */}
      {myRank > 60 && me && (
        <div className="sticky z-10 px-4 mt-3" style={{ bottom: "calc(max(var(--sab), 12px) - var(--sab) - 28px)" }}>
          <div className="rounded-[18px] material-edge overflow-hidden bg-[color-mix(in_srgb,var(--card)_94%,transparent)] backdrop-blur-xl">
            <BoardRowView r={me} watched={false} onWatch={() => undefined} last pinned />
          </div>
        </div>
      )}
    </div>
  );
}

function BoardRowView({ r, watched, onWatch, last, pinned }: { r: BoardEntry; watched: boolean; onWatch: () => void; last: boolean; pinned?: boolean }) {
  const div = divisionFor(r.rating);
  return (
    <motion.div layout="position" transition={springs.ui} className={`pl-3 ${r.isMe && !pinned ? YOU_BG : ""}`} aria-label={pinned ? "Your position" : undefined}>
      <div className={`${BOARD_GRID} pr-1.5 py-2 min-h-[3.25rem] ${last ? "" : SEP}`}>
        <span className="flex flex-col items-center gap-0.5">
          <span className={`t-score text-[1.0625rem] ${r.isMe ? "text-tint-text" : "text-label"}`}>{r.rank}</span>
          <Move v={r.delta} />
        </span>
        <Avatar fitId={avatarFit(r.id)} size={32} />
        <span className="min-w-0">
          <span className="flex items-center gap-1.5 min-w-0">
            <span className="t-callout font-semibold text-label truncate">{r.isMe ? r.name : `@${r.handle}`}</span>
            {r.isMe && <span className="shrink-0 h-[1.125rem] px-1.5 rounded-full bg-tint text-on-tint t-caption-2 font-semibold inline-flex items-center">You</span>}
            {r.friend && <span className="shrink-0 h-[1.125rem] px-1.5 rounded-full bg-fill text-label-2 t-caption-2 font-semibold inline-flex items-center">Friend</span>}
          </span>
          <span className="flex items-center gap-1 t-footnote text-label-2 min-w-0">
            <DivisionGlyph div={div} size={11} className="shrink-0" />
            <span className="truncate">
              {div.name} {div.step} · {r.hood}
            </span>
          </span>
        </span>
        <span className="t-score text-[1.0625rem] text-label text-right">{r.rating.toLocaleString()}</span>
        {r.isMe ? (
          <span />
        ) : (
          <button
            onClick={() => {
              tap();
              onWatch();
            }}
            className={`press w-10 h-10 -my-1 grid place-items-center rounded-full ${watched ? "text-tint-text" : "text-label-3"}`}
            aria-label={watched ? `Remove @${r.handle} from watchlist` : `Add @${r.handle} to watchlist`}
            aria-pressed={watched}
          >
            <SStar size={19} filled={watched} />
          </button>
        )}
      </div>
    </motion.div>
  );
}

function CityChampions() {
  return (
    <div className="mx-4 rounded-[18px] bg-card overflow-hidden">
      {CITY_CHAMPIONS.map((c, i) => {
        const p = person(c.personId);
        return (
          <div key={c.week} className="flex items-center gap-3 pl-4">
            <span className="t-footnote font-semibold text-label-2 w-9 shrink-0 t-num">W{c.week}</span>
            <RingAvatar fitId={avatarFit(c.personId)} size={40} ring="var(--tint)" />
            <div className={`flex-1 min-w-0 flex items-center gap-3 pr-4 py-3 ml-1 ${i === CITY_CHAMPIONS.length - 1 ? "" : SEP}`}>
              <div className="flex-1 min-w-0">
                <div className="t-callout font-semibold text-label truncate">@{p.handle}</div>
                <div className="t-footnote text-label-2 truncate">{p.hood}</div>
              </div>
              <span className="t-score text-[1.25rem] text-label">{c.rating.toLocaleString()}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Hoods() {
  const max = NEIGHBORHOODS[0].rating;
  return (
    <div className="mx-4 rounded-[18px] bg-card overflow-hidden">
      {NEIGHBORHOODS.map((h, i) => {
        const mine = h.name === "Hyde Park";
        return (
          <div key={h.name} className={`pl-4 ${mine ? YOU_BG : ""}`}>
            <div className={`pr-4 py-2.5 ${i === NEIGHBORHOODS.length - 1 ? "" : SEP}`}>
              <div className="flex items-center gap-3">
                <span className={`t-score text-[1.0625rem] w-6 text-center ${mine ? "text-tint-text" : "text-label"}`}>{i + 1}</span>
                <span className={`flex-1 min-w-0 flex items-center gap-1.5 t-callout text-label ${mine ? "font-semibold" : ""}`}>
                  <span className="truncate">{h.name}</span>
                  {mine && <span className="shrink-0 h-[1.125rem] px-1.5 rounded-full bg-tint text-on-tint t-caption-2 font-semibold inline-flex items-center">Yours</span>}
                </span>
                <Move v={h.delta} />
                <span className="t-score text-[1.0625rem] text-label w-12 text-right">{h.rating}</span>
              </div>
              <Bar value={(h.rating - 1500) / (max - 1500)} tone={mine ? "var(--tint)" : "var(--label-2)"} className="ml-9 mt-2" />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Watchlist({ board }: { board: BoardEntry[] }) {
  const watch = useSnob((s) => s.watch);
  const toggleWatch = useSnob((s) => s.toggleWatch);
  const list = board.filter((r) => watch.includes(r.id));
  return (
    <div>
      <p className="t-subhead text-label-2 px-5 mb-3">People whose style you admire. Star anyone on the board.</p>
      {list.length === 0 ? (
        <div className="mx-4 rounded-[18px] bg-card px-5 py-8 text-center">
          <SStar size={28} className="mx-auto text-label-3" />
          <div className="t-headline text-label mt-2">Nobody yet</div>
          <p className="t-subhead text-label-2 mt-0.5">Tap the star on anyone in The board.</p>
        </div>
      ) : (
        <div className="mx-4 rounded-[18px] bg-card overflow-hidden">
          <AnimatePresence initial={false}>
            {list.map((r, i) => (
              <motion.div key={r.id} exit={{ opacity: 0 }} transition={fade}>
                <BoardRowView r={r} watched onWatch={() => toggleWatch(r.id)} last={i === list.length - 1} />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

function CityPicker({ open, onClose }: { open: boolean; onClose: () => void }) {
  const city = useSnob((s) => s.city);
  const set = useSnob((s) => s.set);
  const [asking, setAsking] = useState(false);
  return (
    <Sheet
      open={open}
      onClose={onClose}
      label="Choose city"
      title="Your city"
      trailing={
        <Button variant="plain" size="sm" onClick={onClose} className="-mr-2">
          Done
        </Button>
      }
    >
      <div className="pt-2 pb-12">
        <div className="px-4">
          <Button
            variant="ink"
            size="md"
            icon={SPin}
            className="w-full"
            onClick={() => {
              if (asking) return;
              setAsking(true);
              // simulated location lookup
              setTimeout(() => {
                setAsking(false);
                set({ city: "Chicago" });
                toast("Location (simulated): Chicago");
                onClose();
              }, 900);
            }}
          >
            {asking ? "Locating…" : "Use my location"}
          </Button>
          <p className="t-footnote text-label-2 px-4 pt-2">SNOB only uses your location to find your nearest participating city. Never shared, never shown.</p>
        </div>
        <div className="t-footnote text-label-2 px-8 pt-7 pb-2">Participating cities</div>
        <div className="mx-4 rounded-[18px] bg-card overflow-hidden">
          {CITIES.map((c, i) => {
            const on = city === c.name;
            return (
              <button
                key={c.name}
                onClick={() => {
                  tap();
                  set({ city: c.name });
                  onClose();
                }}
                aria-pressed={on}
                className="press-row w-full flex items-center gap-3 pl-4 text-left"
              >
                <Swatches colors={c.palette} size={9} className="rounded-[4px] overflow-hidden shrink-0" />
                <span className={`flex-1 min-w-0 flex items-center gap-3 pr-4 min-h-[3rem] ${i === CITIES.length - 1 ? "" : SEP}`}>
                  <span className="flex-1 t-body text-label truncate">{c.name}</span>
                  <span className="t-subhead text-label-2 t-num">{c.players.toLocaleString()}</span>
                  <span className="w-5 grid place-items-center text-tint-text">{on && <SCheck size={18} />}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </Sheet>
  );
}

/* ───────────────────────── National ───────────────────────── */

function National() {
  const sub = useSnob((s) => s.submission);
  const rating = myRating(sub);
  const div = divisionFor(rating);
  const share = { bronze: 38, silver: 27, gold: 18, platinum: 10.5, diamond: 6.4, elite: 0.1 } as Record<string, number>;
  const ladder = [...DIVISION_LADDER].reverse();
  return (
    <div>
      <header className="px-5 pt-2">
        <div className="t-footnote font-semibold text-label-2">Season 2 · since Sep 1</div>
        <h2 className="t-title-1 text-label">United States</h2>
      </header>

      <div className="mx-4 mt-5 rounded-[18px] bg-card p-4 flex items-end justify-between gap-3">
        <div>
          <div className="t-footnote font-semibold text-label-2">Your national rank</div>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="t-score text-[2.5rem] text-label">#4,812</span>
            <span className="t-subhead text-label-2">of {(US_PLAYERS_TOTAL / 1e6).toFixed(2)}M</span>
          </div>
        </div>
        <div className="text-right">
          <div className="t-headline text-label">Top 0.4%</div>
          <Delta v={212} className="t-footnote" />
        </div>
      </div>

      <section className="mt-9">
        <SectionHeader title="Divisions" eyebrow="Where everyone sits" />
        <div className="mx-4 rounded-[18px] bg-card overflow-hidden">
          {ladder.map((d, i) => {
            const mine = d.id === div.id;
            const w = Math.max(0.012, share[d.id] / 38);
            return (
              <div key={d.id} className={`pl-4 ${mine ? YOU_BG : ""}`}>
                <div className={`flex items-center gap-3 pr-4 py-3 ${i === ladder.length - 1 ? "" : SEP}`}>
                  <DivisionGlyph div={{ ...d, step: "" } as never} size={16} className="shrink-0" />
                  <span className={`w-[4.75rem] shrink-0 t-subhead ${mine ? "font-semibold text-label" : "text-label"}`}>{d.name}</span>
                  <div className="flex-1 min-w-0">
                    <Bar value={w} tone={mine ? "var(--tint)" : "var(--label-3)"} />
                    {mine && (
                      <div className="t-caption-1 font-semibold text-tint-text mt-1.5">
                        You · {div.name} {div.step}
                      </div>
                    )}
                  </div>
                  <span className="t-footnote text-label-2 w-11 text-right t-num">{share[d.id]}%</span>
                </div>
              </div>
            );
          })}
        </div>
        <p className="t-footnote text-label-2 px-8 pt-2">Elite is the top 500 players in the country. Rating moves on anonymous votes only.</p>
      </section>

      <section className="mt-9">
        <SectionHeader title="What each city rewards" eyebrow="Best-dressed cities" />
        <div className="mx-4 rounded-[18px] bg-card overflow-hidden">
          {CITIES.map((c, i) => (
            <div key={c.name} className={`pl-4 ${c.you ? YOU_BG : ""}`}>
              <div className={`pr-4 py-3 ${i === CITIES.length - 1 ? "" : SEP}`}>
                <div className="flex items-center gap-3">
                  <span className={`t-score text-[1.125rem] w-6 text-center ${c.you ? "text-tint-text" : "text-label"}`}>{i + 1}</span>
                  <span className="flex-1 min-w-0 flex items-center gap-1.5">
                    <span className="t-headline text-label truncate">{c.name}</span>
                    {c.you && <span className="shrink-0 h-[1.125rem] px-1.5 rounded-full bg-tint text-on-tint t-caption-2 font-semibold inline-flex items-center">You</span>}
                  </span>
                  <Move v={c.delta} />
                  <span className="t-score text-[1.125rem] text-label w-12 text-right">{c.rating}</span>
                </div>
                <div className="ml-9 mt-1.5 flex items-start gap-2.5">
                  <Swatches colors={c.palette} size={10} className="mt-[0.3rem] rounded-[4px] overflow-hidden shrink-0" />
                  <div className="min-w-0">
                    <div className="t-critic text-[1.0625rem] leading-snug text-label">{c.thesis}</div>
                    <div className="t-footnote text-label-2 mt-0.5">{c.rewards}</div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-9">
        <SectionHeader title="The Elite" eyebrow="National top 10" />
        <div className="flex gap-4 overflow-x-auto no-scrollbar px-4 pb-2 snap-x snap-mandatory scroll-px-4">
          {NATIONAL_TOP.map((p, i) => (
            <div key={p.name} className="snap-start shrink-0">
              <PlayerCard
                name={p.name}
                city={p.city}
                rating={p.rating}
                fitId={p.fitId}
                width={196}
                rank={`#${i + 1} USA`}
                stats={[
                  { k: "Titles", v: String(14 - i) },
                  { k: "Avg", v: (93.4 - i * 0.3).toFixed(1) },
                  { k: "Appr.", v: `${88 - i}%` },
                ]}
              />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

/* ───────────────────────── Global ───────────────────────── */

function Global() {
  const [notify, setNotify] = useState(false);
  return (
    <div>
      <header className="px-5 pt-2">
        <div className="t-footnote font-semibold text-label-2">Season 3 · spring 2027</div>
        <h2 className="t-title-1 text-label">The world</h2>
        <p className="t-critic text-[1.375rem] leading-tight text-label mt-3">The world isn&apos;t ready. Neither is London.</p>
        <p className="t-subhead text-label-2 mt-2">Global rankings open city by city. Each one unlocks when enough people there have been judged, and judged others.</p>
      </header>

      <section className="mt-8">
        <SectionHeader title="Opening next" />
        <div className="mx-4 rounded-[18px] bg-card overflow-hidden">
          {GLOBAL_WAITLIST.map((c, i) => (
            <div key={c.city} className="pl-4">
              <div className={`pr-4 py-3 ${i === GLOBAL_WAITLIST.length - 1 ? "" : SEP}`}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="t-callout font-semibold text-label">{c.city}</span>
                  <span className="t-footnote text-label-2 t-num">{Math.round(c.progress * 100)}% to unlock</span>
                </div>
                <Bar value={c.progress} tone="var(--label)" className="mt-2" />
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="px-4 mt-7">
        <Button
          variant={notify ? "gray" : "filled"}
          icon={notify ? SCheck : SBell}
          className="w-full"
          onClick={() => {
            setNotify(!notify);
            if (!notify) toast("We'll tell you when the world opens");
          }}
        >
          {notify ? "You'll be notified" : "Notify me"}
        </Button>
      </div>
    </div>
  );
}
