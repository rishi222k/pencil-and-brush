// Can Sarvam, or the device, do GPT-Live's one job: notice what is missing in a shading step? An experiment on pretend drawings, not real pencil. Nothing in the app uses it.
// Run: node lab/trace.mjs, then node --no-warnings lab/parts.ts pages 36 72     draws them, measures them on the device, and saves what a model would be shown
//      node --no-warnings lab/parts.ts ask            asks Clef and Gemma on Sarvam about each one, spaced out
//      node --no-warnings lab/parts.ts score
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { Eyes, onPage } from "../src/live/eyes.ts";
import { fit, lay } from "../src/live/follow.ts";
import { PH, PW, type PageMemory, type Pt } from "../src/live/page.ts";
import { Shade, type Part } from "./shading.ts";
import { drawing } from "./second-drawings.ts";
import { Sim } from "./sim.ts";

const DIR = "lab/out/parts"; mkdirSync(DIR, { recursive: true });
const shade = JSON.parse(readFileSync("lab/shade.json", "utf8")) as { part: string; path: Pt[] }[], spots = (part: string, every: number) => shade.filter((s) => s.part === part).flatMap((s) => s.path.slice(1).flatMap((q, k) => { const p = s.path[k], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.004)); return Array.from({ length: n }, (_, j) => [p[0] + ((q[0] - p[0]) * j) / n, p[1] + ((q[1] - p[1]) * j) / n] as Pt); })).filter((_, i) => i % every === 0);
const body: Pt[] = []; for (let y = 0.42; y <= 0.55; y += 0.02) for (let x = 0.35; x <= 0.64; x += 0.02) body.push([x, y]);
const PARTS: Part[] = [{ name: "scales", kind: "marks", at: body }, { name: "fin", kind: "dark", at: spots("fin", 6) }, { name: "mouth", kind: "dark", at: spots("mouth", 3) }];
type Row = { name: string; what: string; ms: number; scales: number; fin: number; mouth: number; line: number; clef?: Record<string, number>; clefMs?: number; gemma?: Record<string, boolean>; gemmaMs?: number };
const picture = async (mem: PageMemory, box: number[], file: string) => {
  const { L, paper } = mem as unknown as { L: Float32Array; paper: Float32Array }, a = Buffer.alloc(PW * PH); for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { const i = y * PW + x; a[i] = Math.max(0, Math.min(255, 255 - (1 - L[i] / paper[Math.floor(y / 10) * 48 + ((x / 10) | 0)]) * 700)); }
  await sharp(a, { raw: { width: PW, height: PH, channels: 1 } }).extract({ left: box[0], top: box[1], width: box[2] - box[0], height: box[3] - box[1] }).resize(640).jpeg({ quality: 90 }).toFile(file);
};
const [, , mode, a = "0", b = "36"] = process.argv;
if (mode === "pages") for (let i = +a; i < +b; i++) {
  const d = drawing(`part-${i}`), sim = new Sim(d.paths, d.scene, d.first), eyes = new Eyes(0); let t = 0, shadeNow: Shade | null = null; eyes.begin(d.old, d.add, 0);
  for (; t < 1.01; t += 0.2) /* before the hand arrives */ eyes.see(sim.frame(t), t); shadeNow = new Shade(eyes.mem!);
  let ms = 0, n = 0; for (let k = 0; k < 14; k++, t += 0.2) { eyes.see(sim.frame(sim.length + k * 0.2), t); const c = performance.now(); shadeNow.see(eyes.mem!); ms += performance.now() - c; n++; }
  const f = eyes.step!.where ?? fit(eyes.drawing(), eyes.step!.book); if (!f) { console.log(d.name, "not found on the page"); continue; }
  const place = (p: Pt) => onPage(p, 0), at = eyes.step!.book.map((q) => lay(f, q)), box = [Math.min(...at.map((p) => p[0])) - 14, Math.min(...at.map((p) => p[1])) - 14, Math.max(...at.map((p) => p[0])) + 14, Math.max(...at.map((p) => p[1])) + 14].map((v, k) => Math.round(Math.max(0, Math.min(k % 2 ? PH : PW, v))));
  await picture(eyes.mem!, box, `${DIR}/${d.name}.jpg`); const m = Object.fromEntries(PARTS.map((p) => [p.name, +shadeNow!.amount(p, f, place, 0.05).toFixed(3)]));
  const was = existsSync(`${DIR}/${d.name}.json`) ? JSON.parse(readFileSync(`${DIR}/${d.name}.json`, "utf8")) : {}; writeFileSync(`${DIR}/${d.name}.json`, JSON.stringify({ ...was, name: d.name, what: d.what, ms: +(ms / n).toFixed(1), ...m }));
}
const rows = () => readdirSync(DIR).filter((f) => /^part-\d+\.json$/.test(f)).map((f) => JSON.parse(readFileSync(`${DIR}/${f}`, "utf8")) as Row).sort((x, y) => +x.name.slice(5) - +y.name.slice(5));
const ASK = {
  scales: "Image 2 is the person's page. Are there several small curved marks for scales on the upper half of the fish's body?",
  fin: "Image 2 is the person's page. Is the big top fin filled in dark, clearly darker than a plain outline?",
  mouth: "Image 2 is the person's page. Is the area around the mouth, on the right, filled in dark, clearly darker than a plain outline?",
};
if (mode === "ask") {
  const { sarvam, wait } = await import("./voice/key.ts");
  if (!existsSync(`${DIR}/book.jpg`)) { const w = (await sharp("public/lessons/fish.webp").metadata()).height! / 2; await sharp("public/lessons/fish.webp").flatten({ background: "#fff" }).extract({ left: Math.round(3 * w), top: Math.round(w), width: Math.floor(w), height: Math.floor(w) }).resize(640).jpeg({ quality: 90 }).toFile(`${DIR}/book.jpg`); }
  const pic = (n: string) => "data:image/jpeg;base64," + readFileSync(`${DIR}/${n}.jpg`).toString("base64"), book = pic("book");
  await Promise.all(rows().filter((r) => +r.name.slice(5) >= +a && +r.name.slice(5) < +b).map(async (r, i) => {
    await wait(i * 900); const images = [book, pic(r.name)]; let t = performance.now();
    try { const j = (await (await sarvam("/v2/systemone", { model: "clef", state: { pictures: "Image 1 is the finished fish in the book, for comparison. Image 2 is the person's pencil drawing of it. Neatness does not matter." }, images, questions: Object.fromEntries(Object.entries(ASK).map(([k, v]) => [k, { type: "noul", instructions: v }])) })).json()) as { answers: Record<string, { noul: number }> }; r.clef = Object.fromEntries(Object.entries(j.answers).map(([k, v]) => [k, +v.noul.toFixed(3)])); r.clefMs = Math.round(performance.now() - t); } catch (e) { console.log(r.name, "clef", (e as Error).message.slice(0, 140)); }
    t = performance.now();
    try { const bool = { type: "boolean" }, j = (await (await sarvam("/v2/chat/completions", { model: "gemma4", temperature: 0, max_tokens: 80, response_format: { type: "json_schema", json_schema: { name: "parts", strict: true, schema: { type: "object", additionalProperties: false, required: Object.keys(ASK), properties: { scales: bool, fin: bool, mouth: bool } } } }, messages: [{ role: "user", content: [{ type: "text", text: `Image 1 is the finished fish in the book. Image 2 is a person's pencil drawing of it. Answer about image 2 only, in JSON. Neatness does not matter.\n${Object.entries(ASK).map(([k, v]) => `- ${k}: ${v.replace("Image 2 is the person's page. ", "")}`).join("\n")}` }, ...images.map((url) => ({ type: "image_url", image_url: { url } }))] }] })).json()) as { choices: { message: { content: string } }[] }; r.gemma = JSON.parse(j.choices[0].message.content); r.gemmaMs = Math.round(performance.now() - t); } catch (e) { console.log(r.name, "gemma", (e as Error).message.slice(0, 140)); }
    writeFileSync(`${DIR}/${r.name}.json`, JSON.stringify(r));
  }));
}
// The cut-offs were chosen on drawings 0 to 35. Only 36 and up are a fair test of them.
if (mode === "score") {
  const rule = { device: (r: Row) => (r.scales < 0.1 ? "no scales" : r.fin < r.mouth * 0.6 ? "pale fin" : r.mouth < r.fin * 0.6 ? "pale mouth" : "good"), clef: (r: Row) => { const c = r.clef!; return c.scales < 0.5 ? "no scales" : c.fin - c.mouth < -0.19 ? "pale fin" : c.fin - c.mouth > 0.19 ? "pale mouth" : "good"; }, gemma: (r: Row) => { const g = r.gemma!; return !g.scales ? "no scales" : !g.fin && g.mouth ? "pale fin" : g.fin && !g.mouth ? "pale mouth" : "good"; } };
  for (const [set, from, to] of [["Chosen on these", 0, 36], ["Never seen", 36, 72]] as const) for (const [who, f] of Object.entries(rule)) {
    const all = rows().filter((r) => +r.name.slice(5) >= from && +r.name.slice(5) < to && (who === "device" || (r.clef && r.gemma))), bad = all.filter((r) => r.what !== "good"), good = all.filter((r) => r.what === "good"); if (!all.length) continue;
    console.log(`${set} | ${who.padEnd(6)} | named the right thing ${bad.filter((r) => f(r) === r.what).length} of ${bad.length} (${["no scales", "pale fin", "pale mouth"].map((w) => `${w} ${bad.filter((r) => r.what === w && f(r) === w).length}/${bad.filter((r) => r.what === w).length}`).join(", ")}) | good ones wrongly flagged ${good.filter((r) => f(r) !== "good").length} of ${good.length} | missed: ${bad.filter((r) => f(r) !== r.what).map((r) => `${r.name.slice(5)} ${r.what}`).join(", ") || "none"}`);
  }
  const ms = (k: "clefMs" | "gemmaMs") => { const v = rows().flatMap((r) => r[k] ?? []).sort((x, y) => x - y); return v.length ? `${v[v.length >> 1]} ms, slowest ${v.at(-1)} ms` : "not run"; }; console.log("clef", ms("clefMs"), "| gemma", ms("gemmaMs"));
}
if (mode === "show") for (const r of rows()) console.log(r.name.padEnd(8), r.what.padEnd(10), "device", r.scales, r.fin, r.mouth, "| clef", r.clef?.scales, r.clef?.fin, r.clef?.mouth, "| gemma", r.gemma?.scales, r.gemma?.fin, r.gemma?.mouth, "|", r.ms, r.clefMs, r.gemmaMs);
