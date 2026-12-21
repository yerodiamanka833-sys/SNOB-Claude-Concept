"use client";
/**
 * Controls in the iOS idiom, in SNOB's colours. Feedback lands on pointer-down
 * (the `press` utility), the action commits on release.
 */
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useId, useSyncExternalStore, type ComponentType, type ReactNode, type SVGProps } from "react";
import { tap } from "../lib/feedback";
import { springs } from "./motion";

type IconType = ComponentType<SVGProps<SVGSVGElement> & { size?: number }>;

/* ───────────── Buttons ───────────── */

export function Button({
  children,
  onClick,
  variant = "filled",
  size = "lg",
  className = "",
  disabled,
  type = "button",
  icon: Icon,
  ariaLabel,
}: {
  children?: ReactNode;
  onClick?: () => void;
  /** filled: the one primary action · tinted: secondary · gray: neutral · plain: text-only · ink: midnight */
  variant?: "filled" | "tinted" | "gray" | "plain" | "ink" | "glass";
  size?: "sm" | "md" | "lg";
  className?: string;
  disabled?: boolean;
  type?: "button" | "submit";
  icon?: IconType;
  ariaLabel?: string;
}) {
  const v: Record<string, string> = {
    filled: "bg-tint text-on-tint",
    tinted: "bg-[color-mix(in_srgb,var(--tint)_16%,transparent)] text-tint-text",
    gray: "bg-fill text-label",
    plain: "bg-transparent text-tint-text",
    ink: "bg-label text-bg",
    glass: "material-regular material-edge text-label",
  };
  const s: Record<string, string> = {
    sm: "h-8 px-3.5 t-subhead font-semibold gap-1.5",
    md: "h-11 px-5 t-headline gap-2",
    lg: "h-[52px] px-6 t-headline gap-2",
  };
  return (
    <button
      type={type}
      aria-label={ariaLabel}
      onClick={() => {
        if (disabled) return;
        tap();
        onClick?.();
      }}
      disabled={disabled}
      className={`press rounded-full inline-flex items-center justify-center whitespace-nowrap disabled:opacity-35 disabled:pointer-events-none ${v[variant]} ${s[size]} ${className}`}
    >
      {Icon && <Icon size={size === "sm" ? 16 : 19} />}
      {children}
    </button>
  );
}

/** Circular glass button for bar items (iOS 26 toolbars). */
export function GlassButton({
  icon: Icon,
  label,
  onClick,
  size = 40,
  tinted,
  className = "",
}: {
  icon: IconType;
  label: string;
  onClick?: () => void;
  size?: number;
  tinted?: boolean;
  className?: string;
}) {
  return (
    <button
      aria-label={label}
      title={label}
      onClick={() => {
        tap();
        onClick?.();
      }}
      className={`press rounded-full grid place-items-center ${tinted ? "bg-tint text-on-tint shadow-[var(--mat-shadow)]" : "material-regular material-edge text-label"} ${className}`}
      style={{ width: size, height: size }}
    >
      <Icon size={Math.round(size * 0.48)} />
    </button>
  );
}

