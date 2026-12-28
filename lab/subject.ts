// Does it notice when something else altogether is on the page, and never say so about a good page of this lesson?
// Run: node --env-file=../plainsight/.env.local --no-warnings --experimental-transform-types --import ./lab/resolve.mjs lab/subject.ts     About three small questions for each page.
import { DRAWINGS } from "../src/lib/lessons.ts";
import { asSent, cell, draw, O, photo, reference } from "./notice-pages.ts";
import { remarkOn } from "./remark.ts";
const house = draw(`<path d="M170 300 L 320 150 L 480 300 Z"/><path d="M190 300 L 190 530 L 460 530 L 460 300"/><path d="M290 530 L 290 420 L 350 420 L 350 530"/><path d="M215 340 h55 v50 h-55 Z M242 340 v50 M215 365 h55"/><path d="M385 340 h55 v50 h-55 Z M412 340 v50 M385 365 h55"/>`, 3, "#555");
const fish = draw(`<path d="M140 320 C 220 200 400 210 460 320 C 400 430 220 440 140 320 Z"/><path d="M455 320 L 550 240 L 540 320 L 550 400 Z"/><path d="M270 235 q40 -60 90 -5"/><path d="M235 255 q30 65 0 130"/>` + O(195, 300, 12), 3, "#555");
const snowman = draw(O(320, 440, 120) + O(320, 265, 75) + O(295, 250, 6) + O(345, 250, 6) + `<path d="M320 265 l45 10 l-45 8"/><path d="M260 195 h120 M280 195 v-70 h80 v70"/><path d="M200 420 l-90 -70 M440 420 l90 -70"/>`, 3, "#555");
const two = draw(O(320, 200, 85) + O(320, 400, 150)), pages = [
  ...(["pear", "box", "ball", "shell", "feather", "eye"] as const).flatMap((id) => [{ id, name: "house", art: house }, { id, name: "fish", art: fish }]), { id: "pear", name: "snowman", art: snowman }, { id: "pear", name: "", art: two }, { id: "ball", name: "", art: draw(O(320, 300, 150)) },
  ...DRAWINGS.flatMap((d) => d.stages.map((_, i) => i).filter((i) => !i || i === d.stages.length - 1 || i === d.stages.length >> 1).map((step) => ({ id: d.id, name: "", step, art: () => cell(d.id, step) }))),
] as { id: string; name: string; step?: number; art: () => Promise<Buffer> }[];
let next = 0; const n = { seen: 0, others: 0, wrong: 0, good: 0, failed: 0 }, url = (type: string, b: Buffer) => `data:image/${type};base64,${b.toString("base64")}`;
await Promise.all([0, 1, 2, 3].map(async () => { while (next < pages.length) {
  const p = pages[next++], d = DRAWINGS.find((x) => x.id === p.id)!, step = p.step ?? 0, r = await remarkOn({ seen: url("png", await reference(p.id, step)), paper: url("jpeg", await asSent(await photo(await p.art(), 1.7, -4))), drawing: d, stage: d.stages[step] }).then((x) => x.remark).catch((e) => { n.failed++; return String(e); });
  const other = typeof r === "object" && r.about === "subject" ? r.other : ""; if (p.name) { n.others++; if (other) n.seen++; } else { n.good++; if (other) n.wrong++; }
  if (p.name || other || typeof r === "string") console.log(`${p.id} ${step + 1}`.padEnd(14), (p.name || "a good page").padEnd(12), typeof r === "string" ? r : other ? `${other}: ${r.tip}` : "nothing about it");
} }));
console.log(n);
