"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useMemo, useRef, useState } from "react";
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
  weekScores,
  type Emblem,
  type Group,
} from "../data/world";
import { cityBoard, myCityRank, myRating, scoresFor, standings } from "../data/derive";
import { Avatar, Button, Delta, FitImg, Frame, Label, Segmented, Sheet, Swatches, toast } from "../components/Bits";
import { DivisionGlyph, EmblemMark, Stamp } from "../components/Brand";
import { PlayerCard } from "../components/PlayerCard";
import { ICheck, IChevron, ILink, IPin, IPlus, IShare, IStar } from "../components/Icons";
import { chime, tap } from "../lib/feedback";
import { DEMO_DATE } from "../lib/time";
import { ordinal } from "./Today";

type Scope = "groups" | "city" | "national" | "global";

export default function Ranks({ active }: { active: boolean }) {
  const [scope, setScope] = useState<Scope>("groups");
  const [scrolled, setScrolled] = useState(false);
  void active;
  return (
    <div
      className="absolute inset-0 overflow-y-auto overscroll-contain no-scrollbar"
      style={{ paddingTop: "var(--sat)", paddingBottom: "calc(var(--sab) + 96px)" }}
      onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 60)}
    >
      <div className="sticky top-0 z-20 bg-bg/90 backdrop-blur-xl" style={{ boxShadow: scrolled ? "0 1px 0 var(--line)" : undefined }}>
        <div className="px-5 pt-3 overflow-hidden transition-all duration-300" style={{ height: scrolled ? 0 : 58, opacity: scrolled ? 0 : 1 }}>
          <h1 className="t-display text-[38px]">Ranks</h1>
        </div>
        <Segmented
          className="px-5 pt-2 border-b border-line"
          value={scope}
          onChange={setScope}
          options={[
            { id: "groups", label: "Leagues" },
            { id: "city", label: "City" },
            { id: "national", label: "National" },
            { id: "global", label: "Global" },
          ]}
        />
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={scope} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }}>
          {scope === "groups" && <Leagues />}
          {scope === "city" && <City />}
          {scope === "national" && <National />}
          {scope === "global" && <Global />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/* ───────────────────────── Leagues ───────────────────────── */

function useGroups() {
  const created = useSnob((s) => s.createdGroups);
  const joined = useSnob((s) => s.joinedGroupIds);
  return [...SEED_GROUPS, ...created].filter((g) => joined.includes(g.id));
}

function Leagues() {
  const groups = useGroups();
  const activeId = useSnob((s) => s.activeGroupId);
  const set = useSnob((s) => s.set);
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);
  const g = groups.find((x) => x.id === activeId) ?? groups[0];
  return (
    <div>
      <div className="flex gap-2 overflow-x-auto no-scrollbar px-5 py-4">
        {groups.map((x) => {
          const on = x.id === g?.id;
          return (
            <button
              key={x.id}
              onClick={() => {
                tap();
                set({ activeGroupId: x.id });
              }}
              className={`tap shrink-0 h-9 pl-2.5 pr-3.5 rounded-full flex items-center gap-2 text-[13px] font-semibold transition-colors ${on ? "bg-ink text-bg" : "text-ink shadow-[inset_0_0_0_1px_var(--line)]"}`}
            >
              <EmblemMark emblem={x.emblem} color={on && x.color === "#0a1230" ? "var(--bg)" : x.color} size={14} />
              {x.name}
            </button>
          );
        })}
        <button onClick={() => setCreating(true)} className="tap shrink-0 h-9 px-3.5 rounded-full flex items-center gap-1.5 text-[13px] font-semibold text-flare shadow-[inset_0_0_0_1px_var(--flare)]">
          <IPlus size={15} /> New
        </button>
        <button onClick={() => setJoining(true)} className="tap shrink-0 h-9 px-3.5 rounded-full text-[13px] font-semibold text-ink-2 shadow-[inset_0_0_0_1px_var(--line)]">
          Join
        </button>
      </div>
      {g && <League g={g} />}
      <CreateLeague open={creating} onClose={() => setCreating(false)} />
      <JoinLeague open={joining} onClose={() => setJoining(false)} />
    </div>
  );
}

