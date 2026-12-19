"use client";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { Bell, Check, ChevronDown, Flame } from "lucide-react";
import { useLab } from "../LabShell";

// Evil Charts (MIT)
import { EvilAreaChart } from "@/components/evilcharts/charts/recharts-area-chart";
import { type ChartConfig } from "@/components/evilcharts/ui/recharts-chart";
// beUI (MIT)
import { Button as BeButton } from "@/components/motion/button/base";
import { Toaster, toast } from "@/components/motion/animated-toast-stack";
import { useSound } from "@/lib/sound";
import { popSound } from "@/lib/sounds/pop";
import { pressSound } from "@/lib/sounds/press";
// Bencho (MIT blocks)
import { Like } from "@/components/bencho/like/Like";
import { Toggle as LiqToggle } from "@/components/bencho/liq-toggle/Toggle";
// Arc UI free tier (MIT); foundation tokens scoped to .arc-scope
import "@/components/arc/foundation.css";
import { HoldToConfirm } from "@/components/arc/hold-to-confirm/hold-to-confirm";
// affectUI free items (MIT)
import { ReactionBar } from "@/components/ui/reaction-bar";
import { NumberTicker } from "@/components/ui/number-ticker";
// Kobra free component
import { HalftoneDots } from "@/components/ui/halftone-dots";

/* ───────────────────────── Evil Charts: area chart ───────────────────────── */

// Simulated: SNOB activity over the last 12 weeks (fits posted vs. votes cast, thousands).
const activity = [
  { week: "W39", fits: 4.1, votes: 9.8 },
  { week: "W40", fits: 4.6, votes: 11.2 },
  { week: "W41", fits: 4.4, votes: 12.9 },
  { week: "W42", fits: 5.3, votes: 14.1 },
  { week: "W43", fits: 5.9, votes: 15.6 },
  { week: "W44", fits: 5.6, votes: 17.4 },
  { week: "W45", fits: 6.8, votes: 18.2 },
  { week: "W46", fits: 7.4, votes: 21.7 },
  { week: "W47", fits: 7.1, votes: 23.9 },
  { week: "W48", fits: 8.6, votes: 24.4 },
  { week: "W49", fits: 9.2, votes: 27.8 },
  { week: "W50", fits: 10.4, votes: 31.5 },
];
const activityConfig = {
  fits: {
    label: "Fits posted (k)",
    colors: { light: ["#c2410c"], dark: ["#fb923c"] },
  },
  votes: {
    label: "Votes cast (k)",
    colors: { light: ["#1d4ed8"], dark: ["#60a5fa"] },
  },
} satisfies ChartConfig;

export function AreaChartDemo() {
  const { reduced } = useLab();
  return (
    <div className="w-full">
      <div className="mb-1 flex items-baseline justify-between">
        <p className="text-sm font-medium">Weekly activity</p>
        <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
          Simulated data
        </p>
      </div>
      <div className="h-64 w-full">
        <EvilAreaChart
          key={reduced ? "still" : "moving"}
          data={activity}
          config={activityConfig}
          className="h-full w-full"
          xDataKey="week"
          curveType="monotone"
          animationType={reduced ? "none" : "left-to-right"}
        >
          <EvilAreaChart.Grid />
          <EvilAreaChart.XAxis dataKey="week" />
          <EvilAreaChart.YAxis width={32} />
          <EvilAreaChart.Legend isClickable />
          <EvilAreaChart.Tooltip />
          <EvilAreaChart.Area
            dataKey="votes"
            variant="gradient"
            strokeVariant="solid"
            isClickable
          >
            <EvilAreaChart.ActiveDot variant="colored-border" />
          </EvilAreaChart.Area>
          <EvilAreaChart.Area
            dataKey="fits"
            variant="gradient"
            strokeVariant="solid"
            isClickable
          >
            <EvilAreaChart.ActiveDot variant="colored-border" />
          </EvilAreaChart.Area>
        </EvilAreaChart>
      </div>
    </div>
  );
}

/* ───────────────────────── beUI: animated toast stack ───────────────────────── */

const TOASTS = [
  () =>
    toast.success("Fit posted", {
      description: "Scores land in about a minute.",
    }),
  () =>
    toast.info("Theo voted on your fit", {
      description: "Your city rank moved up 3.",
    }),
  () =>
    toast.warning("Streak at risk", {
      description: "Post before midnight to keep 12 days.",
    }),
  () =>
    toast.promise(new Promise((r) => setTimeout(r, 1600)), {
      loading: "The jury is deliberating…",
      success: "Verdict in: 91 on appeal",
      error: "The jury walked out",
    }),
];

export function ToastDemo() {
  const n = useRef(0);
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex flex-wrap justify-center gap-2">
        <BeButton
          ripple
          sound
          onClick={() => TOASTS[n.current++ % TOASTS.length]()}
        >
          <Bell className="size-4" aria-hidden /> Notify me
        </BeButton>
        <BeButton variant="outline" onClick={() => toast.dismiss()}>
          Clear
        </BeButton>
      </div>
      <p className="text-xs text-muted-foreground">
        Cycles success → info → warning → promise. Swipe or hover the stack.
      </p>
      <Toaster position="bottom-right" sound expand={false} />
    </div>
  );
}

