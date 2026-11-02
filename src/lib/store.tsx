import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

export type Level = "A1" | "A2" | "B1";
export const LEVELS: Level[] = ["A1", "A2", "B1"];

export type ProgressState = {
  name: string;
  level: Level;
  xp: number;
  streak: number;
  lastActive: string | null;
  dailyGoal: number;
  completed: Record<string, string[]>; // moduleId -> item ids
  challengesDone: Record<string, string[]>; // date -> challenge ids
  lastModule: string | null;
  speechRate: number;
};

const DEFAULT: ProgressState = {
  name: "Lernende",
  level: "A1",
  xp: 0,
  streak: 0,
  lastActive: null,
  dailyGoal: 50,
  completed: {},
  challengesDone: {},
  lastModule: null,
  speechRate: 0.9,
};

const KEY = "deutschmeister:v1";
export const today = () => new Date().toISOString().slice(0, 10);

/** Storage adapter — replace with a database-backed adapter later. */
const storage = {
  load(): ProgressState {
    try { return { ...DEFAULT, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { return DEFAULT; }
  },
  save(s: ProgressState) { localStorage.setItem(KEY, JSON.stringify(s)); },
};

export function applyStreak(s: ProgressState, day: string): ProgressState {
  if (s.lastActive === day) return s;
  const y = new Date(day); y.setDate(y.getDate() - 1);
  const yesterday = y.toISOString().slice(0, 10);
  return { ...s, streak: s.lastActive === yesterday ? s.streak + 1 : 1, lastActive: day };
}

type Ctx = {
  state: ProgressState;
  update: (p: Partial<ProgressState>) => void;
  addXp: (n: number) => void;
  complete: (module: string, item: string, xp?: number) => void;
  isDone: (module: string, item: string) => boolean;
  doChallenge: (id: string, xp: number) => void;
  visit: (module: string) => void;
  reset: () => void;
};
const C = createContext<Ctx | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ProgressState>(DEFAULT);
  const [ready, setReady] = useState(false);
  useEffect(() => { setState(storage.load()); setReady(true); }, []);
  useEffect(() => { if (ready) storage.save(state); }, [state, ready]);

  const update = useCallback((p: Partial<ProgressState>) => setState((s) => ({ ...s, ...p })), []);
  const addXp = useCallback((n: number) => setState((s) => applyStreak({ ...s, xp: s.xp + n }, today())), []);
  const complete = useCallback((m: string, item: string, xp = 10) =>
    setState((s) => {
      const key = `${s.level}:${m}`;
      const list = s.completed[key] || [];
      if (list.includes(item)) return s;
      return applyStreak({ ...s, xp: s.xp + xp, completed: { ...s.completed, [key]: [...list, item] } }, today());
    }), []);
  const isDone = (m: string, item: string) => (state.completed[`${state.level}:${m}`] || []).includes(item);
  const doChallenge = useCallback((id: string, xp: number) =>
    setState((s) => {
      const d = today(); const list = s.challengesDone[d] || [];
      if (list.includes(id)) return s;
      return applyStreak({ ...s, xp: s.xp + xp, challengesDone: { ...s.challengesDone, [d]: [...list, id] } }, d);
    }), []);
  const visit = useCallback((m: string) => setState((s) => (s.lastModule === m ? s : { ...s, lastModule: m })), []);
  const reset = useCallback(() => setState(DEFAULT), []);

  return <C.Provider value={{ state, update, addXp, complete, isDone, doChallenge, visit, reset }}>{children}</C.Provider>;
}

export function useProgress() {
  const c = useContext(C);
  if (!c) throw new Error("useProgress outside provider");
  return c;
}
