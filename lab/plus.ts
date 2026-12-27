// Ball and Box begin with a light plus that sets the size. Is a page read right with it, without it, with only the plus, and with the plus still there during the shading?
// Run: node --env-file=.env.local --no-warnings --experimental-transform-types --import ./lab/resolve.mjs lab/plus.ts      24 calls and under ₹1, spread over about a minute
import sharp from "sharp";
import { LIVE } from "../src/live/books.ts";
import { DRAWINGS } from "../src/lib/lessons.ts";
import { asSent, cell, draw, O, photo, reference } from "./notice-pages.ts";
const { lookAtParts, notice } = await import("../src/server/sarvam.ts"), url = (b: Buffer) => `data:image/jpeg;base64,${b.toString("base64")}`;
const at = 640 / 1100, line = (...p: number[]) => `<path d="M${p.map((v) => (v * at).toFixed(0)).join(" ")}"/>`;
const BALL = line(152, 492, 788, 488) + line(471, 172, 469, 808), BOX = line(222, 300, 858, 306) + line(526, 172, 523, 452), CORNERS = [[530, 172], [858, 306], [520, 452], [222, 300]] as const;
const LID = CORNERS.map((c, i) => line(...c, ...CORNERS[(i + 1) % 4])).join(""), SIDES = line(222, 300, 233, 720) + line(520, 452, 521, 922) + line(858, 306, 847, 720) + line(233, 720, 521, 922, 847, 720), pale = (s: string) => `<g opacity=".55">${s}</g>`;
const over = (id: string, step: number, s: string) => async () => sharp(await cell(id, step)).composite([{ input: await draw(pale(s))(), blend: "multiply" }]).png().toBuffer();
type Page = { name: string; id: string; step: number; art: () => Promise<Buffer>; there: boolean; off?: true };
const PAGES: Page[] = [
  { name: "ball, plus and circle", id: "ball", step: 0, there: true, art: () => cell("ball", 0) }, { name: "ball, circle and no plus", id: "ball", step: 0, there: true, art: draw(O(273, 285, 185)) },
  { name: "ball, only the plus", id: "ball", step: 0, there: false, art: draw(pale(BALL)) }, { name: "ball, moon, plus still there", id: "ball", step: 1, there: true, art: over("ball", 1, BALL) },
  { name: "ball, plus and no moon", id: "ball", step: 1, there: false, art: () => cell("ball", 0) }, { name: "ball, a flat oval", id: "ball", step: 0, there: true, off: true, art: draw(pale(BALL) + O(273, 285, 185, 105)) },
  { name: "box, plus and box", id: "box", step: 0, there: true, art: () => cell("box", 0) }, { name: "box, no plus", id: "box", step: 0, there: true, art: draw(LID + SIDES) },
  { name: "box, only the plus", id: "box", step: 0, there: false, art: draw(pale(BOX)) }, { name: "box, plus and lid", id: "box", step: 0, there: false, art: draw(pale(BOX) + LID) },
  { name: "box, grey, plus still there", id: "box", step: 1, there: true, art: over("box", 1, BOX) }, { name: "box, plus and no grey", id: "box", step: 1, there: false, art: () => cell("box", 0) },
];
const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms)); let right = 0, quiet = 0;
for (const [i, p] of PAGES.entries()) {
  const d = DRAWINGS.find((x) => x.id === p.id)!, stage = d.stages[p.step], paper = url(await asSent(await photo(await p.art(), 1.7, i % 2 ? 6 : -4))), seen = url(await sharp(await reference(p.id, p.step)).jpeg({ quality: 85 }).toBuffer()), b = { drawing: d, stage, seen, paper };
  const [l, n] = await Promise.all([lookAtParts({ ...b, parts: LIVE[p.id].parts[p.step] }).catch(() => null), notice({ ...b, quick: true }).catch(() => null)]);
  right += +(l?.there === p.there); if (!p.off) quiet += +!n?.tip;
  console.log(`${p.name.padEnd(30)} ${l ? (l.there ? "there  " : "not yet") : "failed "} ${l?.there === p.there ? "right" : "WRONG"}${n?.tip ? `   might say "${n.tip}"` : ""}`); await wait(2500);
}
console.log(`right about the step ${right}/${PAGES.length}, nothing to say ${quiet}/${PAGES.length - 1}`);
