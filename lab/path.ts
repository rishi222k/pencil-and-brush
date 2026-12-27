// Can the vision model follow the drawings on the path? The live look, exactly as the app asks for it, on every step of every drawing:
// with the step on the page, with only the step before it, and for some steps with one part left out. It should let the first pass, and name what is missing in the others.
// The pages are our own pictures: bent a little, drawn lighter, tilted, on a wooden table in uneven light. Easier than a real person's page, so read the result as a lower bar.
// Run: node --no-warnings --experimental-transform-types --import ./lab/resolve.mjs lab/path.ts [ask|score|show] [pear,eye-3]     (SEED=1 tilts the pages another way, SIZE=1280 sends a larger photo than the app does, PLAIN=1 leaves the photo as the camera took it, BY=1.7 makes it clearer than the app does, SMALL=0.65 draws it smaller and to one side)     All of it is about 60 looks, or ₹9.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { clearer, CLOSE, PHOTO } from "../src/lib/camera.ts";
import { DRAWINGS, type Drawing } from "../src/lib/lessons.ts";
import { LIVE } from "../src/live/books.ts";
import { SAYS } from "../src/live/says.ts";
import { lookAtParts } from "../src/server/sarvam.ts";
import { rng } from "./sim.ts";
import { key, wait } from "./voice/key.ts";
process.env.SARVAM_API_KEY = key; const SEED = Number(process.env.SEED ?? 0), SIZE = Number(process.env.SIZE ?? PHOTO), DIR = `lab/out/path-${SEED}-${SIZE}${process.env.TAG ?? ""}`; mkdirSync(DIR, { recursive: true });
const W = 1280, H = 960, C = 560; const SMALL = Number(process.env.SMALL ?? 1), LEFT = (1 - SMALL) * 0.25, TOP = (1 - SMALL) * 0.7;
const cell = async (d: Drawing, step: number, row: number, px = C) => sharp(`public/lessons/${d.id}.webp`).extract({ left: step * C, top: row * C, width: C, height: C }).flatten({ background: "#fff" }).resize(px).greyscale().raw().toBuffer();
/** What the app shows the model: earlier lines faint, this step's lines dark. The same as src/lib/picture.ts, but a browser draws it a little differently, and that alone can change an answer. SEEN=folder uses pictures saved from the app. */
async function seen(d: Drawing, step: number) {
  if (process.env.SEEN) return "data:image/jpeg;base64," + readFileSync(`${process.env.SEEN}/${d.id}-${step + 1}.jpg`).toString("base64");
  const all = await cell(d, step, 0, 640), now = await cell(d, step, 1, 640), plain = step === 0 || d.stages[step].tidy, out = Buffer.from(all.map((v, i) => (plain ? v : Math.min(255 - (255 - v) * 0.3, now[i]))));
  return "data:image/jpeg;base64," + (await sharp(out, { raw: { width: 640, height: 640, channels: 1 } }).jpeg({ quality: 85 }).toBuffer()).toString("base64");
}
/** Part left out: which one it is, and where it sits in the picture, from 0 to 1. Inside that area the page is still at the step before. */
type Hole = { step: number; part: number; at: (x: number, y: number) => boolean };
const SHAFT = [[214, 1012], [262, 880], [346, 726], [462, 566], [606, 416], [770, 292], [902, 222]].map(([x, y]) => [x / 1100, y / 1100]);
/** How far a spot is from the middle line of the feather. Below nought is the upper left side. */
const fromShaft = (x: number, y: number) => SHAFT.slice(1).map(([bx, by], i) => { const [ax, ay] = SHAFT[i], ux = bx - ax, uy = by - ay, t = Math.min(1, Math.max(0, ((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy))); return Math.hypot(x - ax - t * ux, y - ay - t * uy) * Math.sign(ux * (y - ay) - uy * (x - ax)); }).reduce((a, b) => (Math.abs(b) < Math.abs(a) ? b : a));
const HOLES: Record<string, Hole[]> = {
  pear: [{ step: 1, part: 2, at: (x, y) => y < 0.385 || Math.abs(Math.hypot(x - 0.442, y - 0.299) - 0.124) < 0.02 }, { step: 2, part: 2, at: (_, y) => y < 0.178 }, { step: 3, part: 2, at: (x, y) => y > 0.6 && Math.hypot((x - 0.4) / 0.2473, (y - 0.5955) / 0.24) > 1.02 }, { step: 5, part: 2, at: (_, y) => y < 0.178 }],
  feather: [{ step: 1, part: 2, at: (x, y) => Math.abs(fromShaft(x, y)) > 0.02 }, { step: 3, part: 2, at: (x, y) => fromShaft(x, y) > 0.008 }, { step: 5, part: 3, at: (x, y) => x < 0.4 && y > 0.56 }],
  shell: [{ step: 1, part: 2, at: (x, y) => x + y < 0.62 }],
  eye: [{ step: 2, part: 2, at: (x, y) => Math.hypot(x - 0.5, y - 0.505) < 0.075 }, { step: 3, part: 1, at: (_, y) => y < 0.375 }, { step: 7, part: 2, at: (_, y) => y > 0.6 }],
};
const QUADS = [[[300, 70], [1010, 110], [1120, 900], [170, 860]], [[250, 150], [960, 60], [1130, 800], [330, 930]]];
/** Solves for the tilt that puts the page's four corners on the table. */
function tilt(q: number[][]) {
  const from = [[-0.06, -0.06], [1.06, -0.06], [1.06, 1.06], [-0.06, 1.06]], A = q.flatMap(([x, y], i) => { const [u, v] = from[i]; return [[x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]]; });
  for (let i = 0; i < 8; i++) { const p = A.slice(i).reduce((b, r, k) => (Math.abs(r[i]) > Math.abs(A[b][i]) ? k + i : b), i); [A[i], A[p]] = [A[p], A[i]]; for (let j = 0; j < 8; j++) if (j !== i) { const f = A[j][i] / A[i][i]; for (let k = i; k < 9; k++) A[j][k] -= f * A[i][k]; } }
  return A.map((r, i) => r[8] / r[i]);
}
async function photo(d: Drawing, step: number, hole?: Hole, size = SIZE) {
  const r = rng(SEED * 1009 + step * 31 + d.id.charCodeAt(0)), blank = Buffer.alloc(C * C, 255), get = (s: number) => (s < 0 ? Promise.resolve(blank) : cell(d, s, 0)), ink = await get(step), old = hole ? await get(step - 1) : ink, h = tilt(QUADS[(SEED + d.level) % 2]), b = Buffer.alloc(W * H * 3), p = Array.from({ length: 6 }, () => r() * 7), light = 0.72 + r() * 0.16;
  const at = (g: Buffer, x: number, y: number) => { const i = Math.min(C - 2, x | 0), j = Math.min(C - 2, y | 0), u = x - i, v = y - j; return (g[j * C + i] * (1 - u) + g[j * C + i + 1] * u) * (1 - v) + (g[(j + 1) * C + i] * (1 - u) + g[(j + 1) * C + i + 1] * u) * v; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const w = h[6] * x + h[7] * y + 1, u = (h[0] * x + h[1] * y + h[2]) / w, v = (h[3] * x + h[4] * y + h[5]) / w, i = (y * W + x) * 3, shade = 1.0 - 0.2 * (x / W) - 0.1 * (y / H), n = (r() - 0.5) * 9;
    if (u > -0.06 && u < 1.06 && v > -0.06 && v < 1.06) {
      const X = (u - LEFT) / SMALL + 0.007 * Math.sin(v * 9 + p[0]) + 0.004 * Math.sin(v * 23 + p[1]) + 0.004 * Math.sin(u * 17 + p[2]), Y = (v - TOP) / SMALL + 0.007 * Math.sin(u * 8 + p[3]) + 0.004 * Math.sin(u * 21 + p[4]) + 0.004 * Math.sin(v * 15 + p[5]), on = X >= 0 && Y >= 0 && X < 1 && Y < 1;
      const k = 1 - (on ? 1 - at(hole?.at(X, Y) ? old : ink, X * C, Y * C) / 255 : 0) * light; b[i] = 238 * k * shade + n; b[i + 1] = 235 * k * shade + n; b[i + 2] = 226 * k * shade + n;
    } else { const g = 13 * Math.sin(y * 0.9 + 3 * Math.sin(x * 0.004) + 2 * Math.sin(y * 0.11)); b[i] = (150 + g) * shade + n; b[i + 1] = (112 + g) * shade + n; b[i + 2] = (78 + g * 0.8) * shade + n; }
  }
  const { data, info } = await sharp(b, { raw: { width: W, height: H, channels: 3 } }).blur(0.7).resize(size).raw().toBuffer({ resolveWithObject: true }); if (!process.env.PLAIN) clearer(data, 3, Number(process.env.BY ?? 1.35));
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } }).jpeg({ quality: 85 }).toBuffer();
}
type Row = { id: string; step: number; kind: "done" | "before" | "without"; part: number; there: boolean; all?: boolean; view: string; note: string; ms: number };
const pick = process.argv[3]?.split(","), jobs = DRAWINGS.flatMap((d) => d.stages.flatMap((_, i) => [{ d, i, kind: "done" as const, hole: undefined }, { d, i, kind: "before" as const, hole: undefined }, ...(HOLES[d.id] ?? []).filter((h) => h.step === i + 1).map((hole) => ({ d, i, kind: "without" as const, hole }))])).filter((j) => !pick || pick.includes(j.d.id) || pick.includes(`${j.d.id}-${j.i + 1}`)), file = (j: (typeof jobs)[number]) => `${DIR}/${j.d.id}-${j.i + 1}-${j.kind}${j.hole?.part ?? ""}`;
const mode = process.argv[2] ?? "ask";
if (mode !== "score") {
  const todo = jobs.filter((j) => mode === "show" || !existsSync(file(j) + ".json"));
  await Promise.all([0, 1, 2].map(async () => { for (let j; (j = todo.shift()); ) {
    const near = LIVE[j.d.id].near?.[j.i], img = await photo(j.d, j.kind === "before" ? j.i - 1 : j.i, j.hole, near ? Math.max(SIZE, CLOSE) : SIZE); writeFileSync(file(j) + ".jpg", img); if (mode === "show") continue;
    for (let n = 0; ; n++) try { const t = performance.now(), r = await lookAtParts({ drawing: j.d, stage: j.d.stages[j.i], parts: LIVE[j.d.id].parts[j.i], near, seen: await seen(j.d, j.i), paper: "data:image/jpeg;base64," + img.toString("base64") }); writeFileSync(file(j) + ".json", JSON.stringify({ id: j.d.id, step: j.i + 1, kind: j.kind, part: j.hole?.part ?? 0, there: r.there, all: r.done === 1 && !r.off, view: r.view, note: r.note, ms: Math.round(performance.now() - t) } satisfies Row)); break; } catch (e) { if (n > 3) throw e; await wait(4000 * (n + 1)); }
  } }));
}
if (mode !== "show") {
  const rows = jobs.filter((j) => existsSync(file(j) + ".json")).map((j) => JSON.parse(readFileSync(file(j) + ".json", "utf8")) as Row), of = (k: Row["kind"]) => rows.filter((r) => r.kind === k), named = (r: Row) => { const p = SAYS[r.id][r.step - 1].parts[r.part - 1]; return [p.add, p.more, p.fix].includes(r.note); };
  const line = (id?: string) => { const f = (k: Row["kind"]) => of(k).filter((r) => !id || r.id === id); return `${(id ?? "all").padEnd(8)} finished step let through ${f("done").filter((r) => r.there).length} of ${f("done").length} | step not drawn yet noticed ${f("before").filter((r) => !r.there).length} of ${f("before").length} | one part left out noticed ${f("without").filter((r) => !r.there).length} of ${f("without").length}, and named ${f("without").filter(named).length}`; };
  for (const d of DRAWINGS) if (rows.some((r) => r.id === d.id)) console.log(line(d.id)); console.log(line()); const ms = rows.map((r) => r.ms).sort((a, b) => a - b); console.log(`time for a look: middle ${ms[ms.length >> 1]} ms, slowest ${ms.at(-1)} ms`);
  for (const r of rows) if (r.kind === "done" ? !r.there : r.there || (r.kind === "without" && !named(r))) console.log(`  ${r.id} ${r.step} ${r.kind}${r.part ? " part " + r.part : ""}: ${r.view}, ${r.there ? "let through" : "sent back"} | ${r.note}`);
}
