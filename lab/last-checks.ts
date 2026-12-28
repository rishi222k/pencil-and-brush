// Three wordings and rules from the test sessions, asked of the real model before and after: the soft shading of the Shell, its shadow on the table, and a top of the Box that is called lopsided.
// The pages are our own lesson pictures on a sheet under a lamp, seen by a camera. No real hand drew them.
// Run: node --no-warnings --experimental-transform-types --import ./lab/resolve.mjs lab/last-checks.ts [show|ask|score]
// One question at a time, at most 8 a minute and 60 in all. Answers are kept, so a second run asks only for what is missing. SARVAM_API_KEY comes from ../plainsight/.env.local.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { clearer } from "../src/lib/camera.ts";
import { drawing } from "../src/lib/lessons.ts";
import { boxShape, type Corners } from "../src/live/shape.ts";
import { mapTo, through, type Quad } from "../src/live/page.ts";
import { cell, N, reference, svg } from "./notice-pages.ts";
import { box, WRONG } from "./shape-pages.ts";
import { rng } from "./sim.ts";
const DIR = "lab/out/last-checks", MOST = 60, GAP = 7600; mkdirSync(DIR, { recursive: true });

/** The page up to this step, with only some of its parts drawn. The lesson's own strokes say where each part is. */
async function drawnParts(id: string, step: number, parts: number[]) {
  const guide = JSON.parse(readFileSync(`public/guides/${id}.json`, "utf8")) as { w: number; lines: number[][] }[][], k = N / 1000;
  const lines = parts.flatMap((p) => guide[step][p].lines.map((l) => `<polyline points="${l.map((v) => v * k).join(" ")}" stroke-width="${guide[step][p].w * 1.25 * k}"/>`)).join("");
  const mask = await sharp({ create: { width: N, height: N, channels: 3, background: "#000" } }).composite([{ input: svg(`<g fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round">${lines}</g>`) }]).greyscale().raw().toBuffer();
  const [was, now] = await Promise.all([step - 1, step].map((s) => cell(id, s).then((b) => sharp(b).greyscale().raw().toBuffer()))), out = Buffer.from(was.map((v, i) => Math.round(v + ((Math.min(v, now[i]) - v) * mask[i]) / 255)));
  return sharp(out, { raw: { width: N, height: N, channels: 1 } }).png().toBuffer();
}
/** Where the four corners of the sheet are in the photo: from above, from above with a smaller drawing, and leaning in from two sides. */
const VIEWS: { quad: Quad; big: number }[] = [
  { quad: [[60, 60], [900, 66], [896, 662], [64, 656]], big: 0.92 }, { quad: [[110, 80], [850, 70], [862, 640], [96, 630]], big: 0.62 },
  { quad: [[190, 120], [770, 120], [900, 640], [60, 640]], big: 0.9 }, { quad: [[140, 70], [840, 150], [890, 660], [50, 560]], big: 0.85 },
];
/** A sideways sheet on a wooden table, as the app sends it. */
async function photo(art: Buffer, view: number, seed: number) {
  const W = 960, H = 720, PX = 1200, PY = 850, { quad, big } = VIEWS[view], side = PY * big, left = (PX - side) / 2, top = (PY - side) / 2, r = rng(seed * 97 + view), ink = await sharp(art).greyscale().raw().toBuffer(), hard = 0.75 + r() * 0.2, p = [r() * 7, r() * 7, r() * 7];
  const m = mapTo(quad, PX, PY), [a, b, c, d, e, f, g, h, i] = m, back = [e * i - f * h, c * h - b * i, b * f - c * e, f * g - d * i, a * i - c * g, c * d - a * f, d * h - e * g, b * g - a * h, a * e - b * d], out = Buffer.alloc(W * H * 3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const [u, v] = through(back, x, y), on = u >= 0 && v >= 0 && u < PX && v < PY, j = (y * W + x) * 3, lamp = 1 - 0.18 * (x / W) - 0.1 * (y / H), n = (r() - 0.5) * 9, wood = 13 * Math.sin(y * 0.9 + 3 * Math.sin(x * 0.004));
    const X = ((u - left) / side) * N + 3 * Math.sin(v / 90 + p[0]) + 1.5 * Math.sin(u / 37 + p[1]), Y = ((v - top) / side) * N + 3 * Math.sin(u / 95 + p[2]), dark = on && X >= 0 && Y >= 0 && X < N - 1 && Y < N - 1 ? (1 - ink[(Y | 0) * N + (X | 0)] / 255) * hard : 0;
    const base = on ? [238, 235, 226] : [150 + wood, 112 + wood, 78 + wood]; for (let q = 0; q < 3; q++) out[j + q] = Math.max(0, Math.min(255, base[q] * (1 - dark) * lamp + n));
  }
  const { data, info } = await sharp(out, { raw: { width: W, height: H, channels: 3 } }).blur(0.6).raw().toBuffer({ resolveWithObject: true }); clearer(data, info.channels);
  return sharp(data, { raw: info }).jpeg({ quality: 85 }).toBuffer();
}
const url = (b: Buffer, kind = "jpeg") => `data:image/${kind};base64,${b.toString("base64")}`;

