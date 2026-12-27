// Does it see what a friend beside them would, and leave a good drawing alone? Pages made from our own lesson pictures, some with one thing changed on purpose.
// They are pretend pencil on pretend paper, so this finds bad wording and nagging. It can't show how well it does with real learners.
// Run: node --no-warnings --experimental-transform-types --import ./lab/resolve.mjs lab/notice.ts [times] [only]      needs SARVAM_API_KEY, about ₹0.30 a page
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { clearer } from "../src/lib/camera.ts";
import { DRAWINGS } from "../src/lib/lessons.ts";
if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const { notice } = await import("../src/server/sarvam.ts");
const DIR = "lab/out/notice"; mkdirSync(DIR, { recursive: true });
const N = 640, svg = (s: string) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${N}" height="${N}">${s}</svg>`);
const white = () => sharp({ create: { width: N, height: N, channels: 3, background: "#fff" } });
/** One step from the lesson's own strip. Row 1 has only its new lines. */
const cell = async (id: string, step: number, row = 0) => sharp(await sharp(`public/lessons/${id}.webp`).extract({ left: step * 560, top: row * 560, width: 560, height: 560 }).flatten({ background: "#fff" }).toBuffer()).resize(N, N).png().toBuffer();
const reference = async (id: string, step: number) => { const d = DRAWINGS.find((x) => x.id === id)!, all = await cell(id, step); if (!step || d.stages[step].tidy) return all;
  const pale = await sharp(all).linear(0.3, 178).png().toBuffer(); return sharp(pale).composite([{ input: await cell(id, step, 1), blend: "multiply" }]).png().toBuffer(); };
