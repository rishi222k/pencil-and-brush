// Makes the pictures for the second-opinion test: what the camera saw, and what the device remembered, at the same moment.
// Run: node lab/pages.ts 72 82 90 100   (id ranges). Good drawings and slips of the same steps, in order, none left out.
import { fork } from "node:child_process";
import { writeFileSync } from "node:fs";
import sharp from "sharp";
import { fit, lay, sample, sparse } from "../src/live/follow.ts";
import { findPage, PageMemory, PH, PW, type Pt } from "../src/live/page.ts";
import { session } from "./watch.ts";
const jpg = (b: Buffer, w: number, h: number, c: 3 | 4) => sharp(b, { raw: { width: w, height: h, channels: c } });
const inkBox = (pts: Pt[], pad = 45) => { const x = pts.map((p) => p[0]), y = pts.map((p) => p[1]), l = Math.max(0, Math.floor(Math.min(...x) - pad)), t = Math.max(0, Math.floor(Math.min(...y) - pad)); return { left: l, top: t, width: Math.min(PW, Math.ceil(Math.max(...x) + pad)) - l, height: Math.min(PH, Math.ceil(Math.max(...y) + pad)) - t }; };
async function make(id: number) {
  const s = session(id), { sim } = s, page = findPage(sim.frame(0))!, mem = new PageMemory(page.quad), last = sim.times[sim.times.length - 1], midway = last[0] + (last[1] - last[0]) * 0.8;
  const xs = page.quad.map((p) => p[0]), ys = page.quad.map((p) => p[1]), crop = { left: Math.max(0, Math.floor(Math.min(...xs)) - 10), top: Math.max(0, Math.floor(Math.min(...ys)) - 10), width: 0, height: 0 }; crop.width = Math.min(1280, Math.ceil(Math.max(...xs)) + 10) - crop.left; crop.height = Math.min(720, Math.ceil(Math.max(...ys)) + 10) - crop.top;
  const save = async (when: string, f: ReturnType<typeof sim.frame>) => {
    await jpg(Buffer.from(f.data.buffer), 1280, 720, 4).extract(crop).removeAlpha().jpeg({ quality: 85 }).toFile(`lab/out/clef/${id}-${when}-camera.jpg`);
    const all = sparse(mem.lines()), top = mem.cut() * 2.2, box = inkBox(all.length > 8 ? all : [[100, 100], [380, 560]]), a = Buffer.alloc(PW * PH * 3); for (let i = 0; i < mem.ink.length; i++) a[i * 3] = a[i * 3 + 1] = a[i * 3 + 2] = 255 - Math.min(1, Math.max(0, mem.ink[i] / top - 0.12)) * 225;
    await jpg(a, PW, PH, 3).extract(box).jpeg({ quality: 88 }).toFile(`lab/out/clef/${id}-${when}-memory.jpg`);
    const fitted = fit(all, sample([...s.old, ...s.add])); if (fitted) for (const q of sample(s.add)) { const [x, y] = lay(fitted, q); for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { const i = (Math.round(y + j) * PW + Math.round(x + k)) * 3; if (i >= 0 && i < a.length - 2) { a[i] = 40; a[i + 1] = 120; a[i + 2] = 255; } } }
    await jpg(a, PW, PH, 3).extract(box).jpeg({ quality: 88 }).toFile(`lab/out/clef/${id}-${when}-both.jpg`); return box;
  };
  let hand = false; for (let t = 0; t < sim.length; t += 0.2) { const f = sim.frame(t); mem.see(f); if (!hand && t >= midway) { hand = true; await save("hand", f); } }
  const box = await save("done", sim.frame(sim.length)), slipped = s.slip ? s.paths[s.slip.path] : null, c = slipped && [slipped.reduce((v, p) => v + p[0], 0) / slipped.length, slipped.reduce((v, p) => v + p[1], 0) / slipped.length];
  // The book's picture for this step: new lines dark, older lines pale, as in the lessons.
  const pts = [...s.old, ...s.add].flat(), x0 = Math.min(...pts.map((p) => p[0])), x1 = Math.max(...pts.map((p) => p[0])), y0 = Math.min(...pts.map((p) => p[1])), y1 = Math.max(...pts.map((p) => p[1])), k = 420 / Math.max(x1 - x0, y1 - y0), line = (p: Pt[], col: string) => `<polyline points="${p.map(([x, y]) => `${((x - x0) * k + 40).toFixed(1)},${((y - y0) * k + 40).toFixed(1)}`).join(" ")}" fill="none" stroke="${col}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil((x1 - x0) * k + 80)}" height="${Math.ceil((y1 - y0) * k + 80)}"><rect width="100%" height="100%" fill="#fff"/>${s.old.map((p) => line(p, "#c4c0b8")).join("")}${s.add.map((p) => line(p, "#1f1c18")).join("")}</svg>`)).jpeg({ quality: 90 }).toFile(`lab/out/clef/${id}-book.jpg`);
  return { id, lesson: s.lesson, step: s.step + 1, bad: s.bad, kind: s.slip?.kind ?? null, spot: c && [(c[0] - box.left) / box.width, (c[1] - box.top) / box.height] };
}
if (process.argv[2] === "one") { process.send!(await make(Number(process.argv[3]))); process.exit(0); }
const ids: number[] = []; for (let i = 2; i < process.argv.length; i += 2) for (let k = Number(process.argv[i]); k < Number(process.argv[i + 1]); k++) ids.push(k);
const out: object[] = [], queue = [...ids]; await Promise.all(Array.from({ length: 10 }, async () => { for (let id; (id = queue.shift()) !== undefined;) await new Promise((ok) => fork(import.meta.filename, ["one", String(id)], { execArgv: ["--no-warnings"] }).on("message", (m) => out.push(m as object)).on("exit", ok)); }));
writeFileSync("lab/out/clef/pages.json", JSON.stringify(out.sort((a, b) => (a as { id: number }).id - (b as { id: number }).id))); console.log(out.length, "pages made");
