// Can the device follow a drawing by itself, tell a slip from an honest wobble, and know when a look is worth making?
// Run: node lab/watch.ts [tune|test|trouble|trouble2|trouble3]   "tune" is where the numbers below were chosen. "test" is fresh drawings, scored once.
import { fork } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { SettleDetector } from "../src/lib/camera.ts";
import { fit, sample, sparse, widest, covered } from "../src/live/follow.ts";
import type { Pt } from "../src/live/page.ts";
import { Eyes, OFF } from "../src/live/eyes.ts";
import { pose, redraw, rng, Sim, type Slip } from "./sim.ts";

const STEPS: [string, number][] = [["chick", 0], ["chick", 2], ["fish", 0], ["fish", 1], ["mouse", 0], ["mouse", 1], ["rabbit", 0], ["rabbit", 2], ["owl", 1], ["hen", 1], ["hen", 2], ["frog", 1], ["squirrel", 0], ["squirrel", 1], ["swan", 0], ["elephant", 0], ["cat", 2], ["rabbit", 3]];
const SETS = { tune: [0, 72], test: [200, 344], trouble: [400, 436], trouble2: [500, 536], trouble3: [600, 672], trouble4: [700, 772], bumped: [800, 944], calm: [72, 200], calm2: [200, 344], last: [1008, 1152], lastbump: [944, 998] } as const;
const lines = JSON.parse(readFileSync("lab/out/lines.json", "utf8"));

export function session(id: number) {
  const [lesson, step] = STEPS[id % STEPS.length], r = rng(1000 + id), bad = Math.floor(id / STEPS.length) % 2 === 1, L = lines[lesson], old: Pt[][] = step ? L[step - 1].all : [], add: Pt[][] = L[step].add;
  const big = add.map((p, i) => [p.length, i]).sort((a, b) => b[0] - a[0])[0][1]; const kinds: Slip["kind"][] = old.length || add.length > 1 ? ["squash", "bulge", "shift"] : ["squash", "bulge"], kind = kinds[Math.floor(r() * kinds.length)];
  const slip: Slip | undefined = bad ? { kind, path: old.length + big, amount: kind === "squash" ? 0.62 + r() * 0.1 : kind === "bulge" ? (r() < 0.5 ? -1 : 1) * (0.16 + r() * 0.08) : 0.18 + r() * 0.1, at: kind === "bulge" ? 0.25 + r() * 0.5 : r() } : undefined;
  const quad = pose(r), paths = redraw([...old, ...add], { size: 330 + r() * 130, angle: (r() - 0.5) * 0.2, at: [240 + (r() - 0.5) * 50, 320 + (r() - 0.5) * 80], wobble: 0.008 + r() * 0.012 }, r, slip);
  const dark = 0.13 + r() * 0.22, scene = { quad, dark, noise: 3 + r() * 4, light: r() * 0.45, seed: id }; return { scene, lesson, step, bad, slip, old, add, paths, quad, r, dark, sim: new Sim(paths, scene, old.length) };
}

function run(id: number) {
  const s = session(id), { sim } = s, trouble = id >= 400 && id < 1000, eyes = new Eyes(), settle = new SettleDetector(), book = sample([...s.old, ...s.add]), part = sample(s.add);
  let settled = 0, ms = 0, n = 0, said = -1, nudged = false; const asks = { help: 0, fine: 0, unsure: 0 }, pauses = { help: 0, fine: 0, unsure: 0 }; eyes.begin(s.old, s.add, 0);
  for (let k = 0; k * 0.1 < sim.length; k++) {
    const t = k * 0.1; if (trouble && !nudged && t > sim.length * 0.45) { nudged = true; const dx = 14 + s.r() * 12, dy = -8 - s.r() * 10; sim.change(s.quad.map(([x, y], i) => [x + dx + (i > 1 ? 5 : 0), y + dy] as Pt) as never, 0.45); }
    const frame = sim.frame(t, k % 2 === 1), g = new Float32Array(2304); // today's detector sees 48 by 48 of the middle
    for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) { const i = (Math.floor((y + 0.5) * 15) * 1280 + 280 + Math.floor((x + 0.5) * 15)) * 4; g[y * 48 + x] = (frame.data[i] + frame.data[i + 1] + frame.data[i + 2]) / 3; }
    if (settle.feed(g)) settled++;
    if (k % 2) continue; const a = performance.now(), seen = eyes.see(frame, t); ms += performance.now() - a; n++; if (seen?.slip && said < 0) said = t;
    // If they asked "is this right?" at this moment, what would they hear? For a slip, only once its line is finished.
    if (seen && seen.done >= 0.05 && (!s.slip || t > sim.times[s.slip.path][1] + 0.5)) { const a = seen.slip ? "help" : seen.sure ? "fine" : "unsure"; asks[a]++; if (t - eyes.step!.grew > 0.6) pauses[a]++; }
  }
  const fresh = eyes.fresh(), end = fit(sparse(eyes.mem!.lines()), book), w = end && widest(fresh, end, book, part), done = end ? covered(fresh, end, part).filter(Boolean).length / part.length : 0, slipEnd = s.slip ? sim.times[s.slip.path][1] : null;
  return { id, lesson: s.lesson, step: s.step + 1, bad: s.bad, kind: s.slip?.kind, dark: +s.dark.toFixed(2), by: +(w?.by ?? 0).toFixed(4), done: +done.toFixed(2), said: +said.toFixed(1), slipEnd: slipEnd && +slipEnd.toFixed(1), seconds: +sim.length.toFixed(1), settled, changes: eyes.step!.finished, moves: eyes.moves, asks, pauses, ms: +(ms / n).toFixed(1) };
}

