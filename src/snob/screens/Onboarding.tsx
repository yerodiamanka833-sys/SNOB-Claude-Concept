"use client";
/**
 * First run, in the Apple welcome idiom: a large title, a few features with
 * tinted symbols, one filled button pinned at the bottom. The pages can also be
 * swiped: the strip follows the finger 1:1, the release is projected to pick the
 * page, the spring inherits the finger's velocity, and the ends rubber-band.
 */
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform, type AnimationPlaybackControls, type MotionValue } from "framer-motion";
import { useCallback, useEffect, useRef, useState, type ComponentType, type ReactNode, type SVGProps } from "react";
import { useSnob } from "../store";
import { INTENSITIES, critique, type Intensity } from "../data/critic";
import { CHICAGO_PLAYERS_TOTAL, CITIES, ROLL } from "../data/world";
import { FitImg } from "../components/Bits";
import { Wordmark } from "../components/Brand";
import { IPin } from "../components/Icons";
import { Button, SegmentedControl } from "../apple/Controls";
import { SCamera, SCheck, SRanks, SStar } from "../apple/Symbols";
import { VelocityTracker, fade, project, rubberband, springs } from "../apple/motion";
import { chime, tap } from "../lib/feedback";
import { hms, secondsToMidnight } from "../lib/time";
import { useNow } from "./Today";

type IconType = ComponentType<SVGProps<SVGSVGElement> & { size?: number }>;
type Located = "idle" | "asking" | "done";

