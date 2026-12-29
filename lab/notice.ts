// Does it see what a friend beside them would, and leave a good drawing alone? Pages made from our own lesson pictures, some with one thing changed on purpose.
// They are pretend pencil on pretend paper, so this finds bad wording and nagging. It can't show how well it does with real learners.
// Run: node --no-warnings --experimental-transform-types --import ./lab/resolve.mjs lab/notice.ts [times] [only]      needs SARVAM_API_KEY, about ₹0.30 a page
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { DRAWINGS } from "../src/lib/lessons.ts";
import { asSent, cell, draw, flip, O, photo, reference } from "./notice-pages.ts";
if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const { remarkOn } = await import("./remark.ts");
const DIR = "lab/out/notice"; mkdirSync(DIR, { recursive: true });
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
  const first = await remarkOn(b, true).then((r) => r.remark).catch(failed), gap = () => new Promise((o) => setTimeout(o, Number(process.env.GAP ?? 1200))); await gap();
  const second = first.tip ? await remarkOn(b).then((r) => r.remark).catch(failed) : null, r = second && second.about === first.about ? second : { ...(second ?? first), tip: "" }; if (second) await gap();
  ms.push(performance.now() - t); const ok = !c.sees.length ? !r.tip : c.sees[0] === "?" ? true : !!r.tip && c.sees.includes(r.about);
  if (c.sees[0] !== "?") { if (c.sees.length) { bad++; caught += +ok; } else { fine++; quiet += +ok; } }
  const line = `${ok ? "ok  " : "MISS"} ${c.name.padEnd(34)} ${r.tip ? "SAYS " : "quiet"} ${r.about.padEnd(9)} ${r.tip || "-"}   (good: ${r.good || "-"})`; rows.push(line); console.log(line); await new Promise((o) => setTimeout(o, 400));
}
ms.sort((a, b) => a - b); console.log(`\nSaw the problem ${caught}/${bad}. Left a good page alone ${quiet}/${fine}. Median ${Math.round(ms[ms.length >> 1])} ms, slowest ${Math.round(ms.at(-1)!)} ms.`);
