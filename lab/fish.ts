// The whole Fish, step by step, on pretend pages: does each step get noticed as done, does a good one stay unbothered,
// and does it work out by itself which way up the page is? Run: node lab/fish.ts
import { fork } from "node:child_process";
import { readFileSync } from "node:fs";
import { Eyes, type Turn } from "../src/live/eyes.ts";
import type { Pt, Quad } from "../src/live/page.ts";
import { pose, redraw, rng, Sim, type Slip } from "./sim.ts";
const L = JSON.parse(readFileSync("lab/out/lines.json", "utf8")).fish as { all: Pt[][]; add: Pt[][] }[], EACH = 24;
/** A sheet lying on its side, wider near the person, as the camera sees it. Its own top left corner is at the bottom left. */
const lying = (r: () => number): Quad => { const j = () => (r() - 0.5) * 20, t = 0.76 + r() * 0.14, w = 400 + r() * 30, [a, b, c, d] = [[640 - w * t + j(), 90 + j()], [640 + w * t + j(), 90 + j()], [640 + w + j(), 660 + j()], [640 - w + j(), 660 + j()]] as Pt[]; return [d, a, b, c]; };
/** The drawing, turned on the sheet the way the camera would see it. */
const spin = ([x, y]: Pt, t: number): Pt => { const u = x - 240, v = y - 340; return t === 0 ? [x, y] : t === 1 ? [240 + v, 340 - u] : t === 2 ? [240 - u, 340 - v] : [240 - v, 340 + u]; };
function run(step: number, i: number) {
  const r = rng(9000 + step * 100 + i), bad = i % 3 === 2 && step < 3, turned = (i % 4) as Turn, old = step ? L[step - 1].all : [], add = L[step].add, big = add.map((p, k) => [p.length, k]).sort((a, b) => b[0] - a[0])[0][1];
  const slip: Slip | undefined = bad ? { kind: "bulge", path: old.length + big, amount: (r() < 0.5 ? -1 : 1) * (0.17 + r() * 0.07), at: 0.3 + r() * 0.4 } : undefined;
  const paths = redraw([...old, ...add], { size: turned % 2 ? 430 + r() * 100 : 330 + r() * 90, angle: (r() - 0.5) * 0.16, at: [240, 340], wobble: 0.008 + r() * 0.01 }, r, slip).map((p) => p.map((q) => spin(q, turned))), sim = new Sim(paths, { quad: turned % 2 ? lying(r) : pose(r), dark: 0.16 + r() * 0.18, noise: 3 + r() * 3, light: r() * 0.4, seed: 77 + i + step * 50 }, old.length);
  // Only the first step has to find the way up. After that it is known.
  const want = turned, eyes = new Eyes(step ? want : null); eyes.begin(old, add, 0); let said = -1, settled = -1, right = -1, done = 0, sure = false, there = -1; const at = sim.times[sim.times.length - 1][1];
  for (let k = 0; k * 0.2 < sim.length + 2; k++) { const t = k * 0.2, s = eyes.see(sim.frame(t), t); if (!s) continue; done = s.done; sure = s.sure; if (s.slip && said < 0) said = t; if (eyes.turn !== null && settled < 0) { settled = t; right = eyes.turn === want ? 1 : 0; } if (done >= 0.9 && there < 0) there = t - at; }
  return { step, i, bad, turned, said, settled: step ? null : +(settled - at).toFixed(1), right, done: +done.toFixed(2), sure, there: +there.toFixed(1), off: eyes.step!.slip?.line ?? "" };
}
if (process.argv[2]) { const [a, n] = process.argv.slice(2).map(Number); for (let k = a; k < 4 * EACH; k += n) process.send!(run(Math.floor(k / EACH), k % EACH)); process.exit(0); }
const all: ReturnType<typeof run>[] = []; await Promise.all(Array.from({ length: 10 }, (_, i) => new Promise((ok) => fork(import.meta.filename, [String(i), "10"], { execArgv: ["--no-warnings"] }).on("message", (m) => all.push(m as never)).on("exit", ok))));
for (let s = 0; s < 4; s++) { const a = all.filter((x) => x.step === s), good = a.filter((x) => !x.bad), bad = a.filter((x) => x.bad), d = good.map((x) => x.done).sort((x, y) => x - y);
  console.log(`Step ${s + 1}: good ones interrupted ${good.filter((x) => x.said > 0).length} of ${good.length} | slips raised ${bad.filter((x) => x.said > 0).length} of ${bad.length} | seen as finished ${good.filter((x) => x.done >= 0.9).length} of ${good.length} (lowest ${d[0]}, middle ${d[d.length >> 1]}) | sure ${good.filter((x) => x.sure).length}${s ? "" : ` | way up: right ${a.filter((x) => x.right === 1).length}, wrong ${a.filter((x) => x.right === 0).length}, never settled ${a.filter((x) => x.right < 0).length}`}`); }
for (const x of all.filter((x) => (!x.bad && x.said > 0) || x.right === 0 || (x.step === 0 && x.right < 0))) console.log(JSON.stringify(x));
