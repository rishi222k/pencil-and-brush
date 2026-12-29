import type { Drawing } from "./lessons";
import { stripOf } from "./picture";

/** One part of a step, the way a hand would draw it. Made by scripts/guides.py. `w` is how wide a strip of the drawing each line uncovers. Everything is from 0 to 1000 across the picture. */
export type Part = { w: number; shade?: true; lines: number[][] };
/** Pixels across the large pictures. */
export const SIZE = 1100;
const kept = new Map<string, Promise<unknown>>();
/** Loads something once. If it fails, the next try loads it again. */
function once<T>(src: string, load: () => Promise<T>) { let p = kept.get(src) as Promise<T> | undefined; if (!p) { p = load(); p.catch(() => kept.delete(src)); kept.set(src, p); } return p; }
export const strokesOf = (d: Drawing) => once(`/guides/${d.id}.json`, async () => { const r = await fetch(`/guides/${d.id}.json`); if (!r.ok) throw new Error("no strokes"); return (await r.json()) as Part[][]; });
/** The whole drawing after a step, large enough to look at closely. */
export const largeOf = (d: Drawing, step: number) => { const src = `/lessons/large/${d.id}-${step + 1}.webp`; return once(src, async () => { const im = new Image(); im.fetchPriority = "high"; /* on a slow line this is what they wait for */ im.src = src; await im.decode(); return im; }); };
/** If the large picture will not load, its small copy still shows the right step. */
export const pictureOf = (d: Drawing, step: number): Promise<CanvasImageSource> => largeOf(d, step).catch(() => largeOf(d, step)).catch(() => once(`${stripOf(d)}#${step}`, async () => {
  const im = new Image(); im.src = stripOf(d); await im.decode(); const c = document.createElement("canvas"), w = im.width / d.stages.length; c.width = c.height = w; c.getContext("2d")!.drawImage(im, w * step, 0, w, w, 0, 0, w, w); return c;
}));

/** One line of a part, and how far along the whole part it begins. */
type Run = { from: number; long: number; pts: [number, number][]; at: number[] };
/** Turns a part into runs that can be drawn up to any distance. */
export function runsOf(p: Part) {
  let all = 0; const runs: Run[] = p.lines.map((l) => {
    const pts: [number, number][] = [], at = [0]; for (let i = 0; i < l.length; i += 2) pts.push([l[i], l[i + 1]]);
    for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const run = { from: all, long: at.at(-1)!, pts, at }; all += run.long; return run;
  });
  return { runs, all };
}
/** Milliseconds for a part: slow enough to follow, and never long enough to wait for. */
export const timeFor = (all: number) => Math.min(3400, Math.max(900, all / 1.05));
/** Every piece of line drawn between two distances along the part. */
export function drawn(runs: Run[], since: number, to: number) {
  const pieces: [number, number][][] = [];
  for (const r of runs) {
    const a = Math.max(0, since - r.from), b = Math.min(r.long, to - r.from); if (b < 0 || a > r.long) continue;
    const spot = (d: number): [number, number] => { let i = 1; while (i < r.at.length - 1 && r.at[i] < d) i++; const k = (d - r.at[i - 1]) / (r.at[i] - r.at[i - 1] || 1), [x0, y0] = r.pts[i - 1], [x1, y1] = r.pts[i]; return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k]; };
    pieces.push([spot(a), ...r.pts.filter((_, i) => r.at[i] > a && r.at[i] < b), spot(b)]);
  }
  return pieces;
}