/* ───────────────────────── Bencho: Like + liquid toggle, with sound ───────────────────────── */

export function BenchoDemo() {
  const pop = useSound(popSound, { volume: 0.9 });
  const tap = useSound(pressSound, { volume: 0.6 });
  const [sound, setSound] = useState(true);

  // Bencho blocks expose no change callback, so read the pressed state from the button after the click.
  const onLike = (e: React.MouseEvent<HTMLDivElement>) => {
    const btn = (e.target as HTMLElement).closest("button.lk");
    if (!btn || !sound) return;
    requestAnimationFrame(() =>
      btn.getAttribute("aria-pressed") === "true" ? pop() : tap(),
    );
  };
  const onToggle = (e: React.MouseEvent<HTMLDivElement>) => {
    if (sound && (e.target as HTMLElement).closest("button,[role=switch]"))
      tap();
  };

  return (
    <div className="flex w-full flex-col items-center gap-5">
      <div className="flex flex-wrap items-center justify-center rounded-2xl bg-[var(--bencho-surface-2)] dark:bg-[var(--bencho-board)]">
        <div onClickCapture={onLike}>
          <Like start={1284} effect="Bloom" burst={60} />
        </div>
        <div onClickCapture={onToggle} aria-label="Liquid toggle">
          <LiqToggle />
        </div>
      </div>
      <label className="flex items-center gap-2 text-xs text-muted-foreground">
        <input
          type="checkbox"
          checked={sound}
          onChange={(e) => setSound(e.target.checked)}
          className="accent-current"
        />
        Sound on (pop on like, tap on unlike or toggle)
      </label>
    </div>
  );
}

/* ───────────────────────── Arc UI: hold to confirm ───────────────────────── */

export function ArcDemo() {
  const [done, setDone] = useState(false);
  const [holding, setHolding] = useState(false);
  return (
    <div className="arc-scope flex flex-col items-center gap-3 rounded-xl bg-transparent">
      <HoldToConfirm
        label="Hold to delete this fit"
        confirmedLabel="Deleted"
        tone="danger"
        duration={1200}
        confirmed={done}
        onHoldChange={setHolding}
        onConfirm={() => setDone(true)}
      />
      <p className="h-4 text-xs text-muted-foreground" aria-live="polite">
        {done ? (
          <button
            className="underline underline-offset-2"
            onClick={() => setDone(false)}
          >
            Undo
          </button>
        ) : holding ? (
          "Keep holding…"
        ) : (
          "Press and hold, or hold Space/Enter"
        )}
      </p>
    </div>
  );
}

/* ───────────────────────── affectUI: reaction bar + number ticker ───────────────────────── */

export function AffectDemo() {
  const [score, setScore] = useState(84.7);
  return (
    <div className="flex flex-col items-center gap-5">
      <div className="text-center">
        <div className="text-4xl font-semibold tabular-nums tracking-tight">
          <NumberTicker
            value={score}
            format={{ minimumFractionDigits: 1, maximumFractionDigits: 1 }}
          />
        </div>
        <button
          className="mt-1 text-xs text-muted-foreground underline underline-offset-2"
          onClick={() => setScore((s) => (s === 84.7 ? 91.2 : 84.7))}
        >
          Re-score
        </button>
      </div>
      <ReactionBar
        reactions={{
          like: { count: 1284 },
          comment: { count: 86 },
          repost: { count: 41 },
          share: { count: 12, active: false },
        }}
      />
    </div>
  );
}

/* ───────────────────────── Transitions.dev: menu dropdown ───────────────────────── */

const INTENSITY = [
  { id: "gentle", label: "Gentle", hint: "Compliment sandwich" },
  { id: "honest", label: "Honest", hint: "Says what a friend won't" },
  { id: "brutal", label: "Brutal", hint: "Every hem, every crease" },
  { id: "unhinged", label: "Unhinged", hint: "Still only about the clothes" },
];
const CLOSE_MS = 150; // --dropdown-close-dur