const RINGS = "shading on the smaller rings near the tip", BODY = "shading on the big round body that goes softly from light to dark", SOFT = "shading on the big round body in more than one grey: clearly darker at the lower right, and fading softly to bright paper at the upper left";
const GREY = ["pencil shading on the lower right side of the big round body", "pencil shading inside the opening"], TABLE = "a pencil shadow on the table, to the lower right of the shell", PATCH = "the shell's own shadow, drawn in pencil: a grey patch on the paper outside the shell, under it and to its lower right. If the paper there is bare, this part is not there";
type Page = { name: string; art: () => Promise<Buffer>; good: boolean };
const soft: Page[] = [{ name: "done", art: () => cell("shell", 4), good: true }, { name: "flat grey, nothing new", art: () => cell("shell", 3), good: false }], shadow: Page[] = [{ name: "done", art: () => cell("shell", 3), good: true }, { name: "no shadow on the table", art: () => drawnParts("shell", 3, [0, 1]), good: false }];
type Job = { set: "soft" | "shadow" | "box"; how: string; page: Page; view: number; seed: number; step?: number; parts?: string[]; above?: true };
const looks = (set: "soft" | "shadow", step: number, page: Page, how: string, parts: string[], times: number): Job[] => Array.from({ length: times }, (_, i) => ({ set, step, page, how, parts, view: i % 4, seed: i + 1 }));
const boxes: { page: Page; view: number }[] = [...[0, 1, 2, 3].map((view) => ({ view, page: { name: "our own picture", art: () => cell("box", 0), good: true } })), { view: 0, page: { name: "good, a bit wobbly", art: box({ back: [545, 185], front: [508, 462], seed: 5 }), good: true } }, ...["top lopsided", "top pulled up at the back", "top squeezed on one side"].map((name, i) => ({ view: [0, 2, 3][i], page: { name, art: box(WRONG[name]), good: false } }))];
const jobs: Job[] = [
  ...looks("soft", 4, soft[0], "before", [BODY, RINGS], 2), ...looks("soft", 4, soft[0], "body only", [BODY], 4), ...looks("soft", 4, soft[1], "body only", [BODY], 4), ...looks("soft", 4, soft[0], "new words", [SOFT], 4), ...looks("soft", 4, soft[1], "new words", [SOFT], 4),
  ...looks("shadow", 3, shadow[1], "before", [...GREY, TABLE], 4), ...looks("shadow", 3, shadow[0], "before", [...GREY, TABLE], 2), ...looks("shadow", 3, shadow[1], "new words", [...GREY, PATCH], 6), ...looks("shadow", 3, shadow[0], "new words", [...GREY, PATCH], 6),
  ...boxes.flatMap(({ page, view }, i) => [{ set: "box" as const, how: "photo", page, view, seed: i + 1 }, { set: "box" as const, how: "from above", page, view, seed: i + 1, above: true as const }]),
];
const file = (j: Job) => `${DIR}/${[j.set, j.how, j.page.name, j.seed, j.view].join("-").replace(/[^a-z0-9]+/gi, "-")}`;
const mode = process.argv[2] ?? "show"; if (jobs.length > MOST) throw new Error(`${jobs.length} questions are too many`);
if (mode !== "score") {
  if (mode === "ask") process.env.SARVAM_API_KEY = (await import("./voice/key.ts")).key;
  const { corners, lookAtParts } = await import("../src/server/sarvam.ts"), { above } = await import("../src/server/second.ts"), d = drawing("shell")!; let asked = 0;
  for (const j of jobs) { if (existsSync(file(j) + ".json")) continue;
    const jpg = await photo(await j.page.art(), j.view, j.seed), paper = (j.above && (await above(url(jpg)))) || url(jpg); writeFileSync(file(j) + ".jpg", Buffer.from(paper.split(",")[1], "base64")); if (mode !== "ask") continue;
    if (asked++) await new Promise((ok) => setTimeout(ok, GAP));
    try { writeFileSync(file(j) + ".json", JSON.stringify(j.set === "box" ? await corners(paper) : await lookAtParts({ drawing: d, stage: d.stages[j.step!], parts: j.parts!, seen: url(await reference("shell", j.step!), "png"), paper }))); }
    catch (e) { console.log("no answer", file(j), e instanceof Error ? e.message : e); if (/ 40[123]$/.test(String(e))) break; } // it stays missing, and is never asked again by itself
  }
  console.log(mode === "ask" ? `${asked} questions asked` : `${jobs.length} pages drawn, nothing asked`);
}
for (const set of ["soft", "shadow"] as const) for (const how of new Set(jobs.filter((j) => j.set === set).map((j) => j.how))) for (const good of [true, false]) {
  const rows = jobs.filter((j) => j.set === set && j.how === how && j.page.good === good && existsSync(file(j) + ".json")).map((j) => JSON.parse(readFileSync(file(j) + ".json", "utf8")) as { there: boolean; need: string | null; technique?: string });
  if (rows.length) console.log(`${set.padEnd(7)} ${how.padEnd(10)} ${good ? "correct page" : "wrong page  "} called finished ${rows.filter((r) => r.there).length} of ${rows.length}   ${rows.map((r) => r.need ?? r.technique ?? "-").join(", ")}`);
}
for (const j of jobs.filter((j) => j.set === "box" && existsSync(file(j) + ".json"))) { const { at, wide } = JSON.parse(readFileSync(file(j) + ".json", "utf8")) as { at: Corners; wide: number }; console.log(`box     ${j.how.padEnd(10)} ${j.page.name.padEnd(26)} view ${j.view}   before: ${boxShape(at)?.join(", ") || "nothing to say"}   after: ${boxShape(at, wide)?.join(", ") || "nothing to say"}`); }
