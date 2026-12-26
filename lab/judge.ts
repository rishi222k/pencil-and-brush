// What can the looking model tell about shading? Pretend pages with known answers: a ball shaded on one side, in a bright or a dim room.
// It asks Gemma the three things a shading lesson would want to know. These are drawn strokes and a pretend camera, NOT real pencil.
// Run: node --no-warnings lab/judge.ts pages     draws them to lab/out/judge      node --no-warnings lab/judge.ts ask     about ₹8, needs SARVAM_API_KEY
//      node --no-warnings lab/judge.ts score     node --no-warnings lab/judge.ts photos <folder>     asks about real photos, one line each
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import type { Pt, Quad } from "../src/live/page.ts";
import { straighten } from "../src/lib/paper.ts";
import { rng, Sim, type Path } from "./sim.ts";
const DIR = "lab/out/judge"; mkdirSync(DIR, { recursive: true });
const SIDES = ["left", "right", "top", "bottom"] as const, WAYS = ["upright", "flat", "rising to the right", "falling to the right"] as const, ROOMS = ["bright", "dim"] as const;
type Truth = { id: number; room: (typeof ROOMS)[number]; side: (typeof SIDES)[number]; way: (typeof WAYS)[number]; strong: boolean; kept: boolean };
type Said = { darkest: string; strokes: string; light_side: string; contrast: string };
/** Every room, side and strength once, with the direction and the light side spread evenly over them. */
const plan: Truth[] = ROOMS.flatMap((room, a) => SIDES.flatMap((side, b) => [true, false].flatMap((strong, c) => [0, 1, 2].map((d) => ({ id: a * 24 + b * 6 + c * 3 + d, room, side, strong, way: WAYS[(b + c + d + a) % 4], kept: d !== 1 })))));
const ANGLE = { upright: 90, flat: 0, "rising to the right": -45, "falling to the right": 45 } as const, FROM = { left: [-1, 0], right: [1, 0], top: [0, -1], bottom: [0, 1] } as const;

