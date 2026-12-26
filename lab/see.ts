// First look: can the device find the page and remember faint lines without the hand? Saves pictures to judge by eye.
import { mkdirSync, readFileSync } from "node:fs";
import sharp from "sharp";
import { findPage, PageMemory, PH, PW, type Pt } from "../src/live/page.ts";
import { pose, redraw, rng, Sim } from "./sim.ts";
const lines = JSON.parse(readFileSync("lab/out/lines.json", "utf8")); mkdirSync("lab/out/see", { recursive: true });
for (const [name, dark] of [["normal", 0.32], ["faint", 0.13]] as const) {
  const r = rng(7), quad = pose(r), k = lines.fish, paths = redraw([...k[0].add, ...k[1].add] as Pt[][], { size: 400, angle: 0.05, at: [240, 320], wobble: 0.02 }, r);
  const sim = new Sim(paths, { quad, dark, noise: 5, light: 0.35, seed: 3 });
  const empty = sim.frame(0), found = findPage(empty)!; const err = found.quad.map((p, i) => Math.hypot(p[0] - quad[i][0], p[1] - quad[i][1]).toFixed(1));
  const mem = new PageMemory(found.quad); let ms = 0, n = 0, mid = null;
  for (let t = 0; t < sim.length; t += 0.2) { const f = sim.frame(t), a = performance.now(); mem.see(f); ms += performance.now() - a; n++; if (!mid && t > sim.length * 0.4 && sim.tip(t)?.drawing) { mid = f; await sharp(f.data, { raw: { width: 1280, height: 720, channels: 4 } }).png().toFile(`lab/out/see/${name}-camera.png`); } }
  const cut = mem.cut(), got = mem.lines(), a = Buffer.alloc(PW * PH * 3, 255);
  for (let i = 0; i < mem.ink.length; i++) { const v = 255 - Math.min(1, mem.ink[i] / 0.25) * 235; a[i * 3] = a[i * 3 + 1] = a[i * 3 + 2] = v; }
  await sharp(a, { raw: { width: PW, height: PH, channels: 3 } }).png().toFile(`lab/out/see/${name}-memory.png`);
  for (const [x, y] of got) { const i = (y * PW + x) * 3; a[i] = 230; a[i + 1] = 90; a[i + 2] = 20; }
  await sharp(a, { raw: { width: PW, height: PH, channels: 3 } }).png().toFile(`lab/out/see/${name}-lines.png`);
  console.log(name, "corner error px", err.join(" "), "clear", found.clear.toFixed(3), "| seconds", sim.length.toFixed(1), "| ms per look", (ms / n).toFixed(1), "| cut", cut.toFixed(3), "| line pixels", got.length);
}
