import type { Pt } from "./page.ts";

/** Lays the book's lines over the learner's own: any size, any place, any small turn. Book points run from 0 to 1. */
export type Fit = { s: number; c: number; n: number; x: number; y: number; cost: number };
export const lay = (f: Fit, [x, y]: Pt): Pt => [f.s * (f.c * x - f.n * y) + f.x, f.s * (f.n * x + f.c * y) + f.y];

/** Evenly spaced points along the book's lines. */
export function sample(paths: Pt[][], gap = 0.014) {
  const out: Pt[] = [];
  for (const p of paths) { let left = 0; for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (; left < l; left += gap) out.push([a[0] + ((b[0] - a[0]) * left) / l, a[1] + ((b[1] - a[1]) * left) / l]); left -= l; } }
  return out;
}
/** One point per small cell, so a thick line counts once. */
export function sparse(pts: Pt[], cell = 6) {
  const m = new Map<number, [number, number, number]>();
  for (const [x, y] of pts) { const k = Math.floor(y / cell) * 1000 + Math.floor(x / cell), v = m.get(k); if (v) { v[0] += x; v[1] += y; v[2]++; } else m.set(k, [x, y, 1]); }
  return [...m.values()].map(([x, y, n]) => [x / n, y / n] as Pt);
}
const nearest = (p: Pt, set: Pt[]) => { let b = 1e9, at = 0; for (let i = 0; i < set.length; i++) { const d = (set[i][0] - p[0]) ** 2 + (set[i][1] - p[1]) ** 2; if (d < b) { b = d; at = i; } } return [at, Math.sqrt(b)] as const; };
const box = (p: Pt[]) => { const x = p.map((q) => q[0]), y = p.map((q) => q[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; };

/** Finds where the book's lines sit on the page. `book` is matched both ways, so nothing can shrink to fit. */
export function fit(page: Pt[], book: Pt[], from?: Fit): Fit | null {
  if (page.length < 6 || book.length < 6) return null;
  const pb = box(page), bb = box(book), size = Math.hypot(pb[2] - pb[0], pb[3] - pb[1]), k = size / Math.hypot(bb[2] - bb[0], bb[3] - bb[1]);
  const starts: Fit[] = from ? [from] : [-0.2, 0, 0.2].flatMap((a) => [0.85, 1, 1.18].map((z) => { const s = k * z, c = Math.cos(a), n = Math.sin(a), mx = (bb[0] + bb[2]) / 2, my = (bb[1] + bb[3]) / 2; return { s, c, n, x: (pb[0] + pb[2]) / 2 - s * (c * mx - n * my), y: (pb[1] + pb[3]) / 2 - s * (n * mx + c * my), cost: 0 }; }));
  let best: Fit | null = null;
  const run = (f: Fit, rounds: number, wide: number) => {
    for (let r = 0; r < rounds; r++) {
      const reach = Math.max(size * 0.03, size * wide * (1 - r / rounds)), on = book.map((q) => lay(f, q)); let W = 0, ax = 0, ay = 0, bx = 0, by = 0, cost = 0; const pairs: [Pt, Pt, number][] = [];
      const add = (a: Pt, b: Pt, d: number, weigh: number) => { const w = weigh / (1 + (d / reach) ** 2); pairs.push([a, b, w]); W += w; ax += a[0] * w; ay += a[1] * w; bx += b[0] * w; by += b[1] * w; cost += Math.min(d, size * 0.15) * weigh; };
      for (const p of page) { const [i, d] = nearest(p, on); add(book[i], p, d, 1 / page.length); }
      on.forEach((q, i) => { const [j, d] = nearest(q, page); add(book[i], page[j], d, 1 / book.length); });
      ax /= W; ay /= W; bx /= W; by /= W; let sc = 0, ss = 0, v = 0; for (const [a, b, w] of pairs) { const u = a[0] - ax, t = a[1] - ay, p = b[0] - bx, q = b[1] - by; sc += w * (u * p + t * q); ss += w * (u * q - t * p); v += w * (u * u + t * t); }
      const s = Math.hypot(sc, ss) / v, th = Math.atan2(ss, sc), c = Math.cos(th), n = Math.sin(th); f = { s, c, n, x: bx - s * (c * ax - n * ay), y: by - s * (n * ax + c * ay), cost: cost / 2 / size };
    }
    return f;
  };
  for (const s of starts) { const f = run(s, from ? 8 : 6, 0.12); if (!best || f.cost < best.cost) best = f; }
  return best && !from ? run(best, 8, 0.07) : best;
}

export type Gap = {
  /** How far off, as a share of the size of these lines. */
  by: number;
  /** Where on the page, and which way the book's line lies from there. */
  at: Pt; toward: Pt;
};
/** Where the learner's new lines part most from the book, averaged over a short stretch so one wobble never counts. */
export function widest(fresh: Pt[], f: Fit, book: Pt[], part: Pt[]): Gap | null {
  if (fresh.length < 5) return null;
  const on = book.map((q) => lay(f, q)), b = box(part.map((q) => lay(f, q))), size = Math.max(40, Math.sqrt(Math.max(1, (b[2] - b[0]) * (b[3] - b[1]))), Math.hypot(b[2] - b[0], b[3] - b[1]) * 0.55), off = fresh.map((p) => { const [i] = nearest(p, on); return [on[i][0] - p[0], on[i][1] - p[1]] as Pt; });
  let best: Gap | null = null;
  fresh.forEach((p) => { let x = 0, y = 0, n = 0; fresh.forEach((q, j) => { if (Math.hypot(q[0] - p[0], q[1] - p[1]) < Math.max(14, size * 0.12)) { x += off[j][0]; y += off[j][1]; n++; } }); if (n < 3) return; x /= n; y /= n; const by = Math.hypot(x, y) / size; if (!best || by > best.by) best = { by, at: p, toward: [x, y] }; });
  return best;
}
/** Which of the book's new lines are already on the page: this is how the picture can fill in as you draw. */
export const covered = (page: Pt[], f: Fit, part: Pt[], reach = 0.05) => { const r = f.s * reach * 0.55; return part.map((q) => nearest(lay(f, q), page)[1] < r); };
