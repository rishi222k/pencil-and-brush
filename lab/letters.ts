// Could the same eyes serve calligraphy? Two questions, on pretend letters written on a pretend page:
// 1. Do they see which stroke came first, and which way it was written?  2. How small a slip can they tell from a well-made letter?
// The letter shapes are stand-ins made up for this test. They are not from a trusted source and must never reach a lesson.
// Run: node --no-warnings lab/letters.ts [tune|test|marker|markertest]
import { fork } from "node:child_process"; import { writeFileSync } from "node:fs";
import { Eyes } from "../src/live/eyes.ts"; import { fit, lay, sample, sparse, widest } from "../src/live/follow.ts"; import type { Pt } from "../src/live/page.ts"; import { pose, redraw, rng, Sim, type Slip } from "./sim.ts";
const line = (...c: Pt[]) => { const p = sample([c], 0.02); p.push(c.at(-1)!); return p; }, arc = (x: number, y: number, rx: number, ry: number, a: number, b: number): Pt[] => Array.from({ length: 24 }, (_, i) => { const t = a + ((b - a) * i) / 23; return [x + Math.cos(t) * rx, y + Math.sin(t) * ry]; }), q = Math.PI / 2;
export const LETTERS: Record<string, Pt[][]> = {
  A: [line([0.5, 0], [0.1, 1]), line([0.5, 0], [0.9, 1]), line([0.26, 0.62], [0.74, 0.62])], E: [line([0.2, 0], [0.2, 1]), line([0.2, 0], [0.8, 0]), line([0.2, 0.5], [0.7, 0.5]), line([0.2, 1], [0.8, 1])],
  H: [line([0.15, 0], [0.15, 1]), line([0.85, 0], [0.85, 1]), line([0.15, 0.5], [0.85, 0.5])], K: [line([0.2, 0], [0.2, 1]), line([0.8, 0], [0.2, 0.55]), line([0.38, 0.4], [0.85, 1])],
  R: [line([0.2, 0], [0.2, 1]), line([0.2, 0], [0.5, 0], ...arc(0.5, 0.25, 0.28, 0.25, -q, q), [0.2, 0.5]), line([0.45, 0.5], [0.85, 1])],
  na: [line(...arc(0.22, 0.5, 0.1, 0.09, 0, 4 * q), [0.7, 0.5]), line([0.7, 0], [0.7, 1]), line([0.05, 0], [0.95, 0])], ta: [line([0.66, 0.38], [0.45, 0.38], ...arc(0.42, 0.62, 0.22, 0.24, -q, -3 * q)), line([0.66, 0], [0.66, 1]), line([0.05, 0], [0.95, 0])],
  ma: [line([0.25, 0], [0.25, 0.5], ...arc(0.18, 0.6, 0.09, 0.09, -0.6, 3.6 * q), [0.75, 0.62]), line([0.75, 0], [0.75, 1]), line([0.05, 0], [0.95, 0])],
};
const NAMES = Object.keys(LETTERS), SIZES = [300, 120], HOW = ["as shown", "other order", "one backwards"], OFFS = [0, 0.05, 0.08, 0.12], SEEDS = { tune: [0, 2], marker: [20, 21], test: [40, 42], markertest: [60, 61] } as const, marker = (process.argv[2] ?? "").startsWith("marker");
/** Well-made letters in the first run never passed 0.019, so more than this counts as a slip. Fixed before the scored run. */
const LIMIT = 0.022;
type Job = { test: "order"; name: string; size: number; how: string; seed: number } | { test: "exact"; name: string; size: number; off: number; seed: number };
function run(j: Job) {
  const book = LETTERS[j.name], r = rng(9000 + j.seed * 131 + NAMES.indexOf(j.name) * 17 + j.size), n = book.length; let order = book.map((_, i) => i), back = -1;
  if (j.test === "order" && j.how === "other order") do order = order.map((v) => [r(), v]).sort((a, b) => a[0] - b[0]).map((v) => v[1]); while (order.every((v, i) => v === i)); if (j.test === "order" && j.how === "one backwards") back = Math.floor(r() * n);
  const slip: Slip | undefined = j.test === "exact" && j.off ? { kind: r() < 0.5 ? "bulge" : "shift", path: Math.floor(r() * n), amount: j.off, at: 0.25 + r() * 0.5 } : undefined;
  const drawn = redraw(book, { size: j.size, angle: (r() - 0.5) * 0.1, at: [240 + (r() - 0.5) * 60, 330 + (r() - 0.5) * 120], wobble: 0.006 + r() * 0.006 }, r, slip), written = order.map((i) => (i === back ? [...drawn[i]].reverse() : drawn[i]));
  const sim = new Sim(written, { quad: pose(r), dark: marker ? 0.6 + r() * 0.2 : 0.2 + r() * 0.3, pen: marker ? 5 + r() * 2 : undefined, noise: 3 + r() * 3, light: r() * 0.4, seed: j.seed, speed: 60 + r() * 80, rest: 0.5 + r() * 0.5 }), eyes = new Eyes(), first = new Map<number, [Pt, number]>(); eyes.begin([], book, 0);
  for (let t = 0; t < sim.length; t += 0.2) { eyes.see(sim.frame(t), t); for (const p of eyes.fresh()) { const k = Math.floor(p[1] / 6) * 1000 + Math.floor(p[0] / 6); if (!first.has(k)) first.set(k, [p, t]); } }
  const all = sparse(eyes.mem!.lines()), pts = sample(book), f = fit(all, pts); if (!f) return { ...j, lost: true };
  const w = widest(eyes.fresh(), f, pts, pts), seen = [...first.values()], near = f.s * 0.05, when = book.map((p) => { const out: [number, number][] = []; sample([p]).forEach((b, i) => { const [x, y] = lay(f, b); let best = near, t = -1; for (const [c, at] of seen) { const d = Math.hypot(c[0] - x, c[1] - y); if (d < best) { best = d; t = at; } } if (t >= 0) out.push([i, t]); }); return out; });
  const mid = when.map((v) => v.map((x) => x[1]).sort((a, b) => a - b)[v.length >> 1] ?? 99), saw = mid.map((t, i) => [t, i]).sort((a, b) => a[0] - b[0]).map((v) => v[1]);
  // Which way: does ink further along the stroke turn up later? Too even to say counts as "can't tell".
  const way = when.map((v) => { const n = v.length || 1, mx = v.reduce((s, x) => s + x[0], 0) / n, my = v.reduce((s, x) => s + x[1], 0) / n; let a = 0, b = 0, c = 0; for (const [x, y] of v) { a += (x - mx) * (y - my); b += (x - mx) ** 2; c += (y - my) ** 2; } const k = a / Math.sqrt(b * c || 1); return Math.abs(k) < 0.5 ? 0 : Math.sign(k); });
  return { ...j, by: w?.by ?? 0, same: saw.every((v, i) => v === order[i]), strokes: way.map((v, i) => (v === 0 ? "unsure" : v === (i === back ? -1 : 1) ? "yes" : "no")) };
}
const set = (process.argv[2] ?? "tune") as keyof typeof SEEDS, jobs: Job[] = [];
for (const size of SIZES) for (const name of NAMES) for (let seed = SEEDS[set][0]; seed < SEEDS[set][1]; seed++) { for (const how of HOW) jobs.push({ test: "order", name, size, how, seed }); for (const off of OFFS) jobs.push({ test: "exact", name, size, off, seed: seed + 500 }); }
if (process.argv[3]) { const [a, b] = process.argv.slice(3).map(Number); for (let i = a; i < jobs.length; i += b) process.send!(run(jobs[i])); process.exit(0); }
const n = marker ? 4 : 8, all: any[] = [], t0 = performance.now(); // eslint-disable-line @typescript-eslint/no-explicit-any
await Promise.all(Array.from({ length: n }, (_, i) => new Promise((ok, no) => fork(import.meta.filename, [set, String(i), String(n)], { execArgv: ["--no-warnings"] }).on("message", (m) => all.push(m)).on("exit", (c) => (c ? no(new Error("worker failed")) : ok(0))))));
writeFileSync(`lab/out/letters-${set}.json`, JSON.stringify(all)); console.log(`${set}: ${all.length} letters in ${((performance.now() - t0) / 1000).toFixed(0)} s, lost ${all.filter((x) => x.lost).length}`);
for (const size of SIZES) { const o = all.filter((x) => x.test === "order" && x.size === size && !x.lost); console.log(`\nLetter about ${Math.round(size / 3.24)} mm tall on A5`);
  for (const how of HOW) { const l = o.filter((x) => x.how === how), s = l.flatMap((x) => x.strokes); console.log(`  ${how}: order seen as written ${l.filter((x) => x.same).length} of ${l.length} | direction of each stroke: right ${s.filter((x) => x === "yes").length}, other way ${s.filter((x) => x === "no").length}, can't tell ${s.filter((x) => x === "unsure").length}`); }
  const e = all.filter((x) => x.test === "exact" && x.size === size && !x.lost), good = e.filter((x) => x.off === 0).map((x) => x.by), top = Math.max(...good); console.log(`  well made: middle ${good.sort((a, b) => a - b)[good.length >> 1].toFixed(3)}, most ${top.toFixed(3)}, flagged ${good.filter((x) => x > LIMIT).length} of ${good.length}`); for (const off of OFFS.slice(1)) { const l = e.filter((x) => x.off === off); console.log(`  slip of ${Math.round(off * 100)}%: noticed ${l.filter((x) => x.by > LIMIT).length} of ${l.length}`); } }