const set = (import.meta.main ? process.argv[2] ?? "tune" : "tune") as keyof typeof SETS;
if (import.meta.main && process.argv[3]) { const [a, b] = process.argv.slice(3).map(Number); for (let i = SETS[set][0] + a; i < SETS[set][1]; i += b) process.send!(run(i)); process.exit(0); }
else if (import.meta.main) {
  const n = 12, all: ReturnType<typeof run>[] = [], t0 = performance.now();
  await Promise.all(Array.from({ length: n }, (_, i) => new Promise((ok, no) => fork(import.meta.filename, [set, String(i), String(n)], { execArgv: ["--no-warnings"] }).on("message", (m) => all.push(m as never)).on("exit", (c) => (c ? no(new Error("worker failed")) : ok(0))))));
  all.sort((a, b) => a.id - b.id); writeFileSync(`lab/out/watch-${set}.json`, JSON.stringify(all)); const good = all.filter((x) => !x.bad), bad = all.filter((x) => x.bad), mid = (a: number[]) => a.sort((x, y) => x - y)[a.length >> 1];
  const min = all.reduce((s, x) => s + x.seconds, 0) / 60, spoke = bad.filter((x) => x.said > 0), wait = spoke.map((x) => +(x.said - x.slipEnd!).toFixed(1));
  console.log(`${set}: ${all.length} drawings, ${min.toFixed(1)} min, in ${((performance.now() - t0) / 1000).toFixed(0)} s | ${mid(all.map((x) => x.ms))} ms per update, 5 a second`);
  console.log("At the end: slips found", bad.filter((x) => x.by > OFF).length, "of", bad.length, "| good drawings flagged", good.filter((x) => x.by > OFF).length, "of", good.length);
  console.log("While drawing: slips raised", spoke.length, "of", bad.length, "| good drawings interrupted", good.filter((x) => x.said > 0).length, "of", good.length, "| seconds after the line ended: middle", mid([...wait]), "slowest", Math.max(...wait));
  console.log("Per minute of drawing: once a second 60 | today's pause detector", (all.reduce((s, x) => s + x.settled, 0) / min).toFixed(1), "| finished lines", (all.reduce((s, x) => s + x.changes, 0) / min).toFixed(1), "| raised by the lines themselves", (all.filter((x) => x.said > 0).length / min).toFixed(1), "| page moves noticed", all.filter((x) => x.moves).length, "of", SETS[set][0] >= 400 && SETS[set][0] < 1000 ? all.length : 0);
  for (const k of ["asks", "pauses"] as const) for (const [name, list] of [["slip on the page", bad], ["good drawing", good]] as const) { const s = { help: 0, fine: 0, unsure: 0 }; for (const x of list) for (const j of ["help", "fine", "unsure"] as const) s[j] += x[k][j]; const n = s.help + s.fine + s.unsure || 1; console.log(`Asked ${k === "asks" ? "at any moment" : "with the pencil still"}, ${name}: help ${Math.round((s.help / n) * 100)}%, fine ${Math.round((s.fine / n) * 100)}%, can't tell yet ${Math.round((s.unsure / n) * 100)}% (${n} moments)`); }
  console.log("Missed:", bad.filter((x) => x.said < 0).map((x) => `${x.id} ${x.lesson} ${x.step} ${x.kind} off ${x.by}`).join(", ") || "none"); console.log("False:", good.filter((x) => x.said > 0 || x.by > OFF).map((x) => `${x.id} ${x.lesson} ${x.step} off ${x.by} at ${x.said}/${x.seconds}`).join(", ") || "none");
}
