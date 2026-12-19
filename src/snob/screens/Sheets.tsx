"use client";
import { motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSnob } from "../store";
import { useUI } from "../ui";
import { getFit } from "../data/fits";
import { CATEGORIES, catsFor, critique, tierFor } from "../data/critic";
import { ALIGNMENT, ME_ID, RIVALRY, avatarFit, person, weekScores, bestThree, TODAY_POSTS } from "../data/world";
import { liveVerdict, myStats, myWeek } from "../data/derive";
import { hash } from "../lib/rand";
import { DEMO_DATE, fmtShort } from "../lib/time";
import { chime, tap } from "../lib/feedback";
import { Avatar, Button, FitImg, Label, Segmented, Sheet, TierTag, toast } from "../components/Bits";
import { Ring, Stamp, Wordmark } from "../components/Brand";
import { MirrorBars } from "../components/Charts";
import { IBookmark, IDownload, IGavel, IShare, ISound } from "../components/Icons";
import { BoxScore, CriticNotes, MarkedPhoto } from "./Breakdown";
import { useNow } from "./Today";

/* ───────── Any fit ───────── */

export function FitSheet() {
  const ui = useUI();
  const name = useSnob((s) => s.name);
  const saved = useSnob((s) => s.saved);
  const toggleSave = useSnob((s) => s.toggleSave);
  const f = ui.fit;
  const open = !!f;
  const fit = f ? getFit(f.fitId) : null;
  const intensity = f?.intensity ?? "honest";
  const c = fit && f && f.score ? critique(fit, f.score, intensity, f.seed ?? (f.personId === ME_ID ? fit.id : f.fitId + f.personId), f.variant ?? 0) : null;
  const who = f ? (f.personId === ME_ID ? name : person(f.personId).name) : "";
  return (
    <Sheet open={open} onClose={() => ui.showFit(null)} height="92%" label="Fit review">
      {f && fit && (
        <div className="pb-10">
          <div className="px-5 flex items-center gap-3">
            <Avatar fitId={avatarFit(f.personId)} size={36} />
            <div className="flex-1">
              <div className="text-[15px] font-semibold">{who}</div>
              <div className="t-label text-ink-3">
                {fmtShort(f.date)} · {f.personId === ME_ID ? "Hyde Park" : person(f.personId).hood}
              </div>
            </div>
            <button onClick={() => toggleSave(f.fitId)} className="tap w-10 h-10 grid place-items-center" aria-label="Save">
              <IBookmark filled={saved.includes(f.fitId)} />
            </button>
          </div>
          {c ? (
            <>
              <div className="px-5 mt-5 flex items-end gap-4">
                <span className="t-cond leading-[0.78]" style={{ fontSize: 96, color: f.score >= 90 ? "var(--flare)" : undefined }}>
                  {f.score}
                </span>
                <div className="pb-1.5">
                  <TierTag score={f.score} />
                  {f.approval != null && <div className="t-label text-ink-3 mt-2">{f.approval}% public approval</div>}
                </div>
              </div>
              <p className="px-5 t-critic text-[25px] leading-[1.1] mt-4">“{c.headline}”</p>
              <div className="px-5 mt-6">
                <MarkedPhoto fit={fit} maxHeight={480} />
              </div>
              <div className="px-5 mt-8">
                <Label className="mb-2">Box score</Label>
                <BoxScore cats={c.cats} />
              </div>
              <div className="px-5 mt-6">
                <CriticNotes c={c} intensity={intensity} fit={fit} />
              </div>
            </>
          ) : (
            <>
              <div className="px-5 mt-5">
                <div className="flex items-end gap-4">
                  <span className="t-cond text-[84px] leading-[0.8]">{f.approval}%</span>
                  <span className="t-label text-ink-3 pb-2">public approval today</span>
                </div>
                <p className="text-[13.5px] text-ink-2 mt-3">AI scores are private to each player. Public boards only ever show what strangers voted.</p>
              </div>
              <div className="px-5 mt-6">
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
  const sub = useSnob((s) => s.submission);
  const name = useSnob((s) => s.name);
  const pid = ui.h2h;
  const open = !!pid;
  const st = useMemo(() => myStats(sub), [sub]);
  if (!pid) return <Sheet open={false} onClose={() => ui.showH2H(null)}>{null}</Sheet>;
  const p = person(pid);
  const r = RIVALRY[pid] ?? { w: 5, l: 5 };
  const mine = bestThree(myWeek(sub).map((x) => x.score));
  const theirs = bestThree(weekScores(pid).map((x) => x.score));
  const theirCats = CATEGORIES.map((c, i) => {
    const base = p.skill + ((hash(pid + c.id) % 11) - 5);
    return Math.max(50, Math.min(97, Math.round(base + (i === 4 ? 2 : 0))));
  });
  const theirToday = TODAY_POSTS.find((x) => x.personId === pid);
  const last5 = [0, 1, 2, 3, 4].map((k) => (hash(pid + "w" + k) % (r.w + r.l) < r.w ? "W" : "L"));
  return (
    <Sheet open={open} onClose={() => ui.showH2H(null)} height="92%" label="Head to head">
      <div className="px-5 pb-12">
        <Label>Head to head · all-time weekly record</Label>
        <div className="flex items-center justify-between mt-5">
          <div className="flex flex-col items-center gap-2 w-[30%]">
            <Avatar fitId={sub?.fitId ?? avatarFit(ME_ID)} size={64} ring="var(--flare)" />
            <span className="t-wide text-[13px] uppercase">{name}</span>
          </div>
          <div className="text-center">
            <div className="t-cond text-[72px] leading-[0.8]">
              {r.w}
              <span className="text-ink-3">–</span>
              {r.l}
            </div>
            {r.tag && <div className="t-critic text-[17px] mt-2">{r.tag}</div>}
          </div>
          <div className="flex flex-col items-center gap-2 w-[30%]">
            <Avatar fitId={avatarFit(pid)} size={64} ring="var(--ink-3)" />
            <span className="t-wide text-[13px] uppercase truncate max-w-full">{p.name.split(" ")[0]}</span>
          </div>
        </div>
        <div className="flex justify-center gap-1.5 mt-5">
          {last5.map((x, k) => (
            <span key={k} className={`w-7 h-7 grid place-items-center t-label ${x === "W" ? "bg-ink text-bg" : "shadow-[inset_0_0_0_1px_var(--line)] text-ink-3"}`}>
              {x}
            </span>
          ))}
        </div>
        <div className="t-label text-ink-3 text-center mt-2">Last five weeks</div>

        <div className="grid grid-cols-2 border-y border-line mt-8">
          <div className="py-4 pr-4">
            <div className="t-label text-ink-3">This week · you</div>
            <div className="t-cond text-[40px] mt-1">{mine.avg.toFixed(1)}</div>
          </div>
          <div className="py-4 pl-4 border-l border-line">
            <div className="t-label text-ink-3">This week · {p.name.split(" ")[0]}</div>
            <div className="t-cond text-[40px] mt-1">{theirs.avg.toFixed(1)}</div>
          </div>
        </div>

        {sub && theirToday && (
          <div className="mt-8">
            <Label className="mb-3">Today, side by side</Label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { fitId: sub.fitId, score: sub.score, who: "You" },
                { fitId: theirToday.fitId, score: theirToday.score, who: p.name.split(" ")[0] },
              ].map((x) => (
                <div key={x.who}>
                  <div className="aspect-[3/4.3] relative overflow-hidden bg-bg-2">
                    <FitImg fit={x.fitId} thumb className="w-full h-full" />
                  </div>
                  <div className="flex justify-between items-baseline mt-2">
                    <span className="text-[13px] font-semibold">{x.who}</span>
                    <span className="t-cond text-[26px]" style={{ color: x.score >= 90 ? "var(--flare)" : undefined }}>
                      {x.score}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-8">
          <Label className="mb-4">Season categories</Label>
          <MirrorBars leftName={name} rightName={p.name.split(" ")[0]} rows={CATEGORIES.map((c, i) => ({ label: c.name, a: st.cats[i], b: theirCats[i] }))} />
        </div>

        <div className="mt-8 border-t border-line pt-5 flex items-center gap-5">
          <Ring size={74} stroke={4} value={ALIGNMENT[pid] ?? 50}>
            <span className="t-cond text-[22px]">{ALIGNMENT[pid] ?? 50}%</span>
          </Ring>
          <div>
            <div className="t-wide text-[14px] uppercase">Taste alignment</div>
            <p className="text-[13.5px] text-ink-2 mt-1 leading-snug">
              {(ALIGNMENT[pid] ?? 50) > 65 ? "You vote alike. Suspiciously alike." : (ALIGNMENT[pid] ?? 50) < 45 ? "You agree on almost nothing. This is why it's fun." : "You agree just often enough to argue about the rest."}
            </p>
          </div>
        </div>
      </div>
    </Sheet>
  );
}

/* ───────── Settings ───────── */

export function SettingsSheet() {
  const ui = useUI();
  const s = useSnob();
  return (
    <Sheet open={ui.settings} onClose={() => ui.close("settings")} label="Settings">
      <div className="px-5 pb-12">
        <h3 className="t-display text-[32px]">Settings</h3>
        <label className="block mt-7">
          <span className="t-label text-ink-2">Name</span>
          <input value={s.name} onChange={(e) => s.set({ name: e.target.value.slice(0, 14) })} className="mt-2 w-full h-12 bg-transparent border-b-2 border-ink text-[20px] font-semibold outline-none" />
        </label>
        <div className="mt-7">
          <span className="t-label text-ink-2">Appearance</span>
          <Segmented
            className="mt-3"
            value={s.theme}
            onChange={(v) => s.set({ theme: v })}
            options={[
              { id: "system", label: "System" },
              { id: "light", label: "Powder" },
              { id: "dark", label: "Midnight" },
            ]}
          />
        </div>
        <div className="mt-7">
          <span className="t-label text-ink-2">Default critic</span>
          <Segmented
            className="mt-3"
            value={s.criticDefault}
            onChange={(v) => s.set({ criticDefault: v })}
            options={[
              { id: "supportive", label: "Supportive" },
              { id: "honest", label: "Honest" },
              { id: "ruthless", label: "Ruthless" },
            ]}
          />
        </div>
        <button onClick={() => s.set({ sound: !s.sound })} className="tap mt-7 w-full flex items-center justify-between py-4 border-y border-line">
          <span className="flex items-center gap-3 text-[15px] font-semibold">
            <ISound off={!s.sound} /> Sound &amp; haptics
          </span>
          <span className={`w-12 h-7 rounded-full relative transition-colors ${s.sound ? "bg-flare" : "bg-ink-4"}`}>
            <motion.span className="absolute top-1 left-1 w-5 h-5 rounded-full bg-bg" animate={{ x: s.sound ? 20 : 0 }} transition={{ type: "spring", stiffness: 500, damping: 34 }} />
          </span>
        </button>
        <div className="mt-8 flex flex-col gap-2.5">
          <Button variant="line" onClick={() => { s.resetToday(); ui.close("settings"); toast("Today's fit cleared (demo)"); }}>
            Reset today&apos;s fit
          </Button>
          <Button variant="line" onClick={() => { s.resetBallot(); toast("Ballot reset (demo)"); }}>
            Reset today&apos;s ballot
          </Button>
          <Button variant="ghost" onClick={() => { s.resetDemo(); ui.close("settings"); }}>
            Replay onboarding &amp; reset all
          </Button>
        </div>
        <p className="t-label text-ink-3 mt-8 leading-relaxed">
          Concept prototype. All people, scores, votes and rankings are simulated. Photography: Fashionpedia dataset (Creative Commons, Unsplash and Pexels licences), cropped collar-down and background-removed.{" "}
          <a href="/credits" className="underline underline-offset-2">
            Photo credits
          </a>
        </p>
      </div>
    </Sheet>
  );
}

/* ───────── Today's full result ───────── */

export function ResultSheet() {
  const ui = useUI();
  const sub = useSnob((s) => s.submission);
  if (!sub) return null;
  const fit = sub.userFit ?? getFit(sub.fitId);
  const c = critique(fit, sub.score, sub.intensity, fit.id);
  return (
    <Sheet open={ui.result} onClose={() => ui.close("result")} height="94%" label="Today's result">
      <div className="pb-12">
        <div className="px-5 flex items-end gap-4">
          <span className="t-cond leading-[0.78]" style={{ fontSize: 108, color: sub.score >= 90 ? "var(--flare)" : undefined }}>
            {sub.score}
          </span>
          <div className="pb-2">
            <div className="t-display text-[26px]">{c.tier.name}</div>
            <div className="t-label text-ink-3 mt-1">
              {fmtShort(DEMO_DATE)} · {sub.intensity}
            </div>
          </div>
        </div>
        <p className="px-5 t-critic text-[25px] leading-[1.1] mt-4">“{c.headline}”</p>
        <AppealStatus />
        <div className="px-5 mt-6">
          <MarkedPhoto fit={fit} maxHeight={470} />
        </div>
        <div className="px-5 mt-8">
          <Label className="mb-2">Box score</Label>
          <BoxScore cats={c.cats} />
        </div>
        <div className="px-5 mt-6">
          <CriticNotes c={c} intensity={sub.intensity} fit={fit} />
        </div>
        <div className="px-5 mt-6 grid grid-cols-2 gap-2.5">
          {!sub.appeal && (
            <Button variant="line" onClick={() => ui.open("appeal")}>
              <IGavel size={17} /> Appeal
            </Button>
          )}
          <Button className={sub.appeal ? "col-span-2" : ""} onClick={() => ui.open("share")}>
            <IShare size={17} /> Share
          </Button>
        </div>
      </div>
    </Sheet>
  );
}

function AppealStatus() {
  const sub = useSnob((s) => s.submission);
  const now = useNow(500);
  if (!sub?.appeal) return null;
  const a = sub.appeal;
  const progress = Math.min(1, (now - a.startedAt) / 14000);
  const from = a.originalScore ?? sub.score;
  const up = a.humanScore > from;
  return (
    <div className="mx-5 mt-6 p-4 bg-bg-2">
      <div className="flex items-center justify-between">
        <span className="t-label">The people&apos;s court</span>
        <span className="t-label text-ink-3">{a.status === "done" ? "Verdict in" : `${Math.round(progress * 50)}/50 jurors`}</span>
      </div>
      {a.status === "done" ? (
        <div className="flex items-end justify-between mt-3">
          <div>
            <div className="t-wide text-[17px] uppercase">{up ? "Appeal upheld" : a.humanScore === from ? "Score affirmed" : "Appeal backfired"}</div>
            <div className="text-[13px] text-ink-2 mt-1">{up ? "The jury sided with you. Official score amended." : "The jury agreed with SNOB. Or worse."}</div>
          </div>
          <div className="t-cond text-[34px] whitespace-nowrap shrink-0 pl-3">
            {from}
            <span className="text-ink-3 text-[20px]"> → </span>
            <span className={up ? "text-flare" : ""}>{a.humanScore}</span>
          </div>
        </div>
      ) : (
        <div className="mt-3 h-[5px] bg-ink-4">
          <div className="h-full bg-ink transition-all" style={{ width: `${progress * 100}%` }} />
        </div>
      )}
    </div>
  );
}

export function AppealSheet() {
  const ui = useUI();
  const sub = useSnob((s) => s.submission);
  const startAppeal = useSnob((s) => s.startAppeal);
  if (!sub) return null;
  // Juries are blunt but rarely generous at the top: high scores move less, and nobody gets a 100 on appeal.
  const h = hash(sub.fitId + "jury");
  const delta = sub.score >= 90 ? (h % 5) - 2 : (h % 9) - 3;
  const human = Math.max(0, Math.min(98, sub.score + delta));
  return (
    <Sheet open={ui.appeal} onClose={() => ui.close("appeal")} height="70%" label="Appeal">
      <div className="px-5 pb-10">
        <Label>Appeal · once per day</Label>
        <h3 className="t-display text-[34px] mt-3 leading-[0.9]">
          Take it to
          <br />
          the people.
        </h3>
        <p className="text-[15px] text-ink-2 mt-4 leading-snug">
          Your fit goes to a jury of 50 anonymous Chicagoans. They score it blind. If they rate it higher, your official score goes up. If they rate it lower — it goes down. Courage.
        </p>
        <div className="flex items-center gap-4 mt-6 py-4 border-y border-line">
          <span className="t-cond text-[48px]">{sub.score}</span>
          <span className="text-ink-2 text-[14px]">Current official score from SNOB ({sub.intensity}). The jury never sees it.</span>
        </div>
        <Button
          variant="flare"
          className="w-full mt-7"
          onClick={() => {
            startAppeal(human);
            chime();
            ui.close("appeal");
            toast("Appeal filed. The jury is out.", "flare");
          }}
        >
          <IGavel size={17} /> File appeal
        </Button>
      </div>
    </Sheet>
  );
}

/* ───────── Share card ───────── */

export function ShareSheet() {
  const ui = useUI();
  const sub = useSnob((s) => s.submission);
  const name = useSnob((s) => s.name);
  const cardRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  if (!sub) return null;
  const fit = sub.userFit ?? getFit(sub.fitId);
  const c = critique(fit, sub.score, sub.intensity, fit.id);
  const hot = sub.score >= 90;
  const bg = hot ? "#ff5a2c" : "#c9d8ec";
  const caption = `${sub.score}/100 on SNOB today. "${c.headline}" Everybody's a critic.`;

  const render = async () => {
    const { toPng } = await import("html-to-image");
    return toPng(cardRef.current!, { pixelRatio: 3, cacheBust: true, backgroundColor: bg });
  };

  return (
    <Sheet open={ui.share} onClose={() => ui.close("share")} height="94%" label="Share">
      <div className="px-5 pb-10">
        <Label>Share to your story</Label>
        <div className="mt-4 flex justify-center">
          <div ref={cardRef} className="relative overflow-hidden" style={{ width: 270, height: 480, background: bg, color: "#070c1f" }}>
            <div className="absolute left-4 top-4 right-4 flex items-center justify-between">
              <Wordmark size={11} ring={hot ? "#070c1f" : "#ff5a2c"} />
              <span className="t-label" style={{ color: "#070c1f", opacity: 0.7, fontSize: 8.5 }}>
                {fmtShort(DEMO_DATE)} · Chicago
              </span>
            </div>
            <div className="absolute inset-x-0 top-[34px] bottom-[150px]">
              {fit.cutout ? (
                <FitImg fit={fit} cutout className="w-full h-full" eager position="50% 100%" />
              ) : (
                <FitImg fit={fit} className="w-full h-full" eager />
              )}
            </div>
            <div className="absolute left-3 bottom-[118px] t-cond leading-[0.78]" style={{ fontSize: 104, color: hot ? "#070c1f" : "#ff5a2c" }}>
              {sub.score}
            </div>
            <div className="absolute right-4 bottom-[132px]">
              <Stamp text={c.tier.name} color="#070c1f" size={0.42} rotate={-8} />
            </div>
            <div className="absolute inset-x-0 bottom-0 p-4 pt-3" style={{ background: "#070c1f", color: "#eef3fb", height: 112 }}>
              <div className="t-critic text-[15.5px] leading-[1.12]">“{c.headline}”</div>
              <div className="absolute left-4 right-4 bottom-3 flex justify-between t-label" style={{ color: "#eef3fb", opacity: 0.6, fontSize: 8 }}>
                <span>@{name.toLowerCase()}</span>
                <span>Everybody&apos;s a critic</span>
              </div>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2.5 mt-6">
          <Button
            variant="line"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                const url = await render();
                const a = document.createElement("a");
                a.href = url;
                a.download = `snob-${DEMO_DATE}-${sub.score}.png`;
                a.click();
                toast("Saved");
              } catch {
                toast("Couldn't render the image here");
              }
              setBusy(false);
            }}
          >
            <IDownload size={17} /> Save
          </Button>
          <Button
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                const url = await render();
                const blob = await (await fetch(url)).blob();
                const file = new File([blob], `snob-${sub.score}.png`, { type: "image/png" });
                if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text: caption });
                else if (navigator.share) await navigator.share({ text: caption });
                else {
                  await navigator.clipboard.writeText(caption);
                  toast("Caption copied");
                }
              } catch {
                /* dismissed */
              }
              setBusy(false);
            }}
          >
            <IShare size={17} /> Share
          </Button>
        </div>
        <button
          onClick={() => {
            void navigator.clipboard?.writeText(caption).then(() => toast("Caption copied")).catch(() => toast(caption));
            tap();
          }}
          className="tap w-full mt-4 t-label text-ink-2 py-2"
        >
          Copy caption
        </button>
      </div>
    </Sheet>
  );
}

void catsFor;
void tierFor;
void liveVerdict;
