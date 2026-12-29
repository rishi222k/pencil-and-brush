import { isLang, type Lang } from "./languages";
import { DRAWINGS, type Drawing } from "./lessons";
import { pencilsIn, type Pencil } from "./pencils";

/** What has been drawn, and on which days. Nothing in here is a mark: the app never scores a drawing. */
export type Progress = {
  /** When each drawing was last finished. */
  done: Record<string, { at: number }>;
  /** Days with a finished drawing, newest first, as YYYY-MM-DD. */
  days: string[];
  /** The pencils they have. Empty or left out means they didn't say. */
  pencils?: Pencil[];
  /** The language they picked. Left out until they pick one. */
  lang?: Lang;
  /** The other choices on the set-up screen, as they left them. Left out until they change one. */
  ways?: Ways;
  /** The drawing they are in the middle of, so that a reload or a wrong tap doesn't send them back to its first step. */
  open?: { id: string; step: number; at: number };
};
export type Ways = { /** Words in the language's own letters, not in English ones. */ own?: boolean; camera?: "environment" | "user"; coaching?: "quiet" | "balanced" | "intensive"; mic?: boolean };
/** Only what we know, so that an old or odd value never reaches the screen. */
function waysIn(v: unknown): Ways {
  const w = (v ?? {}) as Record<string, unknown>;
  return { ...(typeof w.own === "boolean" && { own: w.own }), ...((w.camera === "environment" || w.camera === "user") && { camera: w.camera }), ...((w.coaching === "quiet" || w.coaching === "balanced" || w.coaching === "intensive") && { coaching: w.coaching }), ...(typeof w.mic === "boolean" && { mic: w.mic }) };
}
export const fresh = (): Progress => ({ done: {}, days: [] });

export function finish(p: Progress, d: Drawing, now = new Date()): Progress {
  const today = dayOf(now); if (p.open?.id === d.id) p = { ...p, open: undefined };
  return { ...p, done: { ...p.done, [d.id]: { at: now.getTime() } }, days: p.days[0] === today ? p.days : [today, ...p.days].slice(0, 366) };
}

/** A page on the table is still the same drawing tomorrow, but not next week. The first step is as quick to start again. */
const WARM = 2 * 24 * 60 * 60 * 1000;
export function goingOn(p: Progress, now = Date.now()): { drawing: Drawing; step: number } | null {
  const o = p.open, d = o && DRAWINGS.find((x) => x.id === o.id);
  return o && d && o.step > 0 && o.step < d.stages.length && now - o.at < WARM ? { drawing: d, step: o.step } : null;
}
/** Where a drawing begins when they pick it: at the step they had got to, or else at its first. */
export const stepIn = (p: Progress, d: Drawing, now = Date.now()) => { const open = goingOn(p, now); return open?.drawing === d ? open.step : 0; };
/** What to offer next: the one after what they drew last, then the rest of that category, then anything not drawn yet. When everything is drawn, the one from longest ago comes back. */
export function pick(p: Progress): Drawing {
  const at = (d: Drawing) => p.done[d.id]?.at ?? 0, last = DRAWINGS.reduce<Drawing | null>((a, d) => (at(d) > (a ? at(a) : 0) ? d : a), null);
  const after = last ? [...DRAWINGS.slice(DRAWINGS.indexOf(last) + 1), ...DRAWINGS.filter((d) => d.category === last.category)] : [];
  return [...after, ...DRAWINGS].find((d) => !p.done[d.id]) ?? DRAWINGS.reduce((a, b) => (at(b) < at(a) ? b : a));
}

export const dayOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** Days in a row, still alive if today's drawing has not happened yet. Not shown for now. The days are still kept, so it can come back without anyone losing theirs. */
export function streak(days: string[], now = new Date()) {
  const d = new Date(now); let n = 0;
  if (days[0] !== dayOf(d)) d.setDate(d.getDate() - 1);
  while (days[n] === dayOf(d)) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

/** Reads what this device kept. Older versions also kept a rating, a level or a difficulty, which are left behind here. */
export function read(kept: string | null): Progress | null {
  try {
    const v = JSON.parse(kept ?? "null"); if (!v || typeof v.done !== "object" || !v.done || !Array.isArray(v.days)) return null;
    return { done: Object.fromEntries(Object.entries(v.done as Progress["done"]).filter(([, d]) => typeof d?.at === "number").map(([id, d]) => [id, { at: d.at }])), days: v.days, ...(pencilsIn(v.pencils).length && { pencils: pencilsIn(v.pencils) }), ...(isLang(v.lang) && { lang: v.lang }), ...(Object.keys(waysIn(v.ways)).length && { ways: waysIn(v.ways) }),
      ...(typeof v.open?.id === "string" && Number.isInteger(v.open.step) && typeof v.open.at === "number" && { open: { id: v.open.id, step: v.open.step, at: v.open.at } }) };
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
