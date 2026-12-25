import { BOOK, type Drawing, type Level } from "./lessons";

export type Progress = {
  rating: number;
  /** The level the learner said they were at. It and everything below it start open. */
  start: Level;
  /** For each finished drawing: when, and how many of its steps were right at the first look. */
  done: Record<string, { at: number; first: number }>;
  last: string | null;
  /** Days with a finished drawing, newest first, as YYYY-MM-DD. */
  days: string[];
};
/** How each step ended: right at the first look, right after a fix, or moved on without the teacher agreeing. */
export type StepEnd = "first" | "fixed" | "moved";
export type Result = { delta: number; rating: number; first: number; steps: number; opened: Level | null };

export const LEVELS = [{ name: "First lines", from: 400 }, { name: "Getting there", from: 700 }, { name: "Feeling brave", from: 1000 }] as const;
/** Finish this many drawings in a level and the next one opens. */
export const TO_OPEN = 3;
const WORTH: Record<StepEnd, number> = { first: 1, fixed: 0.85, moved: 0.6 };

export const fresh = (start: Level = 0): Progress => ({ rating: LEVELS[start].from, start, done: {}, last: null, days: [] });
export const inLevel = (l: Level) => BOOK.filter((d) => d.level === l);
export const doneIn = (p: Progress, l: Level) => inLevel(l).filter((d) => p.done[d.id]).length;
export const isOpen = (p: Progress, l: Level): boolean => l <= p.start || doneIn(p, (l - 1) as Level) >= TO_OPEN;

/** The highest level that is open. */
export const levelNow = (p: Progress): Level => (isOpen(p, 2) ? 2 : isOpen(p, 1) ? 1 : 0);

/** The chance of a clean drawing, as in chess ratings: even odds when the learner and the drawing have the same number. */
export const expected = (rating: number, drawing: number) => 1 / (1 + 10 ** ((drawing - rating) / 400));

/** Harder drawings and cleaner steps earn more. Fixing a line is how drawing is learnt, so finishing never costs points. */
export function finish(p: Progress, d: Drawing, steps: StepEnd[], now = new Date()): { progress: Progress; result: Result } {
  const score = steps.reduce((n, s) => n + WORTH[s], 0) / Math.max(1, steps.length), first = steps.filter((s) => s === "first").length;
  const earned = Math.max(8, Math.round(120 * (score - expected(p.rating, d.rating)))), before = p.done[d.id];
  const today = dayOf(now), next: Progress = {
    ...p, rating: p.rating + (before ? Math.max(2, Math.round(earned / 4)) : earned), last: d.id,
    done: { ...p.done, [d.id]: { at: now.getTime(), first: Math.max(first, before?.first ?? 0) } },
    days: p.days[0] === today ? p.days : [today, ...p.days].slice(0, 366),
  };
  const opened = ([1, 2] as const).find((l) => !isOpen(p, l) && isOpen(next, l)) ?? null;
  if (opened) next.rating = Math.max(next.rating, LEVELS[opened].from);
  return { progress: next, result: { delta: next.rating - p.rating, rating: next.rating, first, steps: steps.length, opened } };
}

/** The next drawing sits just above the learner's rating. When everything is drawn, the least clean one comes back. */
export function pick(p: Progress): Drawing {
  const open = BOOK.filter((d) => isOpen(p, d.level)), left = open.filter((d) => !p.done[d.id]), far = (d: Drawing) => Math.abs(d.rating - (p.rating + 30));
  if (left.length) return left.reduce((a, b) => (far(b) < far(a) ? b : a));
  const clean = (d: Drawing) => p.done[d.id].first / d.stages.length;
  return open.filter((d) => d.id !== p.last).reduce((a, b) => (clean(b) < clean(a) ? b : a));
}

export const dayOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** Days in a row, still alive if today's drawing has not happened yet. */
export function streak(days: string[], now = new Date()) {
  const d = new Date(now); let n = 0;
  if (days[0] !== dayOf(d)) d.setDate(d.getDate() - 1);
  while (days[n] === dayOf(d)) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

/** Progress lives on this device only. */
const KEY = "pencil-and-brush.progress.v1", listeners = new Set<() => void>();
let raw: string | null | undefined, value: Progress | null = null;
export const store = {
  subscribe: (f: () => void) => { listeners.add(f); addEventListener("storage", f); return () => { listeners.delete(f); removeEventListener("storage", f); }; },
  get: (): Progress | null => {
    let now: string | null; try { now = localStorage.getItem(KEY); } catch { return value; }
    if (now === raw) return value;
    raw = now;
    try { const v = JSON.parse(now ?? "null"); value = v && typeof v.rating === "number" && [0, 1, 2].includes(v.start) && v.done && Array.isArray(v.days) ? v : null; } catch { value = null; }
    return value;
  },
  set: (p: Progress) => { const s = JSON.stringify(p); value = p; try { localStorage.setItem(KEY, s); raw = s; } catch { /* private browsing: keep it for this visit */ } listeners.forEach((f) => f()); },
};