/** Puts a drawing on a sheet under a lamp. `ink`: how hard they pressed. */
const photo = async (art: Buffer, ink = 1.7, turn = -4) => {
  const page = await sharp(art).greyscale().linear(ink, 255 - 255 * ink).toColourspace("srgb").png().toBuffer();
  const sheet = await sharp({ create: { width: 900, height: 700, channels: 3, background: "#fff" } }).composite([{ input: page, left: 130, top: 30 }]).png().toBuffer();
  const turned = await sharp(sheet).rotate(turn, { background: "#5b4636" }).png().toBuffer(), tilted = await sharp(turned).resize(1280, 800, { fit: "contain", background: "#5b4636" }).png().toBuffer();
  const lamp = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800"><defs><radialGradient id="g" cx="0.3" cy="0.2" r="1"><stop offset="0" stop-color="#f4ece2"/><stop offset="1" stop-color="#b9ada0"/></radialGradient></defs><rect width="1280" height="800" fill="url(#g)"/></svg>`);
  const lit = await sharp(tilted).composite([{ input: lamp, blend: "multiply" }]).png().toBuffer(); // sharp resizes before it composites, so this is two steps
  return sharp(lit).blur(0.7).resize(960).jpeg({ quality: 85 }).toBuffer();
};
/** What the app does to every photo before it is compared. */
const asSent = async (paper: Buffer) => {
  const { data, info } = await sharp(paper).removeAlpha().raw().toBuffer({ resolveWithObject: true }); clearer(data, info.channels);
  return sharp(data, { raw: info }).jpeg({ quality: 85 }).toBuffer();
};
const draw = (s: string, w = 2.5, grey = "#8a8a8a") => async () => white().composite([{ input: svg(`<g fill="none" stroke="${grey}" stroke-width="${w}" stroke-linecap="round">${s}</g>`) }]).png().toBuffer();
const O = (x: number, y: number, a: number, b = a) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}"/><ellipse cx="${x + 2}" cy="${y - 1}" rx="${a + 2}" ry="${b - 2}" opacity=".6"/>`;
const flip = (id: string, s: number) => async () => sharp(await cell(id, s)).flop().png().toBuffer();
type Case = { name: string; id: string; step: number; art: () => Promise<Buffer>; /** Any of these counts as seeing it. None: a good page, so nothing should be said unasked. */ sees: string[] };
const good: Case[] = DRAWINGS.flatMap((d) => d.stages.map((_, i) => ({ name: `good ${d.id} ${i + 1}`, id: d.id, step: i, art: () => cell(d.id, i), sees: [] })));
const flawed: Case[] = [
  { name: "circles the same size", id: "pear", step: 0, art: draw(O(320, 200, 125) + O(320, 400, 130)), sees: ["size"] },
  { name: "top circle far too small", id: "pear", step: 0, art: draw(O(320, 215, 32) + O(320, 400, 165)), sees: ["size"] },
  { name: "circles apart", id: "pear", step: 0, art: draw(O(320, 130, 75) + O(320, 420, 150)), sees: ["joins", "place"] },
  { name: "big circle squashed flat", id: "pear", step: 0, art: draw(O(320, 220, 80) + O(320, 380, 240, 105)), sees: ["shape", "size"] },
  { name: "pressed very hard", id: "pear", step: 0, art: draw(O(320, 200, 85) + O(320, 400, 150), 13, "#111"), sees: ["pressure"] },
  { name: "small circle off to the side", id: "pear", step: 0, art: draw(O(140, 260, 80) + O(350, 400, 150)), sees: ["place", "joins"] },
  { name: "no neck", id: "pear", step: 1, art: draw(`<path d="M320 90 C 470 90 480 250 480 340 C 480 480 410 545 320 545 C 230 545 160 480 160 340 C 160 250 170 90 320 90"/><path d="M320 90 q4 -30 22 -45"/>`), sees: ["shape"] },
  { name: "outline pressed very hard", id: "pear", step: 1, art: draw(`<path d="M320 120 C 395 120 385 215 410 270 C 450 330 475 370 470 420 C 460 505 400 545 320 545 C 240 545 175 505 170 420 C 165 370 195 330 230 270 C 255 215 245 120 320 120"/><path d="M322 120 q4 -40 26 -60"/>`, 14, "#111"), sees: ["pressure"] },
  { name: "shaded on the light side", id: "pear", step: 2, art: flip("pear", 2), sees: ["shading", "place"] },
  { name: "round shading on the light side", id: "pear", step: 3, art: flip("pear", 4), sees: ["shading", "place"] },
  { name: "feather line dead straight", id: "feather", step: 0, art: draw(`<path d="M130 560 L 520 90"/><path d="M225 445 L 160 300 L 330 130 L 520 90 L 470 280 L 330 420 Z"/>`), sees: ["shape"] },
  { name: "shell ovals the same size", id: "shell", step: 0, art: draw(O(270, 350, 150, 140) + O(430, 430, 145, 135) + `<path d="M170 250 L 110 90 L 330 215"/>`), sees: ["size"] },
  { name: "shell ribs straight down", id: "shell", step: 2, art: async () => sharp(await cell("shell", 1)).composite([{ input: await draw([190, 225, 260, 295, 330].map((x) => `<path d="M${x} 270 L ${x} 470"/>`).join(""))(), blend: "multiply" }]).png().toBuffer(), sees: ["shape", "strokes"] },
  { name: "eye wide open, whole circle shows", id: "eye", step: 1, art: draw(`<path d="M70 330 Q 320 60 570 320 Q 330 560 70 330"/>` + O(320, 320, 75) + O(320, 320, 32)), sees: ["size", "place", "joins", "shape"] },
];
/** Someone in the middle of a step. Not being finished is not a mistake. */
const halfway: Case[] = [
  { name: "halfway, one circle so far", id: "pear", step: 0, art: draw(O(320, 400, 150)), sees: [] },
  { name: "halfway, circle not closed", id: "pear", step: 0, art: draw(`<path d="M200 480 A 150 150 0 1 1 440 480"/>`), sees: [] },
  { name: "halfway, half the outline", id: "pear", step: 1, art: async () => sharp(await cell("pear", 0)).composite([{ input: await draw(`<path d="M320 100 C 245 100 255 200 230 260 C 195 330 165 370 170 420 C 175 505 240 540 320 540"/>`)(), blend: "multiply" }]).png().toBuffer(), sees: [] },
  { name: "halfway, shading just begun", id: "pear", step: 2, art: async () => sharp(await cell("pear", 1)).composite([{ input: await draw([0, 1, 2, 3, 4, 5].map((i) => `<path d="M${430 + i * 4} ${300 + i * 14} l 34 26"/>`).join(""), 3)(), blend: "multiply" }]).png().toBuffer(), sees: [] },
  { name: "halfway, one side of the feather", id: "feather", step: 2, art: () => cell("feather", 1), sees: [] },
  { name: "halfway, shell body only", id: "shell", step: 0, art: draw(O(290, 350, 150, 140)), sees: [] },
];
const [, , times = "1", only = ""] = process.argv, cases = [...flawed, ...halfway, ...good].filter((c) => c.name.includes(only));
/** One learner's page, kept on this computer. */
if (existsSync("lab/out/notice-yours.jpg") && !only) { const paper = readFileSync("lab/out/notice-yours.jpg"); cases.push({ name: "a real page, circle a little wide", id: "pear", step: 0, art: async () => paper, sees: ["?"] }); }
const rows: string[] = []; let caught = 0, bad = 0, quiet = 0, fine = 0; const ms: number[] = [];
for (const c of cases) for (let k = 0; k < +times; k++) {
  const d = DRAWINGS.find((x) => x.id === c.id)!, seen = await reference(c.id, c.step), paper = await asSent(c.sees[0] === "?" ? await c.art() : await photo(await c.art(), [1.7, 1.2, 2.3][k % 3], [-4, 7, -11][k % 3]));
  if (!k) writeFileSync(`${DIR}/${c.name.replace(/\W+/g, "-")}.jpg`, paper);
  const url = (b: Buffer, t = "jpeg") => `data:image/${t};base64,${b.toString("base64")}`, t = performance.now();
  const b = { drawing: d, stage: d.stages[c.step], seen: url(await sharp(seen).jpeg({ quality: 85 }).toBuffer()), paper: url(paper) }, failed = (e: unknown) => ({ about: "failed" as const, tip: "", good: String(e), claim: "" });
  // The way the app does it: a quick look first, and only if something stands out, a second photo that makes sure. Both have to name the same kind of thing.
  const first = await notice({ ...b, quick: true }).catch(failed), gap = () => new Promise((o) => setTimeout(o, Number(process.env.GAP ?? 1200))); await gap();
  const second = first.tip ? await notice(b).catch(failed) : null, r = second && second.about === first.about ? second : { ...(second ?? first), tip: "" }; if (second) await gap();
  ms.push(performance.now() - t); const ok = !c.sees.length ? !r.tip : c.sees[0] === "?" ? true : !!r.tip && c.sees.includes(r.about);
  if (c.sees[0] !== "?") { if (c.sees.length) { bad++; caught += +ok; } else { fine++; quiet += +ok; } }
  const line = `${ok ? "ok  " : "MISS"} ${c.name.padEnd(34)} ${r.tip ? "SAYS " : "quiet"} ${r.about.padEnd(9)} ${r.tip || "-"}   (good: ${r.good || "-"})`; rows.push(line); console.log(line); await new Promise((o) => setTimeout(o, 400));
}
ms.sort((a, b) => a - b); console.log(`\nSaw the problem ${caught}/${bad}. Left a good page alone ${quiet}/${fine}. Median ${Math.round(ms[ms.length >> 1])} ms, slowest ${Math.round(ms.at(-1)!)} ms.`);
