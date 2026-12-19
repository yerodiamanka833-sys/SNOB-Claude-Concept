import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { size?: number };
const base = (size = 22): SVGProps<SVGSVGElement> => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
});

export const IClose = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);
export const IBack = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M15 5l-7 7 7 7" />
  </svg>
);
export const IChevron = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M9 5l7 7-7 7" />
  </svg>
);
export const IDown = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M5 9l7 7 7-7" />
  </svg>
);
export const ICheck = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M4.5 12.5l5 5L19.5 7" />
  </svg>
);
export const IPlus = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);
export const IUndo = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M9 14L4 9l5-5" />
    <path d="M4 9h10.5a5.5 5.5 0 010 11H11" />
  </svg>
);
export const IShare = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M12 15V3M7.5 7.5L12 3l4.5 4.5" />
    <path d="M7 11H5.5A1.5 1.5 0 004 12.5v7A1.5 1.5 0 005.5 21h13a1.5 1.5 0 001.5-1.5v-7a1.5 1.5 0 00-1.5-1.5H17" />
  </svg>
);
export const IUpload = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <rect x="3.5" y="3.5" width="17" height="17" rx="1" />
    <path d="M3.5 16l5-5 4 4 3-3 5 5" />
    <circle cx="15.5" cy="8.5" r="1.5" />
  </svg>
);
export const ITimer = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <circle cx="12" cy="13.5" r="7.5" />
    <path d="M12 9.5v4l2.5 1.5M9.5 2.5h5" />
  </svg>
);
export const IFlip = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M4 9a8 8 0 0114-3l2 2M20 15a8 8 0 01-14 3l-2-2" />
    <path d="M20 4v4h-4M4 20v-4h4" />
  </svg>
);
export const IGear = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <circle cx="12" cy="12" r="3" />
    <path d="M12 2.5v3M12 18.5v3M4.2 6.2l2.1 2.1M17.7 15.7l2.1 2.1M2.5 12h3M18.5 12h3M4.2 17.8l2.1-2.1M17.7 8.3l2.1-2.1" />
  </svg>
);
export const ILink = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M10 14a4 4 0 005.66 0l3-3a4 4 0 00-5.66-5.66l-1 1" />
    <path d="M14 10a4 4 0 00-5.66 0l-3 3a4 4 0 005.66 5.66l1-1" />
  </svg>
);
export const IStar = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6-4.5-4.2 6.1-.7z" />
  </svg>
);
export const ILock = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <rect x="5" y="10.5" width="14" height="10" rx="1.5" />
    <path d="M8 10.5V7.5a4 4 0 018 0v3" />
  </svg>
);
export const IBookmark = ({ size, filled, ...p }: P & { filled?: boolean }) => (
  <svg {...base(size)} {...p} fill={filled ? "currentColor" : "none"}>
    <path d="M6.5 3.5h11v17l-5.5-4-5.5 4z" />
  </svg>
);
export const IGavel = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M14.5 3.5l6 6M12 6l6 6M13.2 4.8l-6.4 6.4 6 6 6.4-6.4M9.8 14.2L3.5 20.5" />
  </svg>
);
export const IDownload = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M12 3v12M7.5 10.5L12 15l4.5-4.5M4 20.5h16" />
  </svg>
);
export const ISound = ({ size, off, ...p }: P & { off?: boolean }) => (
  <svg {...base(size)} {...p}>
    <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
    {off ? <path d="M16 9.5l5 5M21 9.5l-5 5" /> : <path d="M16 9a4.5 4.5 0 010 6M18.5 6.5a8 8 0 010 11" />}
  </svg>
);
export const IPin = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M12 21s-6.5-6.2-6.5-11.2a6.5 6.5 0 0113 0C18.5 14.8 12 21 12 21z" />
    <circle cx="12" cy="9.8" r="2.3" />
  </svg>
);
export const IMirror = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <rect x="6" y="2.5" width="12" height="19" rx="6" />
    <path d="M9.5 7.5l3-3M9.5 11.5l6-6" />
  </svg>
);

/** Small filled movement triangles */
export const Up = ({ className = "" }: { className?: string }) => (
  <svg width="8" height="8" viewBox="0 0 8 8" className={className} aria-hidden>
    <path d="M4 1l3.5 5.5h-7z" fill="currentColor" />
  </svg>
);
export const Down = ({ className = "" }: { className?: string }) => (
  <svg width="8" height="8" viewBox="0 0 8 8" className={className} aria-hidden>
    <path d="M4 7L.5 1.5h7z" fill="currentColor" />
  </svg>
);