function League({ g }: { g: Group }) {
  const sub = useSnob((s) => s.submission);
  const name = useSnob((s) => s.name);
  const ui = useUI();
  const leave = useSnob((s) => s.leaveGroup);
  const rows = standings(g, sub);
  const live = g.members.length >= 3;
  const meRow = rows.find((r) => r.pid === ME_ID);
  const rival = g.rivalry;
  const showRows = rows.slice(0, g.members.length > 10 ? 10 : rows.length);
  const extra = meRow && meRow.rank > 10 ? meRow : null;
  return (
    <div>
      <div className="px-5 pt-2">
        <div className="h-[5px] w-14 mb-4" style={{ background: g.color === "#0a1230" ? "var(--ink)" : g.color }} />
        <h2 className="t-display text-[40px] leading-[0.86]">{g.name}</h2>
        {g.tagline && <p className="t-critic text-[18px] text-ink-2 mt-2">{g.tagline}</p>}
        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-4 t-label text-ink-2">
          <span>Week 51</span>
          <span>Closes Sun 11:59 PM</span>
          <span>{g.members.length} members</span>
          <button
            className="tap text-ink flex items-center gap-1"
            onClick={() => {
              void navigator.clipboard?.writeText(`snob.app/join/${g.code}`).catch(() => undefined);
              toast(`Invite code ${g.code} copied`);
            }}
          >
            <ILink size={12} /> {g.code}
          </button>
        </div>
      </div>

      {!live ? (
        <PendingLeague g={g} />
      ) : (
        <>
          <div className="mt-7 px-5">
            <div className="grid grid-cols-[26px_30px_1fr_auto_52px] gap-x-2 t-label text-ink-3 pb-2 border-b border-line" style={{ fontSize: 9 }}>
              <span>#</span>
              <span />
              <span>Player</span>
              <span className="text-right">Best three</span>
              <span className="text-right">Avg</span>
            </div>
            {[...showRows, ...(extra ? [extra] : [])].map((r, i) => {
              const me = r.pid === ME_ID;
              const p = person(r.pid);
              const streak = r.pid === "priya" ? "31-day streak" : r.pid === ME_ID ? `${sub ? 12 : 11}-day streak` : r.postedToday ? "Posted today" : "No fit yet today";
              return (
                <motion.button
                  layout
                  key={r.pid}
                  onClick={() => (me ? undefined : ui.showH2H(r.pid))}
                  className={`tap relative w-full grid grid-cols-[26px_30px_1fr_auto_52px] gap-x-2 items-center py-3 border-b border-line text-left ${extra && i === showRows.length ? "mt-3 border-t" : ""}`}
                >
                  {me && <span className="absolute -left-5 top-2 bottom-2 w-[3px] bg-flare" />}
                  <span className="t-cond text-[24px]">{r.rank}</span>
                  <span>
                    <Delta v={r.prevRank - r.rank} className="text-[11px]" />
                  </span>
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Avatar fitId={me && sub ? sub.fitId : avatarFit(r.pid)} size={32} ring={r.postedToday ? (r.todayScore && r.todayScore >= 90 ? "var(--flare)" : "var(--ink-3)") : undefined} />
                    <span className="min-w-0">
                      <span className={`block text-[14.5px] truncate ${me ? "font-bold" : "font-semibold"}`}>{me ? `${name} (you)` : p.name}</span>
                      <span className="block t-label text-ink-3 truncate" style={{ fontSize: 9 }}>
                        {streak}
                      </span>
                    </span>
                  </span>
                  <span className="flex gap-1 justify-end">
                    {r.top.map((s, k) => (
                      <span key={k} className={`t-label px-1 py-[2px] ${s >= 90 ? "bg-flare text-midnight" : "text-ink-2 shadow-[inset_0_0_0_1px_var(--line)]"}`} style={{ fontSize: 10, letterSpacing: 0 }}>
                        {s}
                      </span>
                    ))}
                  </span>
                  <span className={`t-cond text-[24px] text-right ${r.rank === 1 ? "text-flare" : ""}`}>{r.avg ? r.avg.toFixed(1) : "—"}</span>
                </motion.button>
              );
            })}
            <p className="t-label text-ink-3 mt-3 leading-relaxed" style={{ fontSize: 9.5 }}>
              Your best three official fits of the week count · ties go to the best single fit · provisional until Sunday · tap anyone for head-to-head
            </p>
          </div>

          {rival && (
            <button onClick={() => ui.showH2H(rival[0] === ME_ID ? rival[1] : rival[0])} className="tap block w-[calc(100%-40px)] mx-5 mt-10 text-left bg-ink text-bg p-5 relative overflow-hidden">
              <Label className="!text-bg/60" style={{ color: "inherit", opacity: 0.6 }}>
                Rivalry of the week
              </Label>
              <div className="flex items-end justify-between mt-3">
                <div>
                  <div className="t-display text-[28px]">{RIVALRY[rival[1]]?.tag ?? "The rivalry"}</div>
                  <div className="text-[14px] mt-1 opacity-70">
                    {rival[0] === ME_ID ? name : person(rival[0]).name.split(" ")[0]} vs {person(rival[1]).name.split(" ")[0]}
                  </div>
                </div>
                <div className="t-cond text-[54px] leading-none">
                  {rival[0] === ME_ID ? `${RIVALRY[rival[1]].w}–${RIVALRY[rival[1]].l}` : "11–9"}
                </div>
              </div>
              <div className="flex items-center gap-1 t-label mt-4 opacity-70" style={{ color: "inherit" }}>
                Settle it <IChevron size={12} />
              </div>
            </button>
          )}

          <div className="mt-10 px-5">
            <Label className="mb-3">Hall of champions</Label>
            <div className="flex gap-2.5 overflow-x-auto no-scrollbar -mx-5 px-5">
              {g.champions.length === 0 && <div className="text-ink-2 text-[14px]">First champion crowned Sunday night.</div>}
              {g.champions.map((c, i) => (
                <div key={c.week} className={`shrink-0 w-[108px] p-3 ${i === 0 ? "bg-ink text-bg" : "shadow-[inset_0_0_0_1px_var(--line)]"}`}>
                  <div className="t-label" style={{ color: "inherit", opacity: 0.6 }}>
                    Week {c.week}
                  </div>
                  <div className="mt-3 w-9 h-9 rounded-full overflow-hidden">
                    <FitImg fit={avatarFit(c.personId)} thumb className="w-full h-full" position="50% 25%" alt="" />
                  </div>
                  <div className="text-[13px] font-semibold mt-2 truncate">{c.personId === ME_ID ? name : person(c.personId).name.split(" ")[0]}</div>
                  <div className="t-cond text-[24px] mt-0.5">{c.avg.toFixed(1)}</div>
                </div>
              ))}
            </div>
          </div>

          {g.records.length > 0 && (
            <div className="mt-10 px-5">
              <Label className="mb-3">Records</Label>
              <div className="grid grid-cols-2 border-t border-line">
                {g.records.map((r, i) => (
                  <div key={r.label} className={`py-4 border-b border-line ${i % 2 ? "pl-4 border-l" : "pr-4"}`}>
                    <div className="t-label text-ink-3" style={{ fontSize: 9.5 }}>
                      {r.label}
                    </div>
                    <div className="t-cond text-[34px] mt-1.5">{r.value}</div>
                    <div className="text-[12.5px] font-semibold mt-1">{r.personId === ME_ID ? name : person(r.personId).name}</div>
                    <div className="text-[12px] text-ink-3 leading-snug">{r.note}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <WeekFits g={g} />
          {g.id === "g-chat" && <Superlatives />}
          {g.created && (
            <div className="px-5 mt-10">
              <button onClick={() => leave(g.id)} className="tap t-label text-ink-3">
                Leave league
              </button>
            </div>
          )}
        </>
      )}
    </div>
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
  return (
    <div className="mt-10">
      <div className="px-5 flex items-baseline justify-between mb-3">
        <Label>Latest fits this week</Label>
        <span className="t-label text-ink-3">Tap to review</span>
      </div>
      <div className="grid grid-cols-3 gap-[2px]">
        {fits.map((f) => (
          <button key={f.pid} onClick={() => ui.showFit({ fitId: f.fitId, score: f.score, personId: f.pid, date: f.date })} className="tap relative aspect-[3/4] overflow-hidden bg-bg-2">
            <FitImg fit={f.fitId} thumb className="w-full h-full" />
            <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[rgb(7_12_31/0.7)] to-transparent" />
            <span className="absolute left-2 bottom-1.5 text-[11.5px] font-semibold text-[#eef3fb]">{f.pid === ME_ID ? "You" : person(f.pid).name.split(" ")[0]}</span>
            <span className="absolute right-2 bottom-1 t-cond text-[22px]" style={{ color: f.score >= 90 ? "var(--flare)" : "#eef3fb" }}>
              {f.score}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Superlatives() {
  const ui = useUI();
  const name = useSnob((s) => s.name);
  return (
    <div className="mt-10">
      <div className="px-5 flex items-end justify-between mb-3">
        <div>
          <Label className="mb-1.5">Week 50 · awarded Sunday</Label>
          <h3 className="t-wide text-[19px] uppercase leading-none">Superlatives</h3>
        </div>
        <button onClick={() => ui.open("recap")} className="tap t-label text-ink-2 flex items-center gap-1">
          Recap <IChevron size={12} />
        </button>
      </div>
      <div className="flex gap-2.5 overflow-x-auto no-scrollbar px-5 pb-1">
        {AWARDS_W50.map((a, i) => (
          <div key={a.award} className={`shrink-0 w-[210px] p-4 flex flex-col justify-between min-h-[190px] ${i % 3 === 0 ? "bg-ink text-bg" : i % 3 === 1 ? "bg-flare text-midnight" : "bg-paper text-midnight"}`}>
            <div className="t-label" style={{ color: "inherit", opacity: 0.6 }}>
              {String(i + 1).padStart(2, "0")} / {AWARDS_W50.length}
            </div>
            <div>
              <div className="t-display text-[23px] leading-[0.9]">{a.award}</div>
              <div className="text-[13px] font-semibold mt-2">{a.personId === ME_ID ? `${name} (you)` : person(a.personId).name}</div>
              <div className="t-critic text-[15px] leading-snug mt-1.5 opacity-80">{a.line}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function PendingLeague({ g }: { g: Group }) {
  const setMembers = useSnob((s) => s.setMembers);
  const add = (pid: string) => {
    const next = g.members.includes(pid) ? g.members.filter((m) => m !== pid) : [...g.members, pid];
    setMembers(g.id, next);
    if (next.length === 3 && g.members.length === 2) chime();
    tap();
  };
  return (
    <div className="px-5 mt-7">
      <div className="p-5 shadow-[inset_0_0_0_1.5px_var(--ink)]">
        <div className="flex items-baseline justify-between">
          <span className="t-display text-[22px]">Not live yet</span>
          <span className="t-cond text-[34px]">{g.members.length}/3</span>
        </div>
        <p className="text-[14px] text-ink-2 mt-2 leading-snug">A league needs three real members before it starts keeping score. Send the code, or add friends below (in this demo they accept instantly).</p>
        <div className="flex gap-2 mt-4">
          {[0, 1, 2].map((i) => (
            <span key={i} className={`flex-1 h-[5px] ${i < g.members.length ? "bg-flare" : "bg-ink-4"}`} />
          ))}
        </div>
      </div>
      <InviteBlock g={g} />
      <div className="mt-5">
        {FRIENDS.slice(0, 8).map((f) => {
          const on = g.members.includes(f.id);
          return (
            <button key={f.id} onClick={() => add(f.id)} className="tap w-full flex items-center gap-3 py-2.5 border-t border-line text-left">
              <Avatar fitId={avatarFit(f.id)} size={34} />
              <span className="flex-1">
                <span className="block text-[14.5px] font-semibold">{f.name}</span>
                <span className="block t-label text-ink-3" style={{ fontSize: 9 }}>
                  @{f.handle}
                </span>
              </span>
              <span className={`h-8 px-3 rounded-full grid place-items-center t-label ${on ? "bg-ink text-bg" : "shadow-[inset_0_0_0_1px_var(--ink-3)]"}`}>{on ? "Added" : "Add"}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function InviteBlock({ g }: { g: Group }) {
  const link = `https://snob.app/join/${g.code}`;
  return (
    <div className="mt-5 flex items-stretch gap-2">
      <div className="flex-1 px-4 py-3 bg-bg-2">
        <div className="t-label text-ink-3" style={{ fontSize: 9 }}>
          Invite code
        </div>
        <div className="t-cond text-[30px] tracking-[0.04em] mt-1">{g.code}</div>
      </div>
      <button
        onClick={async () => {
          try {
            if (navigator.share) await navigator.share({ title: `Join ${g.name} on SNOB`, text: `Everybody's a critic. Join ${g.name}: code ${g.code}`, url: link });
            else {
              await navigator.clipboard.writeText(link);
              toast("Invite link copied");
            }
          } catch {
            toast("Invite link: " + link);
          }
        }}
        className="tap w-[64px] bg-ink text-bg grid place-items-center"
        aria-label="Share invite link"
      >
        <IShare />
      </button>
    </div>
  );
}

function CreateLeague({ open, onClose }: { open: boolean; onClose: () => void }) {
  const create = useSnob((s) => s.createGroup);
  const groups = useSnob((s) => s.createdGroups);
  const [name, setName] = useState("");
  const [color, setColor] = useState(GROUP_COLORS[0]);
  const [emblem, setEmblem] = useState<Emblem>("ring");
  const [tagline, setTagline] = useState("");
  const [createdId, setCreatedId] = useState<string | null>(null);
  const g = groups.find((x) => x.id === createdId);
  const close = () => {
    onClose();
    setTimeout(() => {
      setCreatedId(null);
      setName("");
      setTagline("");
    }, 300);
  };
  return (
    <Sheet open={open} onClose={close} label="Create a league">
      <div className="px-5 pb-10">
        {!g ? (
          <>
            <Label>New league</Label>
            <div className="mt-5 p-5 bg-bg-2 min-h-[150px] flex flex-col justify-end">
              <div className="h-[5px] w-14 mb-3" style={{ background: color === "#0a1230" ? "var(--ink)" : color }} />
              <div className="flex items-center gap-3">
                <EmblemMark emblem={emblem} color={color === "#0a1230" ? "var(--ink)" : color} size={26} />
                <span className="t-display text-[30px] leading-[0.9] break-words">{name || "Your league"}</span>
              </div>
              <div className="t-critic text-[16px] text-ink-2 mt-2">{tagline || "A tagline, if you must."}</div>
            </div>
            <label className="block mt-6">
              <span className="t-label text-ink-2">Name</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value.slice(0, 28))}
                placeholder="The Group Chat"
                className="mt-2 w-full h-12 bg-transparent border-b-2 border-ink text-[20px] font-semibold outline-none placeholder:text-ink-4"
                autoFocus
              />
            </label>
            <label className="block mt-5">
              <span className="t-label text-ink-2">Tagline</span>
              <input value={tagline} onChange={(e) => setTagline(e.target.value.slice(0, 48))} placeholder="Optional" className="mt-2 w-full h-11 bg-transparent border-b border-line text-[16px] outline-none placeholder:text-ink-4" />
            </label>
            <div className="mt-6">
              <span className="t-label text-ink-2">Color</span>
              <div className="flex gap-2.5 mt-3">
                {GROUP_COLORS.map((c) => (
                  <button key={c} onClick={() => setColor(c)} className="tap w-9 h-9 rounded-full" style={{ background: c, boxShadow: c === color ? "0 0 0 2px var(--bg), 0 0 0 4px var(--ink)" : "inset 0 0 0 1px var(--line)" }} aria-label={`Color ${c}`} />
                ))}
              </div>
            </div>
            <div className="mt-6">
              <span className="t-label text-ink-2">Emblem</span>
              <div className="flex gap-2 mt-3">
                {EMBLEMS.map((e) => (
                  <button key={e} onClick={() => setEmblem(e)} className={`tap w-10 h-10 grid place-items-center ${e === emblem ? "bg-ink" : "shadow-[inset_0_0_0_1px_var(--line)]"}`} aria-label={`Emblem ${e}`}>
                    <EmblemMark emblem={e} color={e === emblem ? "var(--bg)" : "var(--ink)"} size={18} />
                  </button>
                ))}
              </div>
            </div>
            <Button
              className="w-full mt-8"
              disabled={name.trim().length < 2}
              onClick={() => {
                const id = create({ name: name.trim(), color, emblem, tagline: tagline.trim() || undefined });
                setCreatedId(id);
                chime();
              }}
            >
              Create league
            </Button>
          </>
        ) : (
          <>
            <Label>Step 2 · Bring three</Label>
            <h3 className="t-display text-[30px] mt-3">{g.name}</h3>
            <p className="text-ink-2 text-[14px] mt-2">Leagues go live at three members. Until then, nobody&apos;s keeping score — which is the worst possible outcome.</p>
            <CreatedInvite id={g.id} />
            <Button className="w-full mt-8" onClick={close}>
              Done
            </Button>
          </>
        )}
      </div>
    </Sheet>
  );
}

function CreatedInvite({ id }: { id: string }) {
  const g = useSnob((s) => s.createdGroups.find((x) => x.id === id))!;
  const setMembers = useSnob((s) => s.setMembers);
  const live = g.members.length >= 3;
  return (
    <div>
      <InviteBlock g={g} />
      <div className="flex items-center justify-between mt-5">
        <span className="t-label text-ink-2">{g.members.length}/3 members</span>
        <AnimatePresence>
          {live && (
            <motion.div initial={{ scale: 2, opacity: 0, rotate: -20 }} animate={{ scale: 1, opacity: 1, rotate: -8 }}>
              <Stamp text="Live" color="var(--flare)" size={0.6} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div className="mt-3">
        {FRIENDS.slice(0, 6).map((f) => {
          const on = g.members.includes(f.id);
          return (
            <button
              key={f.id}
              onClick={() => {
                const next = on ? g.members.filter((m) => m !== f.id) : [...g.members, f.id];
                setMembers(g.id, next);
                if (next.length === 3 && !on) chime();
                else tap();
              }}
              className="tap w-full flex items-center gap-3 py-2.5 border-t border-line text-left"
            >
              <Avatar fitId={avatarFit(f.id)} size={32} />
              <span className="flex-1 text-[14.5px] font-semibold">{f.name}</span>
              <span className={`h-8 px-3 rounded-full grid place-items-center t-label ${on ? "bg-ink text-bg" : "shadow-[inset_0_0_0_1px_var(--ink-3)]"}`}>{on ? <ICheck size={14} /> : "Invite"}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function JoinLeague({ open, onClose }: { open: boolean; onClose: () => void }) {
  const join = useSnob((s) => s.joinWithCode);
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  return (
    <Sheet open={open} onClose={onClose} height="62%" label="Join a league">
      <div className="px-5 pb-10">
        <Label>Join a league</Label>
        <h3 className="t-display text-[30px] mt-3">Got a code?</h3>
        <input
          value={code}
          onChange={(e) => {
            setCode(e.target.value.toUpperCase().slice(0, 6));
            setErr("");
          }}
          placeholder="HYDEPK"
          className="mt-6 w-full h-16 bg-transparent border-b-2 border-ink t-cond text-[44px] tracking-[0.12em] outline-none placeholder:text-ink-4"
          autoCapitalize="characters"
          aria-label="League code"
        />
        <div className="t-label text-flare mt-2 h-4">{err}</div>
        <p className="text-[13px] text-ink-3 mt-1">Demo codes: HYDEPK, or any code from your leagues.</p>
        <Button
          className="w-full mt-6"
          disabled={code.length < 4}
          onClick={() => {
            const g = join(code);
            if (g) {
              chime();
              toast(`Joined ${g.name}`, "flare");
              setCode("");
              onClose();
            } else setErr("No league with that code. Suspicious.");
          }}
        >
          Join
        </Button>
      </div>
    </Sheet>
  );
}

/* ───────────────────────── City ───────────────────────── */

function City() {
  const votes = useSnob((s) => s.votes);
  const sub = useSnob((s) => s.submission);
  const name = useSnob((s) => s.name);
  const handle = useSnob((s) => s.handle);
  const city = useSnob((s) => s.city);
  const watch = useSnob((s) => s.watch);
  const toggleWatch = useSnob((s) => s.toggleWatch);
  const ui = useUI();
  const [tab, setTab] = useState<"today" | "board" | "champs" | "hoods" | "watch">("today");
  const [picking, setPicking] = useState(false);
  const board = useMemo(() => cityBoard(votes, sub, { name, handle }), [votes, sub, name, handle]);
  const myRank = myCityRank(board);
  const rating = myRating(sub);
  const div = divisionFor(rating);
  const pct = ((myRank / CHICAGO_PLAYERS_TOTAL) * 100).toFixed(1);
  const visitor = city !== "Chicago";
  return (
    <div>
      <div className="px-5 pt-5">
        <button onClick={() => setPicking(true)} className="tap flex items-center gap-1.5 t-label text-ink-2">
          <IPin size={14} /> {visitor ? `Visiting ${city}` : "Nearest participating city"} · Change
        </button>
        <h2 className="t-display text-[52px] leading-[0.84] mt-3">{visitor ? city : "Chicago"}</h2>
        <p className="t-critic text-[18px] text-ink-2 mt-2">{CITIES.find((c) => c.name === city)?.thesis}</p>
      </div>
      {visitor && <div className="mx-5 mt-4 px-4 py-3 bg-bg-2 text-[13.5px]">You compete in Chicago. Visitor view shows the city, not your standing.</div>}

      {!visitor && (
        <div className="mx-5 mt-6 border-y border-line py-5 grid grid-cols-[1fr_auto] gap-4 items-end">
          <div>
            <Label className="mb-2">You, publicly</Label>
            <div className="flex items-baseline gap-3">
              <span className="t-cond text-[64px] leading-[0.8]">#{myRank}</span>
              <span className="text-[13px] text-ink-2">of {CHICAGO_PLAYERS_TOTAL.toLocaleString()}</span>
            </div>
            <div className="flex items-center gap-2 mt-3">
              <DivisionGlyph div={div} size={15} />
              <span className="t-label text-ink">
                {div.name} {div.step}
              </span>
              <span className="t-label text-ink-3">· {rating.toLocaleString()} rating · top {pct}%</span>
            </div>
          </div>
          <div className="text-right">
            <Delta v={31} className="text-[15px]" />
            <div className="t-label text-ink-3 mt-1" style={{ fontSize: 9 }}>
              this week
            </div>
          </div>
        </div>
      )}
      {!visitor && (
        <p className="px-5 mt-3 text-[12.5px] text-ink-3 leading-snug">Public rank moves on anonymous human votes only. Your AI scores stay separate — the critic doesn&apos;t get a vote here.</p>
      )}

      <div className="px-5 mt-7 overflow-x-auto no-scrollbar">
        <Segmented
          size="sm"
          value={tab}
          onChange={setTab}
          options={[
            { id: "today", label: "Today's best" },
            { id: "board", label: "The board" },
            { id: "champs", label: "Champions" },
            { id: "hoods", label: "Hoods" },
            { id: "watch", label: "Watchlist" },
          ]}
        />
      </div>
      <div className="mt-4">
        {tab === "today" && (
          <div className="grid grid-cols-2 gap-[2px]">
            {CITY_TODAY.map((c, i) => {
              const p = person(c.ownerId);
              return (
                <button key={c.fitId} onClick={() => ui.showFit({ fitId: c.fitId, score: 0, personId: c.ownerId, date: DEMO_DATE, approval: c.approval })} className="tap relative aspect-[3/4.2] overflow-hidden bg-bg-2 text-left">
                  <FitImg fit={c.fitId} thumb className="w-full h-full" />
                  <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[rgb(7_12_31/0.8)] to-transparent" />
                  <span className="absolute left-2.5 top-2 t-cond text-[30px] text-[#eef3fb]">{i + 1}</span>
                  <div className="absolute left-2.5 right-2.5 bottom-2 text-[#eef3fb]">
                    <div className="flex items-baseline justify-between">
                      <span className="text-[12.5px] font-semibold">@{p.handle}</span>
                      <span className="t-cond text-[22px]">{c.approval}%</span>
                    </div>
                    <div className="t-label opacity-70" style={{ fontSize: 8.5 }}>
                      {p.hood} · {c.votes.toLocaleString()} votes
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
        {tab === "board" && (
          <div className="px-5">
            {board.slice(0, 60).map((r) => (
              <BoardRow key={r.id} r={r} watched={watch.includes(r.id)} onWatch={() => toggleWatch(r.id)} />
            ))}
            {myRank > 60 && (
              <div className="sticky bottom-[calc(var(--sab)+70px)] mt-2 bg-bg shadow-[0_-1px_0_var(--line),0_10px_30px_-10px_rgb(7_12_31/0.3)]">
                <BoardRow r={board.find((x) => x.isMe)!} watched={false} onWatch={() => undefined} />
              </div>
            )}
          </div>
        )}
        {tab === "champs" && (
          <div className="px-5">
            {CITY_CHAMPIONS.map((c) => {
              const p = person(c.personId);
              return (
                <div key={c.week} className="flex items-center gap-4 py-3.5 border-t border-line">
                  <span className="t-label text-ink-3 w-10">W{c.week}</span>
                  <Avatar fitId={avatarFit(c.personId)} size={42} ring="var(--flare)" />
                  <div className="flex-1">
                    <div className="text-[15px] font-semibold">@{p.handle}</div>
                    <div className="t-label text-ink-3" style={{ fontSize: 9 }}>
                      {p.hood}
                    </div>
                  </div>
                  <span className="t-cond text-[24px]">{c.rating.toLocaleString()}</span>
                </div>
              );
            })}
          </div>
        )}
        {tab === "hoods" && (
          <div className="px-5">
            {NEIGHBORHOODS.map((h, i) => {
              const max = NEIGHBORHOODS[0].rating;
              const mine = h.name === "Hyde Park";
              return (
                <div key={h.name} className="py-3 border-t border-line">
                  <div className="flex items-baseline gap-3">
                    <span className="t-cond text-[20px] w-6">{i + 1}</span>
                    <span className={`flex-1 text-[14.5px] ${mine ? "font-bold" : "font-medium"}`}>
                      {h.name}
                      {mine && <span className="t-label text-flare ml-2">Yours</span>}
                    </span>
                    <Delta v={h.delta} className="text-[11px]" />
                    <span className="t-cond text-[20px] w-14 text-right">{h.rating}</span>
                  </div>
                  <div className="ml-9 mt-2 h-[4px] bg-ink-4">
                    <div className={`h-full ${mine ? "bg-flare" : "bg-ink"}`} style={{ width: `${((h.rating - 1500) / (max - 1500)) * 100}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {tab === "watch" && (
          <div className="px-5">
            <p className="text-[13.5px] text-ink-2 mb-3">People whose style you admire. Star anyone on the board.</p>
            {board.filter((r) => watch.includes(r.id)).map((r) => (
              <BoardRow key={r.id} r={r} watched onWatch={() => toggleWatch(r.id)} />
            ))}
          </div>
        )}
      </div>
      <CityPicker open={picking} onClose={() => setPicking(false)} />
    </div>
  );
}

function BoardRow({ r, watched, onWatch }: { r: ReturnType<typeof cityBoard>[number]; watched: boolean; onWatch: () => void }) {
  const div = divisionFor(r.rating);
  return (
    <motion.div layout className={`relative flex items-center gap-3 py-2.5 border-t border-line ${r.isMe ? "" : ""}`}>
      {r.isMe && <span className="absolute -left-5 top-2 bottom-2 w-[3px] bg-flare" />}
      <span className="t-cond text-[20px] w-9">{r.rank}</span>
      <span className="w-6">
        <Delta v={r.delta} className="text-[10.5px]" />
      </span>
      <Avatar fitId={avatarFit(r.id)} size={30} />
      <div className="flex-1 min-w-0">
        <div className={`text-[14px] truncate ${r.isMe ? "font-bold" : "font-semibold"}`}>
          {r.isMe ? `${r.name} (you)` : `@${r.handle}`}
          {r.friend && <span className="t-label text-ink-3 ml-1.5">Friend</span>}
        </div>
        <div className="flex items-center gap-1.5 t-label text-ink-3" style={{ fontSize: 9 }}>
          <DivisionGlyph div={div} size={10} /> {div.name} {div.step} · {r.hood}
        </div>
      </div>
      <span className="t-cond text-[20px]">{r.rating.toLocaleString()}</span>
      {!r.isMe && (
        <button onClick={onWatch} className={`tap w-8 h-8 grid place-items-center ${watched ? "text-flare" : "text-ink-4"}`} aria-label={watched ? "Remove from watchlist" : "Add to watchlist"}>
          <IStar size={16} />
        </button>
      )}
    </motion.div>
  );
}

function CityPicker({ open, onClose }: { open: boolean; onClose: () => void }) {
  const city = useSnob((s) => s.city);
  const set = useSnob((s) => s.set);
  const [asking, setAsking] = useState(false);
  return (
    <Sheet open={open} onClose={onClose} label="Choose city">
      <div className="px-5 pb-10">
        <Label>Your city</Label>
        <button
          onClick={() => {
            setAsking(true);
            setTimeout(() => {
              setAsking(false);
              set({ city: "Chicago" });
              toast("Location (simulated): Chicago");
              onClose();
            }, 900);
          }}
          className="tap w-full mt-4 h-14 flex items-center gap-3 px-4 bg-ink text-bg"
        >
          <IPin /> <span className="t-wide text-[13px] uppercase tracking-[0.05em]">{asking ? "Locating…" : "Use my location"}</span>
        </button>
        <p className="text-[12.5px] text-ink-3 mt-2">SNOB only uses your location to find your nearest participating city. Never shared, never shown.</p>
        <div className="mt-6">
          {CITIES.map((c) => (
            <button
              key={c.name}
              onClick={() => {
                set({ city: c.name });
                onClose();
              }}
              className="tap w-full flex items-center gap-3 py-3.5 border-t border-line text-left"
            >
              <Swatches colors={c.palette} size={12} />
              <span className="flex-1 text-[15px] font-semibold">{c.name}</span>
              <span className="t-label text-ink-3">{c.players.toLocaleString()}</span>
              {city === c.name && <ICheck size={18} />}
            </button>
          ))}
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
  return (
    <div>
      <div className="px-5 pt-5">
        <Label>Season 2 · since Sep 1</Label>
        <h2 className="t-display text-[46px] leading-[0.86] mt-3">
          United
          <br />
          States
        </h2>
      </div>
      <div className="mx-5 mt-6 border-y border-line py-5 flex items-end justify-between">
        <div>
          <Label className="mb-2">Your national rank</Label>
          <div className="flex items-baseline gap-3">
            <span className="t-cond text-[60px] leading-[0.8]">#4,812</span>
            <span className="text-[13px] text-ink-2">of {(US_PLAYERS_TOTAL / 1e6).toFixed(2)}M</span>
          </div>
        </div>
        <div className="text-right">
          <div className="t-cond text-[28px]">Top 0.4%</div>
          <Delta v={212} className="text-[12px]" />
        </div>
      </div>

      <div className="px-5 mt-9">
        <Label className="mb-4">Divisions · where everyone sits</Label>
        <div className="flex flex-col gap-2">
          {[...DIVISION_LADDER].reverse().map((d) => {
            const mine = d.id === div.id;
            return (
              <div key={d.id} className="flex items-center gap-3">
                <DivisionGlyph div={{ ...d, step: "" } as never} size={16} />
                <span className={`w-[78px] t-wide text-[12px] uppercase ${mine ? "" : "text-ink-2"}`}>{d.name}</span>
                <div className="flex-1 h-[18px] relative">
                  <motion.div className="absolute inset-y-0 left-0" style={{ background: mine ? "var(--flare)" : "var(--ink-4)" }} initial={{ width: 0 }} animate={{ width: `${Math.max(1.2, (share[d.id] / 38) * 100)}%` }} transition={{ duration: 0.8 }} />
                  {mine && (
                    <span className="absolute top-1/2 -translate-y-1/2 t-label text-ink" style={{ left: `calc(${(share[d.id] / 38) * 100}% + 8px)` }}>
                      You · {div.name} {div.step}
                    </span>
                  )}
                </div>
                <span className="t-label text-ink-3 w-10 text-right">{share[d.id]}%</span>
              </div>
            );
          })}
        </div>
        <p className="text-[12.5px] text-ink-3 mt-3">Elite is the top 500 players in the country. Rating moves on anonymous votes only.</p>
      </div>

      <div className="mt-10">
        <div className="px-5 mb-3">
          <Label className="mb-1.5">Best-dressed cities</Label>
          <h3 className="t-wide text-[19px] uppercase leading-none">What each city rewards</h3>
        </div>
        <div className="px-5">
          {CITIES.map((c, i) => (
            <div key={c.name} className={`relative py-4 border-t border-line ${c.you ? "" : ""}`}>
              {c.you && <span className="absolute -left-5 top-4 bottom-4 w-[3px] bg-flare" />}
              <div className="flex items-baseline gap-3">
                <span className="t-cond text-[24px] w-7">{i + 1}</span>
                <span className="flex-1 t-wide text-[16px] uppercase">{c.name}</span>
                <Delta v={c.delta} className="text-[11px]" />
                <span className="t-cond text-[22px] w-14 text-right">{c.rating}</span>
              </div>
              <div className="ml-10 mt-2 flex items-start gap-3">
                <Swatches colors={c.palette} size={14} className="mt-1 shrink-0" />
                <div>
                  <div className="t-critic text-[16.5px] leading-snug">{c.thesis}</div>
                  <div className="t-label text-ink-3 mt-1" style={{ fontSize: 9 }}>
                    {c.rewards}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-10">
        <div className="px-5 mb-4">
          <Label className="mb-1.5">National top 10</Label>
          <h3 className="t-wide text-[19px] uppercase leading-none">The Elite</h3>
        </div>
        <div className="flex gap-4 overflow-x-auto no-scrollbar px-5 pb-6 snap-x snap-mandatory">
          {NATIONAL_TOP.map((p, i) => (
            <div key={p.name} className="snap-center shrink-0">
              <PlayerCard name={p.name} city={p.city} rating={p.rating} fitId={p.fitId} width={196} rank={`#${i + 1} USA`} stats={[{ k: "Titles", v: String(14 - i) }, { k: "Avg", v: (93.4 - i * 0.3).toFixed(1) }, { k: "Appr.", v: `${88 - i}%` }]} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────── Global ───────────────────────── */

function Global() {
  const [notify, setNotify] = useState(false);
  return (
    <div className="px-5 pt-6">
      <Label>Season 3 · spring 2027</Label>
      <h2 className="t-display text-[52px] leading-[0.84] mt-3">
        The
        <br />
        world
      </h2>
      <p className="t-critic text-[24px] leading-tight mt-4">The world isn&apos;t ready. Neither is London.</p>
      <p className="text-[14px] text-ink-2 mt-3 leading-snug">Global rankings open city by city. Each one unlocks when enough people there have been judged — and judged others.</p>
      <div className="mt-8">
        {GLOBAL_WAITLIST.map((c) => (
          <div key={c.city} className="py-3.5 border-t border-line">
            <div className="flex items-baseline justify-between">
              <span className="t-wide text-[16px] uppercase">{c.city}</span>
              <span className="t-label text-ink-3">{Math.round(c.progress * 100)}% to unlock</span>
            </div>
            <div className="mt-2 h-[4px] bg-ink-4">
              <motion.div className="h-full bg-ink" initial={{ width: 0 }} animate={{ width: `${c.progress * 100}%` }} transition={{ duration: 1 }} />
            </div>
          </div>
        ))}
      </div>
      <Button
        variant={notify ? "line" : "ink"}
        className="w-full mt-8"
        onClick={() => {
          setNotify(!notify);
          if (!notify) toast("We'll tell you when the world opens");
        }}
      >
        {notify ? "You'll be notified" : "Notify me"}
      </Button>
    </div>
  );
}

void weekScores;
void ordinal;
void Frame;
void useRef;
