// Saves what the device remembered at one moment of one pretend drawing. Run: node lab/peek.ts 614 8.8
import sharp from "sharp";
import { fit, lay, sample, sparse, widest } from "../src/live/follow.ts";
import { findPage, movedPage, PageMemory, PH, PW, thicker, type Pt } from "../src/live/page.ts";
import { session } from "./watch.ts";
const [id, at] = process.argv.slice(2).map(Number), s = session(id), { sim } = s, mem0 = findPage(sim.frame(0))!, mem = new PageMemory(mem0.quad); let quad = mem0.quad, maybe: typeof quad | null = null, before: Float32Array | null = null, nudged = false;
for (let k = 0; k * 0.2 <= at + 0.01; k++) { const t = k * 0.2; if (!nudged && t > sim.length * 0.45) { nudged = true; const dx = 14 + s.r() * 12, dy = -8 - s.r() * 10; sim.change(s.quad.map(([x, y], i) => [x + dx + (i > 1 ? 5 : 0), y + dy] as Pt) as never, 0.45); console.log("bump at", t.toFixed(1)); }
  const f = sim.frame(t); if (k % 2 === 0) { const m = movedPage(findPage(f), quad, maybe); maybe = m.maybe; if (m.quad) { console.log("noticed at", t.toFixed(1)); quad = m.quad; mem.moved(quad); if (before) before = thicker(before); } } if (!maybe) mem.see(f); if (mem.slid) { console.log('slid at', t.toFixed(1), mem.slid); quad = mem.after(mem.slid); mem.moved(quad); if (before) before = thicker(before); } if (t >= 1 && !before) before = mem.ink.slice(); }
const all = mem.lines(), fresh = sparse(mem.lines(before!)), book = sample([...s.old, ...s.add]), f = fit(sparse(all), book), w = f && widest(fresh, f, book, sample(s.add)); console.log("cut", mem.cut().toFixed(3), "fresh", fresh.length, "hidden", mem.hidden.toFixed(2), "widest", w);
const a = Buffer.alloc(PW * PH * 3, 255); for (let i = 0; i < mem.ink.length; i++) a[i * 3] = a[i * 3 + 1] = a[i * 3 + 2] = 255 - Math.min(1, mem.ink[i] / 0.25) * 235;
const dot = (x: number, y: number, c: number[], r = 1) => { for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) { const i = (Math.round(y + j) * PW + Math.round(x + k)) * 3; if (i >= 0 && i < a.length - 2) { a[i] = c[0]; a[i + 1] = c[1]; a[i + 2] = c[2]; } } };
for (const [x, y] of all) dot(x, y, [230, 90, 20], 0); if (f) for (const q of book) dot(...lay(f, q), [40, 110, 230], 1); if (w) dot(...w.at, [220, 0, 120], 6);
await sharp(a, { raw: { width: PW, height: PH, channels: 3 } }).png().toFile("lab/out/peek.png");
