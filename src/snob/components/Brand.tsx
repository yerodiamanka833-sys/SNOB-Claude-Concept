"use client";
import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";
import type { Emblem } from "../data/world";
import type { Division } from "../data/world";

/** The SNOB wordmark — the O is the score ring. */
export function Wordmark({ size = 18, ring = "var(--flare)", className = "" }: { size?: number; ring?: string; className?: string }) {
  const fs = size * 1.4;
  return (
    <span className={`inline-flex items-center t-display select-none ${className}`} style={{ fontSize: fs, lineHeight: 1 }} aria-label="SNOB" role="img">
      <span aria-hidden>SN</span>
      <span
        aria-hidden
        className="inline-block rounded-full"
        style={{ width: size * 1.08, height: size * 1.08, border: `${Math.max(2, size * 0.2)}px solid ${ring}`, margin: `0 ${size * 0.06}px 0 ${size * 0.08}px` }}
      />
      <span aria-hidden>B</span>
    </span>
  );
}

/** The Ring: progress arc used for scores everywhere (and in the tab bar). */
export function Ring({
  size = 48,
  stroke = 3,
  value,
  color = "var(--flare)",
  track = "var(--line)",
  duration = 1.1,
  delay = 0,
  children,
  className = "",
}: {
  size?: number;
  stroke?: number;
  value?: number | null;
  color?: string;
  track?: string;
  duration?: number;
  delay?: number;
  children?: ReactNode;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className={`relative shrink-0 ${className}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90 block" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        {value != null && (
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={color}
            strokeWidth={stroke}
            fill="none"
            strokeDasharray={c}
            initial={{ strokeDashoffset: reduce ? c * (1 - value / 100) : c }}
            animate={{ strokeDashoffset: c * (1 - Math.max(0, Math.min(100, value)) / 100) }}
            transition={reduce ? { duration: 0 } : { type: "spring", visualDuration: duration * 0.7, bounce: 0, delay }}
          />
        )}
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  );
}

export function EmblemMark({ emblem, color, size = 18, className = "" }: { emblem: Emblem; color: string; size?: number; className?: string }) {
  const s = size;
  const common = { width: s, height: s, viewBox: "0 0 20 20", className, "aria-hidden": true } as const;
  switch (emblem) {
    case "ring":
      return (
        <svg {...common}>
          <circle cx="10" cy="10" r="7" fill="none" stroke={color} strokeWidth="3.4" />
        </svg>
      );
    case "dot":
      return (
        <svg {...common}>
          <circle cx="10" cy="10" r="8" fill={color} />
        </svg>
      );
    case "square":
      return (
        <svg {...common}>
          <rect x="2.5" y="2.5" width="15" height="15" fill={color} />
        </svg>
      );
    case "triangle":
      return (
        <svg {...common}>
          <path d="M10 2l8.5 15.5h-17z" fill={color} />
        </svg>
      );
    case "diamond":
      return (
        <svg {...common}>
          <path d="M10 1.5l8.5 8.5-8.5 8.5L1.5 10z" fill={color} />
        </svg>
      );
    case "plus":
      return (
        <svg {...common}>
          <path d="M7.5 2h5v5.5H18v5h-5.5V18h-5v-5.5H2v-5h5.5z" fill={color} />
        </svg>
      );
    case "bars":
      return (
        <svg {...common}>
          <rect x="2" y="3" width="16" height="3.4" fill={color} />
          <rect x="2" y="8.3" width="16" height="3.4" fill={color} />
          <rect x="2" y="13.6" width="16" height="3.4" fill={color} />
        </svg>
      );
    case "half":
      return (
        <svg {...common}>
          <circle cx="10" cy="10" r="7.5" fill="none" stroke={color} strokeWidth="2" />
          <path d="M10 2.5a7.5 7.5 0 010 15z" fill={color} />
        </svg>
      );
  }
}

export function DivisionGlyph({ div, size = 16, className = "" }: { div: Division; size?: number; className?: string }) {
  const c = div.color;
  const common = { width: size, height: size, viewBox: "0 0 20 20", className, "aria-hidden": true } as const;
  switch (div.id) {
    case "bronze":
      return (
        <svg {...common}>
          <rect x="2" y="8.2" width="16" height="3.6" fill={c} />
        </svg>
      );
    case "silver":
      return (
        <svg {...common}>
          <rect x="2" y="5.5" width="16" height="3.4" fill={c} />
          <rect x="2" y="11.1" width="16" height="3.4" fill={c} />
        </svg>
      );
    case "gold":
      return (
        <svg {...common}>
          <rect x="2" y="3" width="16" height="3.2" fill={c} />
          <rect x="2" y="8.4" width="16" height="3.2" fill={c} />
          <rect x="2" y="13.8" width="16" height="3.2" fill={c} />
        </svg>
      );
    case "platinum":
      return (
        <svg {...common}>
          <path d="M10 1.8l7.1 4.1v8.2L10 18.2l-7.1-4.1V5.9z" fill="none" stroke={c} strokeWidth="2.6" />
        </svg>
      );
    case "diamond":
      return (
        <svg {...common}>
          <path d="M10 1l9 9-9 9-9-9z" fill={c} />
          <path d="M10 5.5l4.5 4.5-4.5 4.5L5.5 10z" fill="rgba(255,255,255,.55)" />
        </svg>
      );
    case "elite":
      return (
        <svg {...common}>
          <circle cx="10" cy="10" r="7.2" fill="none" stroke={c} strokeWidth="3" />
          <circle cx="10" cy="10" r="2.4" fill={c} />
        </svg>
      );
  }
}

/** Rubber stamp — APPROVED / PASS / LIVE. */
export function Stamp({ text, color, rotate = -12, className = "", size = 1 }: { text: string; color: string; rotate?: number; className?: string; size?: number }) {
  return (
    <div
      className={`t-display inline-block ${className}`}
      style={{
        color,
        border: `${3 * size}px solid ${color}`,
        boxShadow: `inset 0 0 0 ${2 * size}px transparent, inset 0 0 0 ${4 * size}px ${color}`,
        padding: `${8 * size}px ${14 * size}px ${7 * size}px`,
        fontSize: 30 * size,
        transform: `rotate(${rotate}deg)`,
        letterSpacing: "0.02em",
        borderRadius: 4,
      }}
    >
      {text}
    </div>
  );
}

/** The SNOB CERTIFIED seal for 95+ — rotating hallmark. */
export function Seal({ label = "Icon", size = 150, color = "var(--midnight)", children }: { label?: string; size?: number; color?: string; children?: ReactNode }) {
  const reduce = useReducedMotion();
  const text = `SNOB CERTIFIED · ${label.toUpperCase()} · EVERYBODY'S A CRITIC · `;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <motion.svg
        viewBox="0 0 200 200"
        width={size}
        height={size}
        animate={reduce ? undefined : { rotate: 360 }}
        transition={{ repeat: Infinity, duration: 26, ease: "linear" }}
        aria-hidden
      >
        <defs>
          <path id="seal-path" d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0" />
        </defs>
        <circle cx="100" cy="100" r="97" fill="none" stroke={color} strokeWidth="3" />
        <circle cx="100" cy="100" r="62" fill="none" stroke={color} strokeWidth="1.5" />
        <text fill={color} style={{ fontFamily: "var(--font-mono)", fontSize: 13.2, letterSpacing: 2.6, fontWeight: 600 }}>
          <textPath href="#seal-path">{text}</textPath>
        </text>
      </motion.svg>
      <div className="absolute inset-0 grid place-items-center" style={{ color }}>
        {children}
      </div>
    </div>
  );
}
