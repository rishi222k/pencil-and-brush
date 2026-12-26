// The careful look, exactly as the app asks for it, on every step of every drawing: once with the step on the page, once without it.
// The page is the book's own picture in pencil grey, a little turned, on lit and grainy paper. That is the easiest page there could be, not a real person's drawing.
// Run: node --no-warnings --experimental-transform-types --import ./lab/resolve.mjs lab/steps.ts [ask|score] [fish,frog-5]     (SEED=1 turns the pages another way, STEPS=name keeps the results apart)     All of it is about 200 looks, or ₹30.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { BOOK, PRACTICE, type Drawing } from "../src/lib/lessons.ts";
import { look } from "../src/server/sarvam.ts";
import { rng } from "./sim.ts";
import { key, wait } from "./voice/key.ts";
process.env.SARVAM_API_KEY = key; const DIR = `lab/out/${process.env.STEPS ?? "steps"}`; mkdirSync(DIR, { recursive: true });
const W = 565, H = 800, SIZE = 470; type Box = [number, number, number, number];
const cell = async (id: string, step: number, row: number, px: number) => { const f = `public/lessons/${id}.webp`, c = (await sharp(f).metadata()).height! / 2; return sharp(f).extract({ left: step * c, top: row * c, width: c, height: c }).flatten({ background: "#fff" }).resize(px).greyscale().raw().toBuffer(); };
/** What the app shows the model: earlier lines faint, this step's lines dark. */
async function seen(d: Drawing, step: number) {
  const all = await cell(d.id, step, 0, 640), now = await cell(d.id, step, 1, 640), plain = step === 0 || d.stages[step].tidy, out = Buffer.from(all.map((v, i) => (plain ? v : Math.min(255 - (255 - v) * 0.3, now[i]))));
  return "data:image/jpeg;base64," + (await sharp(out, { raw: { width: 640, height: 640, channels: 1 } }).jpeg({ quality: 85 }).toBuffer()).toString("base64");
}
/** `step` of -1 is a bare sheet. Also gives the place on the page of the lines that `next` adds. */
async function paper(d: Drawing, step: number, next: number, seed: number) {
  const r = rng(seed), ink = step < 0 ? Buffer.alloc(SIZE * SIZE, 255) : await cell(d.id, step, 0, SIZE), add = await cell(d.id, next, 1, SIZE), turn = (r() - 0.5) * 0.14, c = Math.cos(turn), s = Math.sin(turn), cx = W / 2 + (r() - 0.5) * 40, cy = H / 2 + (r() - 0.5) * 120, warm = 0.86 + r() * 0.1, b = Buffer.alloc(W * H * 3), box: Box = [1, 1, 0, 0];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = Math.round((x - cx) * c + (y - cy) * s + SIZE / 2), v = Math.round(-(x - cx) * s + (y - cy) * c + SIZE / 2), on = u >= 0 && v >= 0 && u < SIZE && v < SIZE, dark = on ? (1 - ink[v * SIZE + u] / 255) * (0.55 + r() * 0.2) : 0, l = (228 - 40 * (x / W) - 25 * (y / H)) * (1 - dark) + (r() - 0.5) * 12;
    if (on && add[v * SIZE + u] < 128) { box[0] = Math.min(box[0], x / W); box[1] = Math.min(box[1], y / H); box[2] = Math.max(box[2], x / W); box[3] = Math.max(box[3], y / H); }
    b[(y * W + x) * 3] = l; b[(y * W + x) * 3 + 1] = l * 0.98; b[(y * W + x) * 3 + 2] = l * warm;
  }
  return { image: "data:image/jpeg;base64," + (await sharp(b, { raw: { width: W, height: H, channels: 3 } }).jpeg({ quality: 85 }).toBuffer()).toString("base64"), box };
}
type Row = { id: string; step: number; done: boolean; view: string; matches: boolean; note: string; near: boolean };
const pick = process.argv[3]?.split(","), jobs = [...BOOK, ...PRACTICE].flatMap((d) => d.stages.flatMap((_, step) => (!pick || pick.includes(d.id) || pick.includes(`${d.id}-${step + 1}`) ? [true, false].map((done) => ({ d, step, done })) : []))), file = (j: (typeof jobs)[number]) => `${DIR}/${j.d.id}-${j.step + 1}-${j.done ? "with" : "without"}.json`;
if (process.argv[2] !== "score") { const todo = jobs.filter((j) => !existsSync(file(j))); await Promise.all([0, 1].map(async () => { for (let j; (j = todo.shift()); ) { const { d, step, done } = j, p = await paper(d, done ? step : step - 1, step, Number(process.env.SEED ?? 0) * 1009 + step * 31 + d.id.length * 7 + d.id.charCodeAt(0)); if (process.argv[2] === "show") { writeFileSync(file(j).replace("json", "jpg"), Buffer.from(p.image.split(",")[1], "base64")); continue; }
  for (let n = 0; ; n++) try { const r = await look({ drawing: d, stage: d.stages[step], seen: await seen(d, step), paper: p.image }), [a, b, c, e] = p.box; writeFileSync(file(j), JSON.stringify({ id: d.id, step: step + 1, done, view: r.view, matches: r.matches, note: r.note, near: r.x > a - 0.06 && r.x < c + 0.06 && r.y > b - 0.06 && r.y < e + 0.06 } satisfies Row)); break; } catch (e) { if (n > 4) throw e; await wait(4000 * (n + 1)); } } })); }
if (process.argv[2] !== "show") {
  const rows = jobs.filter((j) => existsSync(file(j))).map((j) => JSON.parse(readFileSync(file(j), "utf8")) as Row), tidy = (r: Row) => !!jobs.find((j) => j.d.id === r.id)!.d.stages[r.step - 1].tidy, yes = rows.filter((r) => r.done), no = rows.filter((r) => !r.done && !tidy(r)), found = no.filter((r) => !r.matches || r.view === "nothing_yet");
  console.log(`step on the page: accepted ${yes.filter((r) => r.matches).length} of ${yes.length} | step not there: noticed ${found.length} of ${no.length}, ring on the missing part ${found.filter((r) => r.view === "clear" && r.near).length} of ${found.filter((r) => r.view === "clear").length}`);
  for (const r of yes.filter((r) => !r.matches)) console.log("  sent back a finished step:", r.id, r.step, r.view, "|", r.note); for (const r of no.filter((r) => !found.includes(r))) console.log("  let a missing step pass:  ", r.id, r.step, "|", r.note);
}