/* ───────────── Segmented control ───────────── */

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  className = "",
  ariaLabel,
}: {
  options: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
  ariaLabel?: string;
}) {
  const id = useId();
  return (
    <div className={`relative flex p-[2px] rounded-[10px] bg-fill ${className}`} role="tablist" aria-label={ariaLabel}>
      {options.map((o) => {
        const active = o.id === value;
        return (
          <button
            key={o.id}
            role="tab"
            aria-selected={active}
            onClick={() => {
              if (active) return;
              tap();
              onChange(o.id);
            }}
            className="press-row relative flex-1 h-[30px] rounded-[8px] t-footnote font-semibold text-label active:bg-transparent"
          >
            {active && (
              <motion.span
                layoutId={`seg-${id}`}
                className="absolute inset-0 rounded-[8px] bg-[color-mix(in_srgb,var(--card)_100%,white_35%)] shadow-[0_3px_8px_rgb(7_12_31/0.12),0_0.5px_1px_rgb(7_12_31/0.12)]"
                transition={springs.snappy}
              />
            )}
            <span className={`relative transition-opacity ${active ? "opacity-100" : "opacity-70"}`}>{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ───────────── Switch ───────────── */

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => {
        tap();
        onChange(!checked);
      }}
      className="press-row relative shrink-0 w-[51px] h-[31px] rounded-full transition-colors duration-200 active:bg-none"
      style={{ background: checked ? "var(--positive)" : "var(--fill-2)" }}
    >
      <motion.span
        className="absolute top-[2px] left-[2px] w-[27px] h-[27px] rounded-full bg-white shadow-[0_3px_8px_rgb(0_0_0/0.15),0_1px_1px_rgb(0_0_0/0.16)]"
        initial={false}
        animate={{ x: checked ? 20 : 0 }}
        transition={springs.snappy}
      />
    </button>
  );
}

/* ───────────── Inset grouped lists ───────────── */

export function Group({ header, footer, children, className = "" }: { header?: ReactNode; footer?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`px-4 ${className}`}>
      {header && <div className="t-title-3 text-label px-1 pb-2 pt-1">{header}</div>}
      <div className="rounded-[18px] bg-card overflow-hidden">{children}</div>
      {footer && <div className="t-footnote text-label-2 px-4 pt-2">{footer}</div>}
    </section>
  );
}

export function Row({
  leading,
  title,
  subtitle,
  detail,
  trailing,
  chevron,
  onPress,
  last,
  className = "",
  ariaLabel,
}: {
  leading?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  detail?: ReactNode;
  trailing?: ReactNode;
  chevron?: boolean;
  onPress?: () => void;
  last?: boolean;
  className?: string;
  ariaLabel?: string;
}) {
  const inner = (
    <>
      {leading && <div className="shrink-0">{leading}</div>}
      <div className={`flex-1 min-w-0 flex items-center gap-3 self-stretch py-[11px] ${last ? "" : "shadow-[inset_0_-0.5px_0_var(--separator)]"}`}>
        <div className="flex-1 min-w-0">
          <div className="t-body text-label truncate">{title}</div>
          {subtitle && <div className="t-footnote text-label-2 truncate mt-px">{subtitle}</div>}
        </div>
        {detail != null && <div className="t-body text-label-2 shrink-0 t-num">{detail}</div>}
        {trailing}
        {chevron && (
          <svg width="8" height="14" viewBox="0 0 8 14" className="shrink-0 text-label-3 -mr-0.5" aria-hidden>
            <path d="M1.5 1.5L6.5 7l-5 5.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </div>
    </>
  );
  const cls = `w-full flex items-center gap-3 pl-4 pr-4 text-left min-h-[48px] ${className}`;
  return onPress ? (
    <button
      aria-label={ariaLabel}
      onClick={() => {
        tap();
        onPress();
      }}
      className={`press-row ${cls}`}
    >
      {inner}
    </button>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

/** Rounded-square icon tile used as a row's leading glyph (Settings style). */
export function IconTile({ icon: Icon, color = "var(--tint)", fg = "#fff", size = 30 }: { icon: IconType; color?: string; fg?: string; size?: number }) {
  return (
    <span className="grid place-items-center rounded-[8px]" style={{ width: size, height: size, background: color, color: fg }}>
      <Icon size={Math.round(size * 0.6)} />
    </span>
  );
}

/* ───────────── Toasts (HUD capsules that materialise) ───────────── */

type ToastT = { id: number; text: string; tone?: "ink" | "flare" };
let toasts: ToastT[] = [];
const subs = new Set<() => void>();
const emit = () => subs.forEach((s) => s());
export function toast(text: string, tone: "ink" | "flare" = "ink") {
  const t = { id: Date.now() + Math.random(), text, tone };
  toasts = [...toasts.slice(-2), t];
  emit();
  setTimeout(() => {
    toasts = toasts.filter((x) => x.id !== t.id);
    emit();
  }, 2600);
}
export function Toasts() {
  const reduce = useReducedMotion();
  const list = useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => toasts,
    () => toasts,
  );
  return (
    <div className="absolute left-0 right-0 z-[70] flex flex-col items-center gap-2 pointer-events-none" style={{ top: "calc(var(--sat) + 8px)" }}>
      <AnimatePresence>
        {list.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.85, y: -14, filter: "blur(8px)" }}
            animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.92, y: -10, filter: "blur(6px)" }}
            transition={reduce ? { duration: 0.2 } : springs.ui}
            className="material-thick material-edge rounded-full pl-3 pr-4 py-2.5 flex items-center gap-2.5 max-w-[88%]"
            role="status"
          >
            <span className="w-2 h-2 rounded-full shrink-0" style={{ background: t.tone === "flare" ? "var(--tint)" : "var(--label-3)" }} />
            <span className="t-subhead font-semibold text-label truncate">{t.text}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
