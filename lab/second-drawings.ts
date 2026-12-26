// The drawings for GPT-Live's watching test. 56 outlines: the ones every other watcher was tried on. 24 of the Fish's shading step, which is its real job.
import { existsSync, readFileSync } from "node:fs";
import type { Path } from "./sim.ts";
import { pose, redraw, rng } from "./sim.ts";
import { session } from "./watch.ts";
const fish = JSON.parse(readFileSync("public/lines/fish.json", "utf8"))[3] as { all: Path[]; add: Path[] }, before = JSON.parse(readFileSync("public/lines/fish.json", "utf8"))[2].all as Path[];
const shade = JSON.parse(readFileSync("lab/shade.json", "utf8")) as { part: string; path: Path[number][] }[];
export function drawing(name: string) {
  const [kind, n] = name.split("-"), i = Number(n);
  if (kind === "line") { const s = session(i); return { name, lesson: s.lesson, step: s.step, bad: s.bad, what: s.slip?.kind ?? "good", paths: s.paths, scene: { ...s.scene, speed: 220 }, first: s.old.length, old: s.old, add: s.add, slipEnd: s.slip ? s.slip.path : null }; }
  // Truly finished shading, with the book's own dark areas filled in. Every second one has a pale top fin or no scales at all.
  if (kind === "full") {
    const r = rng(7000 + i), what = ["good", "faint fin", "good", "no scales"][i % 4], use = ["rest", "mouth", "scale", "fin"].flatMap((p) => shade.filter((s) => s.part === p && !(p === "scale" && what === "no scales"))), all = [...before, ...use.map((s) => s.path)], first = before.length + use.filter((s) => s.part === "rest" || s.part === "mouth").length;
    const press = all.map((_, k) => (k < before.length ? 0.55 : use[k - before.length].part === "fin" && what === "faint fin" ? 0.25 : 1));
    return { name, lesson: "fish", step: 3, bad: what !== "good", what, paths: redraw(all, { size: 400, angle: (r() - 0.5) * 0.12, at: [240, 340], wobble: 0.003 }, r), scene: { quad: pose(r), dark: 0.4 + r() * 0.1, noise: 4, light: r() * 0.3, seed: 700 + i, speed: 500, rest: 0.15, press }, first, old: before, add: fish.add, slipEnd: null };
  }
  // The shading step as different people might do it: more or fewer scales, dense or loose hatching, light or heavy hands. Every second one leaves one thing out.
  if (kind === "part") {
    const r = rng(9000 + i), what = ["good", "pale fin", "good", "no scales", "good", "pale mouth"][i % 6], some = 6 + Math.floor(r() * 7), loose = 1 + Math.floor(r() * 3), hard = 0.65 + r() * 0.35, soft = 0.4 + r() * 0.3, barely = r() < 0.5;
    const order = shade.filter((s) => s.part === "scale").map((s) => ({ s, k: r() })).sort((a, b) => a.k - b.k).slice(0, some).map((x) => x.s), hatch = (p: Path) => p.filter((_, k) => Math.floor(k / 2) % loose === 0);
    const of = (part: string) => shade.filter((s) => s.part === part).map((s) => ({ part, path: hatch(s.path) })).filter((s) => s.path.length > 1);
    const use = [...shade.filter((s) => s.part === "rest"), ...(what === "pale mouth" && !barely ? [] : of("mouth")), ...(what === "no scales" ? [] : order), ...(what === "pale fin" && !barely ? [] : of("fin"))], all = [...before, ...use.map((s) => s.path)], first = before.length + use.filter((s) => s.part === "rest").length;
    const press = all.map((_, k) => { if (k < before.length) return soft; const p = use[k - before.length].part; return (p === "fin" && what === "pale fin") || (p === "mouth" && what === "pale mouth") ? 0.2 : p === "scale" ? soft + 0.15 : hard; });
    return { name, lesson: "fish", step: 3, bad: what !== "good", what, paths: redraw(all, { size: 360 + r() * 70, angle: (r() - 0.5) * 0.16, at: [240, 330 + r() * 30], wobble: 0.003 + r() * 0.004 }, r), scene: { quad: pose(r), dark: 0.3 + r() * 0.2, noise: 4, light: r() * 0.35, seed: 900 + i, speed: 500, rest: 0.15, press }, first, old: before, add: fish.add, slipEnd: null };
  }
  // Every second one has the top fin barely pressed. The rest press it hard, as the step asks. From 12 on, the mouth is pressed hard too: before that, GPT-Live rightly said it was too light.
  const r = rng(5000 + i), what = ["good", "faint fin", "good", "faint fin"][i % 4], all = [...before, ...fish.add], pts = all.flat(), x0 = Math.min(...pts.map((p) => p[0])), x1 = Math.max(...pts.map((p) => p[0])), y0 = Math.min(...pts.map((p) => p[1])), y1 = Math.max(...pts.map((p) => p[1]));
  const press = all.map((p, k) => { if (k < before.length) return i >= 12 ? 0.6 : 0.8; const u = (p.reduce((s, q) => s + q[0], 0) / p.length - x0) / (x1 - x0), v = (p.reduce((s, q) => s + q[1], 0) / p.length - y0) / (y1 - y0), fin = v < 0.3 && u > 0.45, mouth = u > 0.86 && v > 0.35; if (i >= 12) return fin ? (what === "good" ? 1 : 0.25) : mouth ? 1 : 0.5; return fin ? (what === "good" ? 1 : 0.3) : 0.8; });
  return { name, lesson: "fish", step: 3, bad: what !== "good", what, paths: redraw(all, { size: 400, angle: (r() - 0.5) * 0.12, at: [240, 340], wobble: 0.008 }, r), scene: { quad: pose(r), dark: 0.35 + r() * 0.1, noise: 4, light: r() * 0.3, seed: 600 + i, speed: 500, rest: 0.3, press }, first: before.length, old: before, add: fish.add, slipEnd: null };
}
// The local shading experiment has no dependency on the separate Clef outline study.
const outlines = ["pages-a", "pages"].filter((f) => existsSync(`lab/out/clef/${f}.json`)).flatMap((f) => JSON.parse(readFileSync(`lab/out/clef/${f}.json`, "utf8")).map((p: { id: number }) => p.id)) as number[];
export const names = [...outlines.map((i) => `line-${i}`), ...Array.from({ length: 24 }, (_, i) => `shade-${i}`), ...Array.from({ length: 12 }, (_, i) => `full-${i}`), ...Array.from({ length: 72 }, (_, i) => `part-${i}`)];
