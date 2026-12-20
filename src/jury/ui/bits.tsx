"use client";
import { useCallback, useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { tierName } from "../looks";

export const img = (fit: string) => `/fits/${fit}.webp`;
export const thumb = (fit: string) => `/fits/thumbs/${fit}.webp`;

/** Phone-width column; on desktop it floats over the giant outlined tagline. */
export function Column({ children, tone = "bg-bg" }: { children: ReactNode; tone?: string }) {
  return (
    <div className="min-h-[100dvh] bg-bg-2 sm:py-8 relative">
      <div className="hidden sm:block fixed inset-0 pointer-events-none overflow-hidden" aria-hidden>
        <div className="absolute -left-[4vw] top-1/2 -translate-y-1/2 t-display whitespace-nowrap text-transparent select-none" style={{ fontSize: "17vw", WebkitTextStroke: "1.5px var(--line)", lineHeight: 0.82 }}>
          EVERYBODY&apos;S
          <br />A CRITIC.
        </div>
      </div>
      <main className={`relative mx-auto w-full max-w-[440px] min-h-[100dvh] sm:min-h-[calc(100dvh-4rem)] ${tone} sm:shadow-[0_40px_100px_-30px_rgb(7_12_31/0.45)] overflow-hidden`}>{children}</main>
    </div>
  );
}

export function Ticker({ items, className = "" }: { items: string[]; className?: string }) {
  const row = items.join("  ✦  ") + "  ✦  ";
  return (
    <div className={`overflow-hidden whitespace-nowrap bg-flare text-midnight t-label py-2 ${className}`} aria-hidden>
      <div className="marquee inline-block">
        {row}
        {row}
      </div>
    </div>
  );
}

export function BigButton({ children, onClick, disabled, tone = "flare", type = "button", className = "" }: { children: ReactNode; onClick?: () => void; disabled?: boolean; tone?: "flare" | "ink" | "ghost"; type?: "button" | "submit"; className?: string }) {
  const t =
    tone === "flare"
      ? "bg-flare text-midnight"
      : tone === "ink"
        ? "bg-ink text-bg"
        : "bg-transparent text-ink shadow-[inset_0_0_0_1.5px_var(--ink)]";
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`tap w-full h-[58px] rounded-full t-wide text-[14px] uppercase tracking-[0.08em] transition-[opacity,transform] active:scale-[0.985] disabled:opacity-35 disabled:active:scale-100 ${t} ${className}`}
    >
      {children}
    </button>
  );
}

/**
 * The jury slider. Starts EMPTY (no default value to anchor on) — the first
 * touch sets the score. Arrow keys nudge by 1, Shift+arrows by 10, Home/End.
 */
export function ScoreSlider({ value, onChange, label }: { value: number | null; onChange: (v: number) => void; label: string }) {
  const track = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const fromX = useCallback((x: number) => {
    const r = track.current!.getBoundingClientRect();
    return Math.round(Math.max(0, Math.min(1, (x - r.left) / r.width)) * 100);
  }, []);
  const down = (e: PointerEvent<HTMLDivElement>) => {
    dragging.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    onChange(fromX(e.clientX));
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (dragging.current) onChange(fromX(e.clientX));
  };
  const up = () => {
    dragging.current = false;
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const v = value ?? 50;
    const step = e.shiftKey ? 10 : 1;
    const map: Record<string, number> = { ArrowRight: v + step, ArrowUp: v + step, ArrowLeft: v - step, ArrowDown: v - step, Home: 0, End: 100, PageUp: v + 10, PageDown: v - 10 };
    if (e.key in map) {
      e.preventDefault();
      onChange(Math.max(0, Math.min(100, value == null && e.key.startsWith("Arrow") ? 50 : map[e.key])));
    }
  };
  const pct = value ?? 0;
  return (
    <div
      ref={track}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value ?? undefined}
      aria-valuetext={value == null ? "Not scored yet" : `${value}, ${tierName(value)}`}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onKeyDown={key}
      className="tap relative h-14 cursor-pointer touch-none select-none"
    >
      <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-[6px] bg-ink-4" />
      <div className="absolute left-0 top-1/2 -translate-y-1/2 h-[6px] bg-flare" style={{ width: `${pct}%`, opacity: value == null ? 0 : 1 }} />
      {[0, 25, 50, 75, 100].map((t) => (
        <div key={t} className="absolute top-[calc(50%+10px)] -translate-x-1/2 t-label text-ink-3" style={{ left: `${t}%`, fontSize: 9 }}>
          {t}
        </div>
      ))}
      {value != null ? (
        <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-7 h-7 rounded-full bg-ink shadow-[0_0_0_4px_var(--bg)]" style={{ left: `${pct}%` }} />
      ) : (
        <div className="absolute inset-x-0 -top-1 text-center t-label text-ink-3">tap or drag to score</div>
      )}
    </div>
  );
}

/** Share a PNG if the device can, else download it. Returns what happened. */
export async function sharePng(url: string, filename: string, text: string): Promise<"shared" | "downloaded" | "cancelled"> {
  const res = await fetch(url);
  const blob = await res.blob();
  const file = new File([blob], filename, { type: "image/png" });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], text });
      return "shared";
    } catch {
      return "cancelled";
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return "downloaded";
}

export async function shareLink(url: string, text: string): Promise<"shared" | "copied" | "cancelled"> {
  if (navigator.share) {
    try {
      await navigator.share({ text, url });
      return "shared";
    } catch {
      return "cancelled";
    }
  }
  await navigator.clipboard?.writeText(`${text} ${url}`);
  return "copied";
}