/** An A5 sheet as a phone on a stand sees it: a real camera's perspective, so straightening it gives the right shape back. */
function sheet(r: () => number): Quad { const tilt = r() * 0.6, c = Math.cos(tilt), s = Math.sin(tilt), turn = (r() - 0.5) * 0.2, a = Math.cos(turn), b = Math.sin(turn); return ([[-240, -340], [240, -340], [240, 340], [-240, 340]] as Pt[]).map(([x, y]) => { const X = x * a - y * b, Y = x * b + y * a, z = 1120 - Y * s; return [640 + (1024 * X) / z, 360 + (1024 * Y * c) / z] as Pt; }) as Quad; }
function page(t: Truth) {
  const r = rng(7100 + t.id), cx = 240, cy = 330, R = 165, circle: Path = Array.from({ length: 80 }, (_, i) => [cx + Math.cos(i * 0.0795) * R, cy + Math.sin(i * 0.0795) * R] as Pt), paths = [circle], press = [0.9];
  const a = (ANGLE[t.way] * Math.PI) / 180, [dx, dy] = [Math.cos(a), Math.sin(a)], [fx, fy] = FROM[t.side];
  // Parallel strokes. The dark side gets them close and pressed hard, the middle fewer and lighter, and the light side none unless it was not kept.
  for (let o = -R; o <= R; o += 7) { let run: Pt[] = [], hard = 0; const end = () => { if (run.length > 4) { paths.push(run); press.push(hard); } run = []; };
    for (let s = -R; s <= R; s += 3) { const x = -dy * o + dx * s + (r() - 0.5), y = dx * o + dy * s + (r() - 0.5), inside = Math.hypot(x, y) < R - 4, deep = (x * fx + y * fy) / R, p = !inside ? 0 : deep > 0.3 ? (t.strong ? 1 : 0.42) : deep > -0.25 ? (t.strong ? 0.38 : 0.2) : t.kept ? 0 : t.strong ? 0.38 : 0.2; if (p !== hard || !p) { end(); hard = p; } if (p) run.push([cx + x, cy + y]); } end(); }
  const dim = t.room === "dim", sim = new Sim(paths, { press, quad: sheet(r), dark: 0.75, pen: 2.4, noise: dim ? 9 : 3, light: dim ? 0.7 : 0.15, seed: t.id, speed: 1e6, rest: 0 }, paths.length), f = sim.frame(1), k = dim ? 0.42 : 1, b = Buffer.alloc(1280 * 720 * 3);
  for (let i = 0; i < 1280 * 720; i++) for (let j = 0; j < 3; j++) b[i * 3 + j] = Math.min(255, f.data[i * 4 + j] * k * (dim ? [1.12, 1, 0.8][j] : 1)); const w = 1280, h = 720, data = new Uint8ClampedArray(w * h * 4).fill(255); for (let i = 0; i < w * h; i++) for (let j = 0; j < 3; j++) data[i * 4 + j] = b[i * 3 + j];
  const flat = straighten({ data, width: w, height: h }); // what the app itself sends: the page alone, or the whole picture when it is not sure of the edges
  return sharp(flat ? Buffer.from(flat.data.buffer) : b, { raw: flat ? { width: flat.width, height: flat.height, channels: 4 } : { width: w, height: h, channels: 3 } }).removeAlpha();
}
const ASK = `This photo shows a pencil drawing on paper, taken with a phone. Someone is learning to shade. The room may be dim, and the paper itself may have a shadow on it: ignore that and answer only about the pencil marks inside the drawing. Return JSON.
- darkest: which side of the drawn object carries the darkest pencil shading, seen in the photo.
- strokes: the main direction of the shading strokes. "rising to the right" is like /, "falling to the right" is like \\.
- light_side: "left alone" if the side opposite the darkest one is bare paper, "shaded" if there are strokes there too.
- contrast: "strong" if the darkest part is clearly much darker than the rest, "weak" if all of it is pale.
Answer "can't tell" whenever you are not sure.`;
const one = (...v: string[]) => ({ type: "string", enum: [...v, "can't tell"] }), SHAPE = { type: "object", additionalProperties: false, required: ["darkest", "strokes", "light_side", "contrast"], properties: { darkest: one(...SIDES), strokes: one(...WAYS, "no clear direction"), light_side: one("left alone", "shaded"), contrast: one("strong", "weak") } };
async function ask(file: string): Promise<Said & { ms: number }> {
  const { sarvam, wait } = await import("./voice/key.ts"), url = "data:image/jpeg;base64," + (await sharp(file).rotate().resize(960, 960, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 85 }).toBuffer()).toString("base64");
  for (let n = 0; ; n++) try { const t = performance.now(), j = (await (await sarvam("/v2/chat/completions", { model: "gemma4", temperature: 0, max_tokens: 120, response_format: { type: "json_schema", json_schema: { name: "shading", strict: true, schema: SHAPE } }, messages: [{ role: "user", content: [{ type: "text", text: ASK }, { type: "image_url", image_url: { url } }] }] })).json()) as { choices: { message: { content: string } }[] }; return { ...JSON.parse(j.choices[0].message.content), ms: Math.round(performance.now() - t) }; } catch (e) { if (n > 3) throw e; await wait(4000 * (n + 1)); }
}
const [, , mode, folder] = process.argv, name = (t: Truth) => `${DIR}/ball-${String(t.id).padStart(2, "0")}`;
if (mode === "pages") { for (const t of plan) await page(t).jpeg({ quality: 88 }).toFile(`${name(t)}.jpg`); console.log(plan.length, "pages drawn"); }
if (mode === "ask") { const jobs = plan.filter((t) => !existsSync(`${name(t)}.json`)); await Promise.all([0, 1, 2].map(async () => { for (let t; (t = jobs.shift()); ) writeFileSync(`${name(t)}.json`, JSON.stringify(await ask(`${name(t)}.jpg`))); })); }
if (mode === "photos") for (const f of readdirSync(folder).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).sort()) console.log(f, JSON.stringify(await ask(`${folder}/${f}`)));
if (mode === "ask" || mode === "score") {
  const rows = plan.filter((t) => existsSync(`${name(t)}.json`)).map((t) => ({ ...t, said: JSON.parse(readFileSync(`${name(t)}.json`, "utf8")) as Said & { ms: number } }));
  const asks: [string, (r: (typeof rows)[number]) => string, (r: (typeof rows)[number]) => string][] = [["darkest side", (r) => r.side, (r) => r.said.darkest], ["stroke direction", (r) => r.way, (r) => r.said.strokes], ["light side", (r) => (r.kept ? "left alone" : "shaded"), (r) => r.said.light_side], ["strong or weak", (r) => (r.strong ? "strong" : "weak"), (r) => r.said.contrast]];
  for (const [what, truth, said] of asks) { const tell = (l: typeof rows) => `${l.filter((r) => said(r) === truth(r)).length}/${l.length} right, ${l.filter((r) => said(r) === "can't tell").length} can't tell`; console.log(what.padEnd(17), ...ROOMS.map((room) => `| ${room}: ${tell(rows.filter((r) => r.room === room))}`), `| strong: ${tell(rows.filter((r) => r.strong))} | weak: ${tell(rows.filter((r) => !r.strong))}`); const wrong: Record<string, number> = {}; for (const r of rows) if (said(r) !== truth(r)) { const k = `${truth(r)} -> ${said(r)}`; wrong[k] = (wrong[k] ?? 0) + 1; } console.log("                  mistakes:", Object.entries(wrong).map(([k, n]) => `${k} x${n}`).join(", ") || "none"); }
  const ms = rows.map((r) => r.said.ms).sort((a, b) => a - b); console.log("middle answer", ms[ms.length >> 1], "ms, slowest", ms.at(-1), "ms");
}