export function DropdownDemo() {
  const [phase, setPhase] = useState<"closed" | "open" | "closing">("closed");
  const [value, setValue] = useState("honest");
  const [active, setActive] = useState(1);
  const btn = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const open = phase === "open";

  const show = () => {
    clearTimeout(timer.current);
    setActive(
      Math.max(
        0,
        INTENSITY.findIndex((o) => o.id === value),
      ),
    );
    setPhase("open");
  };
  const hide = useCallback((focusTrigger = false) => {
    setPhase((p) => (p === "open" ? "closing" : p));
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setPhase("closed"), CLOSE_MS);
    if (focusTrigger) btn.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    menu.current
      ?.querySelectorAll<HTMLElement>("[role=menuitemradio]")
      [active]?.focus();
  }, [open, active]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (
        !menu.current?.contains(e.target as Node) &&
        !btn.current?.contains(e.target as Node)
      )
        hide();
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open, hide]);

  useEffect(() => () => clearTimeout(timer.current), []);

  const onMenuKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") return hide(true);
    if (e.key === "ArrowDown") setActive((i) => (i + 1) % INTENSITY.length);
    else if (e.key === "ArrowUp")
      setActive((i) => (i - 1 + INTENSITY.length) % INTENSITY.length);
    else if (e.key === "Home") setActive(0);
    else if (e.key === "End") setActive(INTENSITY.length - 1);
    else if (e.key === "Tab") return hide();
    else return;
    e.preventDefault();
  };

  const current = INTENSITY.find((o) => o.id === value)!;
  return (
    <div className="relative flex flex-col items-center gap-2">
      <span className="text-xs text-muted-foreground" id="intensity-label">
        Critic intensity
      </span>
      <button
        ref={btn}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls="intensity-menu"
        aria-labelledby="intensity-label intensity-value"
        onClick={() => (open ? hide() : show())}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" && !open) {
            e.preventDefault();
            show();
          }
        }}
        className="inline-flex min-w-52 items-center justify-between gap-3 rounded-xl border border-border bg-background px-3.5 py-2 text-sm font-medium shadow-xs hover:bg-muted"
      >
        <span className="flex items-center gap-2" id="intensity-value">
          <Flame
            className="size-4 text-orange-600 dark:text-orange-400"
            aria-hidden
          />
          {current.label}
        </span>
        <ChevronDown
          className={`size-4 text-muted-foreground transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          aria-hidden
        />
      </button>
      <div
        ref={menu}
        id="intensity-menu"
        role="menu"
        aria-label="Critic intensity"
        hidden={phase === "closed"}
        onKeyDown={onMenuKey}
        data-origin="top-center"
        className={`t-dropdown absolute top-full z-30 mt-2 w-60 rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-lg ${open ? "is-open" : ""} ${phase === "closing" ? "is-closing" : ""}`}
      >
        {INTENSITY.map((o, i) => (
          <button
            key={o.id}
            role="menuitemradio"
            aria-checked={o.id === value}
            tabIndex={i === active ? 0 : -1}
            onMouseEnter={() => setActive(i)}
            onClick={() => {
              setValue(o.id);
              hide(true);
            }}
            className="flex w-full items-start gap-2 rounded-lg px-2.5 py-2 text-left text-sm outline-none focus-visible:bg-muted hover:bg-muted"
          >
            <Check
              className={`mt-0.5 size-4 shrink-0 ${o.id === value ? "opacity-100" : "opacity-0"}`}
              aria-hidden
            />
            <span>
              <span className="block font-medium">{o.label}</span>
              <span className="block text-xs text-muted-foreground">
                {o.hint}
              </span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ───────────────────────── BoardUI: isolated frame ───────────────────────── */

export function BoardUIFrame() {
  const { dark, reduced } = useLab();
  const ref = useRef<HTMLIFrameElement>(null);
  const [h, setH] = useState(300);
  const prefs = useRef({ dark, reduced });
  prefs.current = { dark, reduced };

  const send = useCallback(() => {
    ref.current?.contentWindow?.postMessage(
      { type: "ui-lab-prefs", ...prefs.current },
      location.origin,
    );
  }, []);

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (
        e.origin !== location.origin ||
        e.source !== ref.current?.contentWindow
      )
        return;
      if (e.data?.type === "boardui-frame-ready") send();
      if (
        e.data?.type === "boardui-frame-height" &&
        typeof e.data.h === "number"
      )
        setH(Math.min(Math.max(e.data.h + 8, 200), 900));
    };
    addEventListener("message", onMsg);
    return () => removeEventListener("message", onMsg);
  }, [send]);

  useEffect(send, [dark, reduced, send]);

  return (
    <iframe
      ref={ref}
      src="/boardui-frame"
      title="BoardUI free components"
      className="w-full border-0 bg-transparent"
      style={{ height: h, colorScheme: dark ? "dark" : "light" }}
    />
  );
}

/* ───────────────────────── Kobra: halftone dots ───────────────────────── */

export function KobraDemo() {
  const { dark, reduced } = useLab();
  if (reduced) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src="/fits/cutouts/f05.webp"
        alt="Outfit cutout (static while reduced motion is on)"
        className="h-56 w-auto object-contain"
      />
    );
  }
  return (
    <div className="flex flex-col items-center gap-3">
      {/* The halftone canvas spills 72px past its box for the hover displacement; keep it inside the card. */}
      <div className="overflow-hidden rounded-xl px-12 py-6">
        <HalftoneDots
          key={dark ? "d" : "l"}
          src="/fits/cutouts/f05.webp"
          accent={dark ? "#fb923c" : "#c2410c"}
          displace
          className="h-52 w-36"
        />
      </div>
      <p className="text-xs text-muted-foreground">
        Hover to disturb, click to burst. Photo:{" "}
        <a href="/credits" className="underline underline-offset-2">
          f05, CC BY 2.0, cropped
        </a>
        .
      </p>
    </div>
  );
}
