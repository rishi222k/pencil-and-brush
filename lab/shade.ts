// Turns the book's own dark areas in the Fish's shading step into pencil strokes, for a pretend drawing that is truly finished. Run: node --no-warnings lab/shade.ts    Writes lab/shade.json
// The traced lines in public/lines/fish.json only follow edges, so a drawing made from them has no dark fins and no scales. GPT-Live rightly said so, over and over.
import { writeFileSync } from "node:fs";
import sharp from "sharp";
import type { Path } from "./sim.ts";
const { data, info } = await sharp("public/lessons/fish.webp").flatten({ background: "#fff" }).greyscale().raw().toBuffer({ resolveWithObject: true });
const cell = info.height / 2, dark = (x: number, y: number) => data[((cell + y) * info.width + 3 * cell + x) * info.channels] < 110;
const seen = new Int32Array(cell * cell), blobs: [number, number][][] = [];
for (let s = 0; s < cell * cell; s++) {
  if (seen[s] || !dark(s % cell, (s / cell) | 0)) continue; const todo = [s], b: [number, number][] = []; seen[s] = 1;
  while (todo.length) { const i = todo.pop()!, x = i % cell, y = (i / cell) | 0; b.push([x, y]); for (const [X, Y] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (X >= 0 && Y >= 0 && X < cell && Y < cell && !seen[Y * cell + X] && dark(X, Y)) { seen[Y * cell + X] = 1; todo.push(Y * cell + X); } }
  blobs.push(b);
}
const gap = cell * 0.0035, out: { part: "fin" | "mouth" | "scale" | "rest"; path: Path }[] = [];
for (const b of blobs) {
  const cx = b.reduce((s, p) => s + p[0], 0) / b.length / cell, cy = b.reduce((s, p) => s + p[1], 0) / b.length / cell, body = cx > 0.3 && cx < 0.72 && cy > 0.38 && cy < 0.62; if (b.length < (cell * 0.004) ** 2) continue;
  if (body && b.length < (cell * 0.03) ** 2) continue;
  // Fill the area with a zigzag, a new stroke wherever the rows stop touching.
  const rows = new Map<number, number[]>(); for (const [x, y] of b) { const r = Math.floor(y / gap); (rows.get(r) ?? rows.set(r, []).get(r)!).push(x); }
  const part = cy < 0.4 && cx > 0.48 ? "fin" : cx > 0.74 && cy > 0.45 && cy < 0.66 ? "mouth" : "rest"; let open: { path: Path; a: number; b: number }[] = [];
  for (const [r, xs] of [...rows].sort((p, q) => p[0] - q[0])) {
    xs.sort((p, q) => p - q); const runs: [number, number][] = []; for (const x of xs) { const l = runs.at(-1); if (l && x - l[1] <= 2) l[1] = Math.max(l[1], x); else runs.push([x, x]); }
    const y = ((r + 0.5) * gap) / cell, next: typeof open = [];
    for (const [a, z] of runs) { const o = open.find((q) => q.a <= z && q.b >= a && !next.includes(q)), ends: Path = [[a / cell, y], [(z + 1) / cell, y]]; if (o) { if (Math.abs(o.path.at(-1)![0] - ends[1][0]) < Math.abs(o.path.at(-1)![0] - ends[0][0])) ends.reverse(); o.path.push(...ends); o.a = a; o.b = z; next.push(o); } else { const n = { path: [...ends], a, b: z }; out.push({ part, path: n.path }); next.push(n); } }
    open = next;
  }
}
// The book only hints at the scales with flecks. A person who follows the words draws small curves, so these are a dozen of those, across the upper body.
for (const [y, xs] of [[0.44, [0.42, 0.49, 0.56, 0.63]], [0.485, [0.38, 0.455, 0.525, 0.6]], [0.53, [0.36, 0.42, 0.49, 0.555]]] as [number, number[]][]) for (const x of xs) out.push({ part: "scale", path: Array.from({ length: 7 }, (_, k) => { const a = -1.2 + k * 0.4; return [x + Math.cos(a) * 0.012, y + Math.sin(a) * 0.014]; }) });
writeFileSync("lab/shade.json", JSON.stringify(out.map((o) => ({ part: o.part, path: o.path.map(([x, y]) => [+x.toFixed(4), +y.toFixed(4)]) }))));
console.log(cell, Object.fromEntries(["fin", "mouth", "scale", "rest"].map((p) => [p, out.filter((o) => o.part === p).length])));
