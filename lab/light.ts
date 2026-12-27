// What poor light does to what the vision model sees. The pages from pages.ts, with a lamp shining on them, an arm's shadow, a dim room, or a shiny pencil in a hand lying across.
// The light is made up, so this shows what breaks, not how often it happens at a real table.
// Run: node --no-warnings --experimental-transform-types --import ./lab/resolve.mjs lab/light.ts [feather] [plain,glare,shadow,dim,pencil]     about ₹0.15 a look
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { CLOSE, lightOf } from "../src/lib/camera.ts";
import { DRAWINGS } from "../src/lib/lessons.ts";
import { LIVE } from "../src/live/books.ts";
import { lookAtParts } from "../src/server/sarvam.ts";
import { photo, seen, SIZE } from "./pages.ts";
import { rng } from "./sim.ts";
import { key } from "./voice/key.ts";
process.env.SARVAM_API_KEY = key; const [, , ids = "feather", which = "plain,glare,shadow,dim,pencil"] = process.argv, DIR = "lab/out/light"; mkdirSync(DIR, { recursive: true });
type Lamp = (px: Buffer, w: number, h: number) => void;
const each = (f: (x: number, y: number, v: number[]) => number[]): Lamp => (px, w, h) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 3, v = f(x / w, y / h, [px[i], px[i + 1], px[i + 2]]); px[i] = Math.max(0, Math.min(255, v[0])); px[i + 1] = Math.max(0, Math.min(255, v[1])); px[i + 2] = Math.max(0, Math.min(255, v[2])); } };
const LAMPS: Record<string, Lamp> = {
  plain: () => {},
  // A lamp opposite the camera: the paper burns out, and pencil marks shine and lose their dark.
  glare: each((x, y, v) => { const g = Math.exp(-(((x - 0.56) / 0.2) ** 2 + ((y - 0.42) / 0.26) ** 2)); return v.map((c) => c + (270 - c) * g * 0.9); }),
  shadow: each((x, y, v) => { const s = 1 / (1 + Math.exp((y - 0.5 - (x - 0.5) * 0.6) * -26)); return v.map((c) => c * (1 - 0.5 * s)); }),
  dim: (px) => { const r = rng(5); for (let i = 0; i < px.length; i++) px[i] = Math.max(0, px[i] * 0.3 + (r() - 0.5) * 16); },
  // A hand from the lower right with a dark pencil that has a bright line of light along it.
  pencil: each((x, y, v) => { const hand = ((x - 0.83) / 0.17) ** 2 + ((y - 0.93) / 0.22) ** 2 < 1, t = ((x - 0.52) * 0.24 + (y - 0.52) * 0.34) / (0.24 ** 2 + 0.34 ** 2), off = Math.abs((x - 0.52) * 0.34 - (y - 0.52) * 0.24) / Math.hypot(0.24, 0.34); if (hand) return [178, 128, 100]; return t > 0 && t < 1 && off < 0.012 ? (off < 0.0035 ? [255, 255, 255] : [40, 60, 46]) : v; }),
};
const jobs = ids.split(",").flatMap((id) => { const d = DRAWINGS.find((x) => x.id === id)!; return d.stages.flatMap((_, i) => which.split(",").flatMap((lamp) => (["done", "before"] as const).map((kind) => ({ d, i, lamp, kind })))); }), rows: { lamp: string; kind: string; ok: boolean; line: string }[] = [], light: Record<string, string[]> = {};
const todo = [...jobs]; await Promise.all([0, 1, 2].map(async () => { for (let j; (j = todo.shift()); ) {
  const { d, i, lamp, kind } = j, near = LIVE[d.id].near?.[i], file = `${DIR}/${d.id}-${i + 1}-${kind}-${lamp}`;
  const img = await photo(d, kind === "before" ? i - 1 : i, undefined, near ? Math.max(SIZE, CLOSE) : SIZE, (px, w, h) => { LAMPS[lamp](px, w, h); (light[lamp] ??= []).push(String(lightOf(px, w, h, 3))); }); writeFileSync(file + ".jpg", img);
  if (process.env.SHOW) continue;
  if (!existsSync(file + ".json")) try { writeFileSync(file + ".json", JSON.stringify(await lookAtParts({ drawing: d, stage: d.stages[i], parts: LIVE[d.id].parts[i], near, seen: await seen(d, i), paper: "data:image/jpeg;base64," + img.toString("base64") }))); } catch (e) { rows.push({ lamp, kind, ok: false, line: `${i + 1} ${kind}: ${(e as Error).message}` }); continue; }
  const r = JSON.parse(readFileSync(file + ".json", "utf8")); rows.push({ lamp, kind, ok: r.there === (kind === "done"), line: `${d.id} ${i + 1} ${kind}: ${r.view}, ${r.there ? "let through" : "sent back"} | ${r.note}` });
} }));
for (const lamp of which.split(",")) { const of = rows.filter((r) => r.lamp === lamp), n = (k: string) => `${of.filter((r) => r.kind === k && r.ok).length} of ${of.filter((r) => r.kind === k).length}`; console.log(`${lamp.padEnd(7)} finished let through ${n("done")}, not drawn yet noticed ${n("before")} | the device says: ${[...new Set(light[lamp])].join(", ")}`); for (const r of of) if (!r.ok) console.log("   " + r.line); }
