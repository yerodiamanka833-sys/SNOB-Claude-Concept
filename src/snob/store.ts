"use client";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Intensity } from "./data/critic";
import type { Fit } from "./data/fits";
import { SEED_GROUPS, JOINABLE, ME_ID, type Group, type Emblem } from "./data/world";

export type Vote = "yes" | "no" | "ovation";

export type Submission = {
  fitId: string;
  score: number;
  intensity: Intensity;
  prediction: number;
  committedAt: number;
  userFit?: Fit;
  /** On a verdict the jury's score becomes the official `score`; `originalScore` keeps the critic's. */
  appeal?: { status: "pending" | "done"; startedAt: number; humanScore: number; originalScore?: number };
};

export type Tab = "today" | "ranks" | "judge" | "you";

type State = {
  onboarded: boolean;
  name: string;
  handle: string;
  city: string;
  criticDefault: Intensity;
  theme: "system" | "light" | "dark";
  sound: boolean;
  submission: Submission | null;
  votes: Record<string, Vote>;
  voteOrder: string[];
  createdGroups: Group[];
  joinedGroupIds: string[];
  activeGroupId: string;
  respects: Record<string, boolean>;
  saved: string[];
  watch: string[];
  recapSeen: boolean;
  tab: Tab;
};

type Actions = {
  set: (p: Partial<State>) => void;
  submit: (s: Omit<Submission, "committedAt">) => void;
  startAppeal: (humanScore: number) => void;
  resolveAppeal: () => void;
  vote: (deckId: string, v: Vote) => void;
  undo: () => string | null;
  resetBallot: () => void;
  createGroup: (g: { name: string; color: string; emblem: Emblem; tagline?: string }) => string;
  setMembers: (groupId: string, members: string[]) => void;
  joinWithCode: (code: string) => Group | null;
  leaveGroup: (id: string) => void;
  toggleRespect: (postId: string) => void;
  toggleSave: (fitId: string) => void;
  toggleWatch: (pid: string) => void;
  resetDemo: () => void;
  resetToday: () => void;
};

const initial: State = {
  onboarded: false,
  name: "Yero",
  handle: "yero",
  city: "Chicago",
  criticDefault: "honest",
  theme: "system",
  sound: true,
  submission: null,
  votes: {},
  voteOrder: [],
  createdGroups: [],
  joinedGroupIds: SEED_GROUPS.map((g) => g.id),
  activeGroupId: "g-chat",
  respects: {},
  saved: [],
  watch: ["c0", "c3"],
  recapSeen: false,
  tab: "today",
};

const safeStorage = createJSONStorage(() => {
  try {
    const k = "__snob_t";
    window.localStorage.setItem(k, "1");
    window.localStorage.removeItem(k);
    return window.localStorage;
  } catch {
    const mem: Record<string, string> = {};
    return {
      getItem: (k: string) => mem[k] ?? null,
      setItem: (k: string, v: string) => void (mem[k] = v),
      removeItem: (k: string) => void delete mem[k],
    };
  }
});

export const useSnob = create<State & Actions>()(
  persist(
    (set, get) => ({
      ...initial,
      set: (p) => set(p),
      submit: (s) => set({ submission: { ...s, committedAt: Date.now() } }),
      startAppeal: (humanScore) => {
        const sub = get().submission;
        if (!sub) return;
        set({ submission: { ...sub, appeal: { status: "pending", startedAt: Date.now(), humanScore } } });
      },
      resolveAppeal: () => {
        const sub = get().submission;
        if (!sub?.appeal) return;
        if (sub.appeal.status === "done") return;
        set({ submission: { ...sub, score: sub.appeal.humanScore, appeal: { ...sub.appeal, status: "done", originalScore: sub.score } } });
      },
      vote: (deckId, v) => {
        const { votes, voteOrder } = get();
        if (votes[deckId]) return;
        set({ votes: { ...votes, [deckId]: v }, voteOrder: [...voteOrder, deckId] });
      },
      undo: () => {
        const { votes, voteOrder } = get();
        const last = voteOrder[voteOrder.length - 1];
        if (!last) return null;
        const nv = { ...votes };
        delete nv[last];
        set({ votes: nv, voteOrder: voteOrder.slice(0, -1) });
        return last;
      },
      resetBallot: () => set({ votes: {}, voteOrder: [] }),
      createGroup: ({ name, color, emblem, tagline }) => {
        const id = "g-" + Date.now().toString(36);
        const code = (name.replace(/[^a-z]/gi, "").toUpperCase().slice(0, 4) + Math.random().toString(36).slice(2, 4).toUpperCase()).padEnd(6, "X");
        const g: Group = { id, name, color, emblem, tagline, members: [ME_ID], code, champions: [], records: [], created: true };
        set({ createdGroups: [...get().createdGroups, g], joinedGroupIds: [...get().joinedGroupIds, id], activeGroupId: id });
        return id;
      },
      setMembers: (groupId, members) =>
        set({ createdGroups: get().createdGroups.map((g) => (g.id === groupId ? { ...g, members } : g)) }),
      joinWithCode: (code) => {
        const c = code.trim().toUpperCase();
        const existing = [...SEED_GROUPS, ...get().createdGroups].find((g) => g.code === c);
        if (existing) {
          if (!get().joinedGroupIds.includes(existing.id)) set({ joinedGroupIds: [...get().joinedGroupIds, existing.id] });
          set({ activeGroupId: existing.id });
          return existing;
        }
        const j = JOINABLE[c];
        if (!j) return null;
        const g: Group = { ...j, id: "g-join-" + c.toLowerCase(), members: [ME_ID, ...j.members], created: true };
        if (!get().createdGroups.find((x) => x.id === g.id)) set({ createdGroups: [...get().createdGroups, g] });
        set({ joinedGroupIds: Array.from(new Set([...get().joinedGroupIds, g.id])), activeGroupId: g.id });
        return g;
      },
      leaveGroup: (id) => {
        const ids = get().joinedGroupIds.filter((x) => x !== id);
        set({ joinedGroupIds: ids, activeGroupId: ids[0] ?? "g-chat" });
      },
      toggleRespect: (postId) => set({ respects: { ...get().respects, [postId]: !get().respects[postId] } }),
      toggleSave: (fitId) => {
        const s = get().saved;
        set({ saved: s.includes(fitId) ? s.filter((x) => x !== fitId) : [...s, fitId] });
      },
      toggleWatch: (pid) => {
        const w = get().watch;
        set({ watch: w.includes(pid) ? w.filter((x) => x !== pid) : [...w, pid] });
      },
      resetDemo: () => set({ ...initial, onboarded: false }),
      resetToday: () => set({ submission: null }),
    }),
    {
      name: "snob-v1",
      storage: safeStorage,
      partialize: (s) => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { tab, ...rest } = s;
        return Object.fromEntries(Object.entries(rest).filter(([, v]) => typeof v !== "function")) as Partial<State>;
      },
    },
  ),
);
