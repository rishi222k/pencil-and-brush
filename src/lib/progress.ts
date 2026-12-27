import { DRAWINGS, type Drawing, type Kind } from "./lessons";
import { pencilsIn, type Pencil } from "./pencils";

/** How hard they want it. They choose, and can change it any time. The app never works it out from how they draw. */
export const DIFFICULTIES = ["easy", "medium", "hard"] as const satisfies Kind[];
export type Difficulty = (typeof DIFFICULTIES)[number];

/** What has been drawn, and on which days. Nothing in here is a mark: the app never scores a drawing. */
export type Progress = {
  /** When each drawing was last finished. */
  done: Record<string, { at: number }>;
  /** Days with a finished drawing, newest first, as YYYY-MM-DD. */
  days: string[];
  /** Easy until they choose. */
  difficulty?: Difficulty;
  /** The pencils they have. Empty or left out means they didn't say. */
  pencils?: Pencil[];
};
export const fresh = (): Progress => ({ done: {}, days: [] });

export function finish(p: Progress, d: Drawing, now = new Date()): Progress {
  const today = dayOf(now);
  return { ...p, done: { ...p.done, [d.id]: { at: now.getTime() } }, days: p.days[0] === today ? p.days : [today, ...p.days].slice(0, 366) };
}

const sketches = DRAWINGS.filter((d) => d.kind !== "basics");
/** What belongs to a difficulty. The warm-ups come first for someone who starts out. */
export const inside = (k: Difficulty) => DRAWINGS.filter((d) => d.kind === k || (k === "easy" && d.kind === "basics"));
/** The first one not made yet in the difficulty they chose, then any other. When everything is drawn, the one from longest ago comes back. */
export const pick = (p: Progress): Drawing => [...inside(p.difficulty ?? "easy"), ...sketches, ...DRAWINGS].find((d) => !p.done[d.id]) ?? DRAWINGS.reduce((a, b) => (p.done[b.id].at < p.done[a.id].at ? b : a));

export const dayOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** Days in a row, still alive if today's drawing has not happened yet. */
export function streak(days: string[], now = new Date()) {
  const d = new Date(now); let n = 0;
  if (days[0] !== dayOf(d)) d.setDate(d.getDate() - 1);
  while (days[n] === dayOf(d)) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

/** Reads what this device kept. Older versions also kept a rating and a level, which are left behind here. */
export function read(kept: string | null): Progress | null {
  try {
    const v = JSON.parse(kept ?? "null"); if (!v || typeof v.done !== "object" || !v.done || !Array.isArray(v.days)) return null;
    return { done: Object.fromEntries(Object.entries(v.done as Progress["done"]).filter(([, d]) => typeof d?.at === "number").map(([id, d]) => [id, { at: d.at }])), days: v.days, ...(DIFFICULTIES.includes(v.difficulty) && { difficulty: v.difficulty }), ...(pencilsIn(v.pencils).length && { pencils: pencilsIn(v.pencils) }) };
  } catch { return null; }
}
/** Progress lives on this device only. */
const KEY = "pencil-and-brush.progress.v1", listeners = new Set<() => void>();
let raw: string | null | undefined, value: Progress | null = null;
export const store = {
  subscribe: (f: () => void) => { listeners.add(f); addEventListener("storage", f); return () => { listeners.delete(f); removeEventListener("storage", f); }; },
  get: (): Progress | null => {
    let now: string | null; try { now = localStorage.getItem(KEY); } catch { return value; }
    if (now !== raw) { raw = now; value = read(now); }
    return value;
  },
  set: (p: Progress) => { const s = JSON.stringify(p); value = p; try { localStorage.setItem(KEY, s); raw = s; } catch { /* private browsing: keep it for this visit */ } listeners.forEach((f) => f()); },
};