const N = 4;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export default function Onboarding() {
  const set = useSnob((s) => s.set);
  const reduce = useReducedMotion();
  const [page, setPage] = useState(0);
  const [name, setName] = useState(() => useSnob.getState().name);
  const [critic, setCritic] = useState<Intensity>(() => useSnob.getState().criticDefault);
  const [located, setLocated] = useState<Located>("idle");

  const finish = () => {
    chime();
    const n = name.trim() || "Yero";
    set({ onboarded: true, name: n, handle: n.toLowerCase().replace(/[^a-z0-9._]/g, "") || "yero", criticDefault: critic });
  };

  /* ── pager: position in pages (0 … N-1), so layout needs no pixel width ── */
  const pos = useMotionValue(0);
  const stripX = useTransform(pos, (v) => `${(-v * 100) / N}%`);
  const anim = useRef<AnimationPlaybackControls | null>(null);
  const viewport = useRef<HTMLDivElement>(null);

  const go = useCallback(
    (to: number, velocity = 0) => {
      const t = clamp(to, 0, N - 1);
      setPage(t);
      anim.current?.stop();
      if (reduce) {
        pos.set(t);
        return;
      }
      // from wherever the strip is now; a flick earns a little bounce
      anim.current = animate(pos, t, { ...(Math.abs(velocity) > 1.2 ? springs.flick : springs.move), velocity, restDelta: 0.0005, restSpeed: 0.001 });
    },
    [pos, reduce],
  );

  const g = useRef<{ id: number; x0: number; y0: number; start: number; width: number; mode: "pending" | "drag" | "none"; vt: VelocityTracker } | null>(null);
  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if ((e.target as HTMLElement).closest("input, textarea")) return;
    const width = viewport.current?.clientWidth || 400;
    g.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, start: pos.get(), width, mode: "pending", vt: new VelocityTracker() };
    g.current.vt.add(e.clientX);
  };
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = g.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x0;
    const dy = e.clientY - d.y0;
    if (d.mode === "pending") {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return; // hysteresis before committing to a direction
      if (Math.abs(dx) <= Math.abs(dy)) {
        d.mode = "none";
        return;
      }
      d.mode = "drag";
      anim.current?.stop(); // grab it mid-flight, from where it is
      d.start = pos.get();
      d.x0 = e.clientX;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    if (d.mode !== "drag") return;
    d.vt.add(e.clientX);
    if (reduce) return; // with reduced motion a swipe still turns the page, but nothing slides
    const raw = d.start - (e.clientX - d.x0) / d.width;
    const over = raw < 0 ? raw : raw > N - 1 ? raw - (N - 1) : 0;
    pos.set(over ? (over < 0 ? 0 : N - 1) + rubberband(over * d.width, d.width) / d.width : raw);
  };
  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = g.current;
    if (!d || d.id !== e.pointerId) return;
    g.current = null;
    if (d.mode !== "drag") return;
    const v = d.vt.velocity; // px/s, positive = finger moving right
    const from = Math.round(d.start);
    if (reduce) {
      const dx = e.clientX - d.x0;
      if (Math.abs(dx) > 40 || Math.abs(v) > 400) go(from + (dx < 0 ? 1 : -1));
      return;
    }
    const projected = pos.get() - project(v, 0.99) / d.width;
    const target = clamp(Math.round(projected), from - 1, from + 1); // one page per swipe
    if (target !== page) tap();
    go(target, -v / d.width);
  };

  // arrow keys turn pages (not while typing)
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest?.("input, textarea")) return;
      if (e.key === "ArrowRight") go(page + 1);
      else if (e.key === "ArrowLeft") go(page - 1);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [go, page]);

  const askLocation = () => {
    setLocated("asking");
    window.setTimeout(() => setLocated("done"), 1000);
  };

  // What the pinned buttons do on each page (kept as data; handlers run on press).
  type Act = "next" | "locate" | "finish" | "none";
  const act = (a: Act) => {
    if (a === "next") go(page + 1);
    else if (a === "locate") askLocation();
    else if (a === "finish") finish();
  };
  const primary: { label: string; act: Act; disabled?: boolean; icon?: IconType } =
    page === 0
      ? { label: "Continue", act: "next" }
      : page === 1
        ? { label: `Keep ${INTENSITIES.find((i) => i.id === critic)!.name}`, act: "next" }
        : page === 2
          ? located === "idle"
            ? { label: "Use my location", act: "locate", icon: IPin }
            : located === "asking"
              ? { label: "Locating…", act: "none", disabled: true }
              : { label: "Continue", act: "next" }
          : { label: "Get judged", act: "finish" };
  const secondary: { label: string; act: Act } | null = page === 0 ? { label: "Skip intro", act: "finish" } : page === 2 && located === "idle" ? { label: "Not now", act: "next" } : null;

  const pages: ReactNode[] = [
    <Welcome key="welcome" />,
    <CriticPage key="critic" critic={critic} setCritic={setCritic} />,
    <LocatePage key="locate" located={located} />,
    <ReadyPage key="ready" name={name} setName={setName} />,
  ];

  return (
    <motion.div
      className="absolute inset-0 z-[75] bg-bg text-label flex flex-col overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to SNOB"
      initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.04 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.04 }}
      transition={reduce ? fade : springs.surface}
    >
      <div ref={viewport} className="relative flex-1 min-h-0 overflow-hidden touch-pan-y select-none" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
        {reduce ? (
          <AnimatePresence initial={false}>
            <motion.div key={page} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={fade}>
              {pages[page]}
            </motion.div>
          </AnimatePresence>
        ) : (
          <motion.div className="absolute inset-y-0 left-0 flex" style={{ width: `${N * 100}%`, x: stripX }}>
            {pages.map((p, i) => (
              <div key={i} className="h-full" style={{ width: `${100 / N}%` }} aria-hidden={i !== page} inert={i !== page}>
                {p}
              </div>
            ))}
          </motion.div>
        )}
      </div>

      {/* pinned: page dots, the one primary action, a quiet way out */}
      <div className="shrink-0 px-6 pt-3" style={{ paddingBottom: "calc(max(var(--sab), 14px) + 6px)" }}>
        <Dots pos={pos} page={page} reduce={!!reduce} onPick={(i) => go(i)} />
        <Button variant="filled" className="w-full mt-4" onClick={() => act(primary.act)} disabled={primary.disabled} icon={primary.icon}>
          {primary.label}
        </Button>
        <div className="h-11 mt-1 grid place-items-center">
          {secondary && (
            <Button variant="plain" size="md" onClick={() => act(secondary.act)}>
              {secondary.label}
            </Button>
          )}
        </div>
      </div>
    </motion.div>
  );
}

