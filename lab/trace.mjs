// Turns the lesson pictures into paths, so a page can be compared with them line by line.
// Run: node lab/trace.mjs   Writes lab/out/lines.json: { fish: [ { all: [path...], add: [path...] } ] }, points from 0 to 1.
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const N = 280;
export function thin(b, w, h) {
  const P = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : b[y * w + x]);
  for (let changed = true; changed;) {
    changed = false;
    for (const pass of [0, 1]) {
      const drop = [];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (!P(x, y)) continue;
        const n = [P(x, y - 1), P(x + 1, y - 1), P(x + 1, y), P(x + 1, y + 1), P(x, y + 1), P(x - 1, y + 1), P(x - 1, y), P(x - 1, y - 1)];
        const s = n.reduce((a, c) => a + c, 0); if (s < 2 || s > 6) continue;
        let t = 0; for (let i = 0; i < 8; i++) if (!n[i] && n[(i + 1) % 8]) t++; if (t !== 1) continue;
        if (pass ? n[0] * n[2] * n[6] || n[0] * n[4] * n[6] : n[0] * n[2] * n[4] || n[2] * n[4] * n[6]) continue;
        drop.push(y * w + x);
      }
      for (const i of drop) b[i] = 0; if (drop.length) changed = true;
    }
  }
  return b;
}
/** Walks the thinned lines into paths, going straight on where lines cross. */
export function walk(b, w, h, min = 7) {
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : b[y * w + x]), near = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]];
  const deg = (x, y) => near.reduce((s, [a, c]) => s + at(x + a, y + c), 0), paths = [];
  const trace = (x, y) => {
    const p = [[x, y]]; b[y * w + x] = 0;
    for (;;) {
      const back = p[Math.max(0, p.length - 7)], dx = x - back[0], dy = y - back[1];
      let best = null, score = -9;
      for (const r of [1, 2]) { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if ((i || j) && at(x + i, y + j)) { const l = Math.hypot(i, j), s = (dx || dy ? (i * dx + j * dy) / l / Math.hypot(dx, dy) : 0) - l * 0.12; if (s > score && (s > -0.55 || p.length < 4)) { score = s; best = [x + i, y + j]; } } if (best) break; }
      if (!best) return p; [x, y] = best; b[y * w + x] = 0; p.push([x, y]);
    }
  };
  for (const ends of [true, false]) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (at(x, y) && (!ends || deg(x, y) === 1)) { const p = trace(x, y); if (p.length >= min) paths.push(p); }
  return paths;
}
const smooth = (p) => p.map((_, i) => { const a = p.slice(Math.max(0, i - 2), i + 3); return [a.reduce((s, q) => s + q[0], 0) / a.length, a.reduce((s, q) => s + q[1], 0) / a.length]; });

if (import.meta.main) {
  const out = {};
  for (const f of readdirSync("public/lessons").filter((f) => f.endsWith(".webp"))) {
    const im = sharp(`public/lessons/${f}`).flatten({ background: "#fff" }).greyscale(), { width, height } = await sharp(`public/lessons/${f}`).metadata(), cell = height / 2;
    out[f.slice(0, -5)] = await Promise.all(Array.from({ length: width / cell }, async (_, i) => {
      const lines = async (row) => {
        const { data } = await im.clone().extract({ left: i * cell, top: row * cell, width: cell, height: cell }).resize(N, N).raw().toBuffer({ resolveWithObject: true });
        return walk(thin(Uint8Array.from(data, (v) => (v < 150 ? 1 : 0)), N, N), N, N).map((p) => smooth(p).filter((_, k) => k % 2 === 0 || k === p.length - 1).map(([x, y]) => [+(x / N).toFixed(4), +(y / N).toFixed(4)]));
      };
      return { all: await lines(0), add: await lines(1) };
    }));
  }
  mkdirSync("lab/out", { recursive: true }); writeFileSync("lab/out/lines.json", JSON.stringify(out));
  for (const [k, v] of Object.entries(out)) console.log(k.padEnd(9), v.map((s) => `${s.add.length} new/${s.all.length}`).join("  "));
}
