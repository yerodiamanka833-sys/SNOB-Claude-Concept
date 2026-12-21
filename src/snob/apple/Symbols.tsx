/**
 * Symbols in the SF Symbols manner: rounded joins, optical weight that matches
 * the system text beside them, and a filled variant for selected states.
 */
import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { size?: number; filled?: boolean };
const base = (size = 24, filled = false): SVGProps<SVGSVGElement> => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: filled ? "currentColor" : "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
});

/** Today: a day on the calendar */
export const SToday = ({ size, filled, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <rect x="3.5" y="5" width="17" height="15.5" rx="4" fill={filled ? "currentColor" : "none"} />
    <path d="M3.5 10h17" stroke={filled ? "var(--sym-cut, #fff)" : "currentColor"} />
    <path d="M8 3v3.5M16 3v3.5" />
    {filled ? <circle cx="12" cy="15" r="1.9" fill="var(--sym-cut, #fff)" stroke="none" /> : <circle cx="12" cy="15" r="1.4" fill="currentColor" stroke="none" />}
  </svg>
);

/** Ranks: podium */
export const SRanks = ({ size, filled, ...p }: P) => (
  <svg {...base(size, filled)} {...p}>
    <path d="M9 9.5h6V20H9z" />
    <path d="M3.5 13.5H9V20H3.5z" />
    <path d="M15 15.5h5.5V20H15z" />
    <path d="M12 3.2l.9 1.8 2 .3-1.45 1.4.35 2-1.8-.95-1.8.95.35-2L9.1 5.3l2-.3z" fill="currentColor" strokeWidth="1" />
  </svg>
);

/** Judge: a stack of cards */
export const SJudge = ({ size, filled, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <rect x="6" y="6.5" width="12" height="14.5" rx="2.8" fill={filled ? "currentColor" : "none"} />
    <path d="M8.5 3.8h7" />
    <path d="M7.2 3.8" />
    <path d="M4.5 9.5v8M19.5 9.5v8" opacity=".55" />
  </svg>
);

/** You: person in a circle */
export const SYou = ({ size, filled, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <circle cx="12" cy="12" r="9" fill={filled ? "currentColor" : "none"} />
    <circle cx="12" cy="10" r="3.1" fill={filled ? "var(--sym-cut, #fff)" : "none"} stroke={filled ? "none" : "currentColor"} />
    <path d="M6.4 18.2c1.3-2.1 3.3-3.2 5.6-3.2s4.3 1.1 5.6 3.2" stroke={filled ? "var(--sym-cut, #fff)" : "currentColor"} />
  </svg>
);

export const SCamera = ({ size, filled, ...p }: P) => (
  <svg {...base(size, filled)} {...p}>
    <path d="M4 8.5A2.5 2.5 0 016.5 6h1.6l1.3-2h5.2l1.3 2h1.6A2.5 2.5 0 0120 8.5v8a2.5 2.5 0 01-2.5 2.5h-11A2.5 2.5 0 014 16.5z" />
    <circle cx="12" cy="12.4" r="3.4" fill="none" stroke={filled ? "var(--sym-cut, #fff)" : "currentColor"} />
  </svg>
);

export const SGear = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.6 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.6-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z" />
  </svg>
);

export const SEllipsis = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <circle cx="6" cy="12" r="1.5" fill="currentColor" stroke="none" />
    <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
    <circle cx="18" cy="12" r="1.5" fill="currentColor" stroke="none" />
  </svg>
);

export const SXmark = ({ size, ...p }: P) => (
  <svg {...base(size)} strokeWidth={2.2} {...p}>
    <path d="M7 7l10 10M17 7L7 17" />
  </svg>
);

export const SCheck = ({ size, ...p }: P) => (
  <svg {...base(size)} strokeWidth={2.4} {...p}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

export const SStar = ({ size, filled, ...p }: P) => (
  <svg {...base(size, filled)} {...p}>
    <path d="M12 3.6l2.5 5.1 5.6.8-4 4 .9 5.6-5-2.7-5 2.7.9-5.6-4-4 5.6-.8z" />
  </svg>
);

export const SUndo = ({ size, ...p }: P) => (
  <svg {...base(size)} strokeWidth={2} {...p}>
    <path d="M9 7L4.5 11.5 9 16" />
    <path d="M5 11.5h9.5a5 5 0 010 10H12" />
  </svg>
);

export const SChevronRight = ({ size, ...p }: P) => (
  <svg {...base(size)} strokeWidth={2.2} {...p}>
    <path d="M9.5 5.5L16 12l-6.5 6.5" />
  </svg>
);

export const SChevronLeft = ({ size, ...p }: P) => (
  <svg {...base(size)} strokeWidth={2.2} {...p}>
    <path d="M14.5 5.5L8 12l6.5 6.5" />
  </svg>
);

export const SShare = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M12 3.5v11M8 7.5l4-4 4 4" />
    <path d="M7.5 10.5H6.5A2 2 0 004.5 12.5v6a2 2 0 002 2h11a2 2 0 002-2v-6a2 2 0 00-2-2h-1" />
  </svg>
);

export const SPlus = ({ size, ...p }: P) => (
  <svg {...base(size)} strokeWidth={2.2} {...p}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);

export const SFlame = ({ size, filled, ...p }: P) => (
  <svg {...base(size, filled)} {...p}>
    <path d="M12 21c3.6 0 6-2.5 6-5.8 0-3.4-2.6-5.4-3.6-8.7-.4 1.9-1.4 3-2.5 3.6.2-2.6-.9-5.1-3.2-6.6.3 3.2-1.9 5.2-2.7 7.3A6.6 6.6 0 006 15.2C6 18.5 8.4 21 12 21z" />
  </svg>
);