/* ───────── Page control ───────── */

function Dots({ pos, page, reduce, onPick }: { pos: MotionValue<number>; page: number; reduce: boolean; onPick: (i: number) => void }) {
  return (
    <div className="flex justify-center gap-0.5" role="group" aria-label={`Page ${page + 1} of ${N}`}>
      {Array.from({ length: N }, (_, i) => (
        <Dot key={i} i={i} pos={pos} active={page === i} reduce={reduce} onClick={() => onPick(i)} />
      ))}
    </div>
  );
}

function Dot({ i, pos, active, reduce, onClick }: { i: number; pos: MotionValue<number>; active: boolean; reduce: boolean; onClick: () => void }) {
  // brightness follows the strip continuously, not just the settled page
  const o = useTransform(pos, (v) => 1 - Math.min(1, Math.abs(v - i)) * 0.72);
  return (
    <button
      onClick={() => {
        if (active) return;
        tap();
        onClick();
      }}
      aria-label={`Go to page ${i + 1}`}
      aria-current={active ? "step" : undefined}
      className="tap w-6 h-6 grid place-items-center"
    >
      <motion.span className="block w-2 h-2 rounded-full bg-label" style={{ opacity: reduce ? (active ? 1 : 0.28) : o }} />
    </button>
  );
}

/* ───────── Pages ───────── */

/** A page. `center` sits the content in the middle of the space above the buttons (prompts); `footer` pins a note above them. */
function Page({ children, center, footer }: { children: ReactNode; center?: boolean; footer?: ReactNode }) {
  return (
    <div className="h-full overflow-y-auto overscroll-contain no-scrollbar px-7 flex flex-col" style={{ paddingTop: "calc(var(--sat) + 40px)", paddingBottom: 12 }}>
      {center ? <div className="my-auto pb-6">{children}</div> : children}
      {footer && <div className={center ? "" : "mt-auto pt-6"}>{footer}</div>}
    </div>
  );
}

function Feature({ icon: Icon, title, text }: { icon: IconType; title: string; text: string }) {
  return (
    <li className="flex items-start gap-4">
      <span className="w-11 shrink-0 grid place-items-center text-tint-text pt-0.5">
        <Icon size={34} />
      </span>
      <div className="min-w-0">
        <div className="t-headline text-label">{title}</div>
        <div className="t-subhead text-label-2 mt-0.5">{text}</div>
      </div>
    </li>
  );
}

function Welcome() {
  return (
    <Page>
      <div className="flex justify-center pt-2">
        <Wordmark size={24} ring="var(--tint)" />
      </div>
      <h1 className="t-large-title text-center mt-7">Welcome to SNOB</h1>
      <p className="t-critic text-[21px] leading-[1.22] text-label-2 text-center mt-3 px-2">Everybody thinks they dress well. Statistically, most of you are wrong.</p>
      <ul className="mt-11 flex flex-col gap-7">
        <Feature icon={SCamera} title="One fit a day" text="Shot collar-down. We rate fits, not faces." />
        <Feature icon={SStar} title="A critic with opinions" text="Scored 0 to 100 on the clothes and the styling. Never the person in them." />
        <Feature icon={SRanks} title="Strangers vote. Friends compete." text="Climb your city’s board and win your group chat’s week." />
      </ul>
    </Page>
  );
}

