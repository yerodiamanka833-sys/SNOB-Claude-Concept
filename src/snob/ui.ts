"use client";
import { create } from "zustand";

export type FitCtx = {
  fitId: string;
  score: number;
  personId: string;
  date: string;
  approval?: number;
  intensity?: "supportive" | "honest" | "ruthless";
  /** same seed/variant the feed used, so the full review repeats the headline the user just read */
  seed?: string;
  variant?: number;
};

type UI = {
  capture: boolean;
  recap: boolean;
  settings: boolean;
  share: boolean;
  createGroup: boolean;
  joinGroup: boolean;
  appeal: boolean;
  fit: FitCtx | null;
  h2h: string | null;
  result: boolean;
  open: (k: keyof Omit<UI, "open" | "close" | "fit" | "h2h" | "showFit" | "showH2H">) => void;
  close: (k: keyof Omit<UI, "open" | "close" | "showFit" | "showH2H">) => void;
  showFit: (f: FitCtx | null) => void;
  showH2H: (pid: string | null) => void;
};

export const useUI = create<UI>()((set) => ({
  capture: false,
  recap: false,
  settings: false,
  share: false,
  createGroup: false,
  joinGroup: false,
  appeal: false,
  fit: null,
  h2h: null,
  result: false,
  open: (k) => set({ [k]: true } as Partial<UI>),
  close: (k) => set({ [k]: k === "fit" || k === "h2h" ? null : false } as Partial<UI>),
  showFit: (f) => set({ fit: f }),
  showH2H: (pid) => set({ h2h: pid }),
}));
