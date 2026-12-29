// Pretend pages for the scripts that measure the vision model: our own pictures, bent a little, drawn lighter, tilted, on a wooden table in uneven light.
import { readFileSync } from "node:fs";
import sharp from "sharp";
import { clearer, PHOTO } from "../src/lib/camera.ts";
import { DRAWINGS, type Drawing } from "../src/lib/lessons.ts";
import { rng } from "./sim.ts";
export const SEED = Number(process.env.SEED ?? 0), SIZE = Number(process.env.SIZE ?? PHOTO);
const W = 1280, H = 960, C = 560; const SMALL = Number(process.env.SMALL ?? 1), LEFT = (1 - SMALL) * 0.25, TOP = (1 - SMALL) * 0.7;
const cell = async (d: Drawing, step: number, row: number, px = C) => sharp(`public/lessons/${d.id}.webp`).extract({ left: step * C, top: row * C, width: C, height: C }).flatten({ background: "#fff" }).resize(px).greyscale().raw().toBuffer();
/** What the app shows the model: earlier lines faint, this step's lines dark. The same as src/lib/picture.ts, but a browser draws it a little differently, and that alone can change an answer. SEEN=folder uses pictures saved from the app. */
export async function seen(d: Drawing, step: number) {
  if (process.env.SEEN) return "data:image/jpeg;base64," + readFileSync(`${process.env.SEEN}/${d.id}-${step + 1}.jpg`).toString("base64");
  const all = await cell(d, step, 0, 640), now = await cell(d, step, 1, 640), plain = step === 0 || d.stages[step].tidy, out = Buffer.from(all.map((v, i) => (plain ? v : Math.min(255 - (255 - v) * 0.3, now[i]))));
  return "data:image/jpeg;base64," + (await sharp(out, { raw: { width: 640, height: 640, channels: 1 } }).jpeg({ quality: 85 }).toBuffer()).toString("base64");
}
/** Part left out: which one it is, and where it sits in the picture, from 0 to 1. Inside that area the page is still at the step before. */
export type Hole = { step: number; part: number; at: (x: number, y: number) => boolean };
const QUADS = [[[300, 70], [1010, 110], [1120, 900], [170, 860]], [[250, 150], [960, 60], [1130, 800], [330, 930]]];
/** The page turned on the table by this many degrees, clockwise as the camera sees it, the way people turn their paper to draw. TURN=-40 turns every page. */
const TURN = Number(process.env.TURN ?? 0);
const swing = (q: number[][], deg: number) => { const a = (deg * Math.PI) / 180, k = deg % 180 ? 1 - 0.16 * Math.abs(Math.sin(2 * a)) - 0.1 * Math.abs(Math.sin(a)) : 1; return q.map(([x, y]) => { const u = (x - 640) * k, v = (y - 485) * k; return [640 + u * Math.cos(a) - v * Math.sin(a), 485 + u * Math.sin(a) + v * Math.cos(a)]; }); };
/** Solves for the tilt that puts the page's four corners on the table. */
function tilt(q: number[][]) {
  const from = [[-0.06, -0.06], [1.06, -0.06], [1.06, 1.06], [-0.06, 1.06]], A = q.flatMap(([x, y], i) => { const [u, v] = from[i]; return [[x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]]; });
  for (let i = 0; i < 8; i++) { const p = A.slice(i).reduce((b, r, k) => (Math.abs(r[i]) > Math.abs(A[b][i]) ? k + i : b), i); [A[i], A[p]] = [A[p], A[i]]; for (let j = 0; j < 8; j++) if (j !== i) { const f = A[j][i] / A[i][i]; for (let k = i; k < 9; k++) A[j][k] -= f * A[i][k]; } }
  return A.map((r, i) => r[8] / r[i]);
}
/** `lamp` changes the light in the photo before anything else sees it, and `ready` is how the app gets it ready. */
export async function photo(d: Drawing, step: number, hole?: Hole, size = SIZE, lamp?: (px: Buffer, w: number, h: number) => void, ready = (px: Buffer) => { clearer(px, 3, Number(process.env.BY ?? 1.35)); }, turn = TURN) {
  const r = rng(SEED * 1009 + step * 31 + d.id.charCodeAt(0)), blank = Buffer.alloc(C * C, 255), get = (s: number) => (s < 0 ? Promise.resolve(blank) : cell(d, s, 0)), ink = await get(step), old = hole ? await get(step - 1) : ink, h = tilt(swing(QUADS[(SEED + DRAWINGS.indexOf(d)) % 2], turn)), b = Buffer.alloc(W * H * 3), p = Array.from({ length: 6 }, () => r() * 7), light = 0.72 + r() * 0.16;
  const at = (g: Buffer, x: number, y: number) => { const i = Math.min(C - 2, x | 0), j = Math.min(C - 2, y | 0), u = x - i, v = y - j; return (g[j * C + i] * (1 - u) + g[j * C + i + 1] * u) * (1 - v) + (g[(j + 1) * C + i] * (1 - u) + g[(j + 1) * C + i + 1] * u) * v; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const w = h[6] * x + h[7] * y + 1, u = (h[0] * x + h[1] * y + h[2]) / w, v = (h[3] * x + h[4] * y + h[5]) / w, i = (y * W + x) * 3, shade = 1.0 - 0.2 * (x / W) - 0.1 * (y / H), n = (r() - 0.5) * 9;
    if (u > -0.06 && u < 1.06 && v > -0.06 && v < 1.06) {
      const X = (u - LEFT) / SMALL + 0.007 * Math.sin(v * 9 + p[0]) + 0.004 * Math.sin(v * 23 + p[1]) + 0.004 * Math.sin(u * 17 + p[2]), Y = (v - TOP) / SMALL + 0.007 * Math.sin(u * 8 + p[3]) + 0.004 * Math.sin(u * 21 + p[4]) + 0.004 * Math.sin(v * 15 + p[5]), on = X >= 0 && Y >= 0 && X < 1 && Y < 1;
      const k = 1 - (on ? 1 - at(hole?.at(X, Y) ? old : ink, X * C, Y * C) / 255 : 0) * light; b[i] = 238 * k * shade + n; b[i + 1] = 235 * k * shade + n; b[i + 2] = 226 * k * shade + n;
    } else { const g = 13 * Math.sin(y * 0.9 + 3 * Math.sin(x * 0.004) + 2 * Math.sin(y * 0.11)); b[i] = (150 + g) * shade + n; b[i + 1] = (112 + g) * shade + n; b[i + 2] = (78 + g * 0.8) * shade + n; }
  }
  const { data, info } = await sharp(b, { raw: { width: W, height: H, channels: 3 } }).blur(0.7).resize(size).raw().toBuffer({ resolveWithObject: true }); lamp?.(data, info.width, info.height); if (!process.env.PLAIN) ready(data);
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } }).jpeg({ quality: 85 }).toBuffer();
}