function CriticPage({ critic, setCritic }: { critic: Intensity; setCritic: (c: Intensity) => void }) {
  const fit = ROLL[3];
  const score = fit.suggestedScore;
  const c = critique(fit, score, critic, fit.id);
  const it = INTENSITIES.find((i) => i.id === critic)!;
  return (
    <Page>
      <h1 className="t-large-title text-center">Pick your critic</h1>
      <p className="t-body text-label-2 text-center mt-2">Same fit, same score. Only the bedside manner changes.</p>
      <div className="mt-7 flex gap-4">
        <div className="relative w-[46%] shrink-0 aspect-[3/4] rounded-[22px] overflow-hidden bg-card">
          <FitImg fit={fit} className="absolute inset-0 w-full h-full" eager />
          <span className="absolute left-2 bottom-2 h-9 px-3 rounded-full material-regular material-edge grid place-items-center t-score text-[22px] text-label" style={{ color: score >= 90 ? "var(--tint-text)" : undefined }}>
            {score}
          </span>
        </div>
        <div className="flex-1 min-w-0 flex flex-col">
          <AnimatePresence mode="wait" initial={false}>
            <motion.p key={critic} className="t-critic text-[22px] leading-[1.16] text-label" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6, transition: { duration: 0.12 } }} transition={springs.ui}>
              “{c.headline}”
            </motion.p>
          </AnimatePresence>
          <div className="mt-auto pt-3 t-footnote text-label-2">{it.blurb}</div>
        </div>
      </div>
      <SegmentedControl className="mt-7" ariaLabel="Critic" value={critic} onChange={setCritic} options={INTENSITIES.map((i) => ({ id: i.id, label: i.name }))} />
      <p className="t-footnote text-label-2 text-center mt-3">The standard never changes. You can switch any time in Settings.</p>
    </Page>
  );
}

function LocatePage({ located }: { located: Located }) {
  const city = CITIES.find((c) => c.you) ?? CITIES[1];
  return (
    <Page center footer={<p className="t-footnote text-label-2 text-center">In this prototype the location is simulated. Nothing is read from your device.</p>}>
      <div className="flex justify-center">
        <span className="w-[84px] h-[84px] rounded-full grid place-items-center text-tint-text bg-card">
          <IPin size={42} />
        </span>
      </div>
      <h1 className="t-large-title text-center mt-6">Find your city</h1>
      <p className="t-body text-label-2 text-center mt-3">SNOB ranks you against people who get dressed in the same weather. Your location is used once, to find your nearest participating city.</p>
      <AnimatePresence initial={false}>
        {located === "done" && (
          <motion.div
            className="mt-8 rounded-[18px] bg-card p-4 flex items-center gap-3.5"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={springs.ui}
            role="status"
          >
            <span className="w-9 h-9 shrink-0 rounded-full grid place-items-center bg-positive text-white">
              <SCheck size={20} />
            </span>
            <div className="min-w-0">
              <div className="t-headline text-label">{city.name}</div>
              <div className="t-subhead text-label-2 t-num">
                {CHICAGO_PLAYERS_TOTAL.toLocaleString("en-US")} players · {city.thesis}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Page>
  );
}

function ReadyPage({ name, setName }: { name: string; setName: (v: string) => void }) {
  useNow(1000); // the countdown ticks
  const left = secondsToMidnight();
  return (
    <Page center>
      <label className="block">
        <span className="t-footnote font-semibold text-label-2 px-1">What should we call you?</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value.slice(0, 14))}
          className="mt-2 w-full h-[52px] rounded-[14px] bg-card px-4 t-body text-label outline-none placeholder:text-label-3 caret-[var(--tint)] focus:shadow-[inset_0_0_0_2px_var(--tint)]"
          placeholder="Your name"
          aria-label="Your name"
          autoComplete="given-name"
          enterKeyHint="done"
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        />
      </label>
      <h1 className="t-large-title mt-8">{name.trim() || "You"}, you have until midnight.</h1>
      <div className="mt-6 rounded-[18px] bg-card px-4 py-3.5 flex items-baseline justify-between gap-3">
        <span className="t-subhead text-label-2">Left to post today’s fit</span>
        <span className="t-score text-[30px] t-num text-label">{hms(left)}</span>
      </div>
      <p className="t-body text-label-2 mt-5">Nine friends already posted. Their fits stay blurred until you post yours.</p>
    </Page>
  );
}
