// Does a phone held in the hand look like a hand that draws? Pretend camera pictures of a page, ten a second, shaken the way a hand shakes, with and without someone drawing.
// Run: node --no-warnings --experimental-transform-types --import ./lab/resolve.mjs lab/shake.ts      needs no key
import sharp from "sharp";
import { Hands } from "../src/live/hands.ts";
import { cell, photo } from "./notice-pages.ts";
const SECONDS = 12, W = 640, H = 400, seeded = (s: number) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
/** A slow sway and a quick tremble, in pixels of a picture 640 wide, and a small turn. `much` 1 is a relaxed hand, about 1% of the picture. */
const shake = (much: number, seed: number) => { const r = seeded(seed), p = Array.from({ length: 8 }, () => r() * 6.28); return (t: number) => much === 0 ? [0, 0, 0] : [much * (4 * Math.sin(t * 1.9 + p[0]) + 2 * Math.sin(t * 7 + p[1]) + Math.sin(t * 23 + p[2])), much * (4 * Math.sin(t * 1.4 + p[3]) + 2 * Math.sin(t * 8 + p[4]) + Math.sin(t * 26 + p[5])), much * (0.5 * Math.sin(t * 1.1 + p[6]) + 0.2 * Math.sin(t * 9 + p[7]))]; };
const arm = (t: number) => { const x = 330 + 45 * Math.sin(t * 9), y = 230 + 25 * Math.sin(t * 2); return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><path d="M${x} ${y} L ${x + 55} ${y + 35}" stroke="#c9a227" stroke-width="7"/><path d="M${x + 30} ${y + 25} q 60 -20 90 40 L ${W} ${H} L ${x + 120} ${H} Z" fill="#a9785a"/></svg>`); };
for (const lesson of [["ball", 1], ["pear", 0]] as const) {
  const page = await sharp(await photo(await cell(lesson[0], lesson[1]), 1.7, -4)).resize(W, H).png().toBuffer();
  for (const much of [0, 0.5, 1, 2]) for (const draws of [false, true]) {
    const hands = new Hands(300), sway = shake(much, 7), rnd = seeded(3); let moving = 0, longest = 0, calm = 0, took = 0;
    for (let i = 0; i < SECONDS * 10; i++) {
      const t = i / 10, [dx, dy, turn] = sway(t), scene = draws ? await sharp(page).composite([{ input: arm(t) }]).png().toBuffer() : page;
      const big = await sharp(scene).rotate(turn, { background: "#5b4636" }).resize(W + 40, H + 40, { fit: "cover" }).png().toBuffer();
      const raw = await sharp(big).extract({ left: Math.round(20 + dx), top: Math.round(20 + dy), width: W, height: H }).resize(96, 96, { fit: "fill" }).greyscale().raw().toBuffer(), grey = Uint8Array.from(raw, (v) => Math.max(0, Math.min(255, v + (rnd() - 0.5) * 6)));
      const a = performance.now(); hands.feed(grey, i * 100); took += performance.now() - a; if (hands.moving) { moving++; calm = 0; } else longest = Math.max(longest, ++calm);
    }
    console.log(`${lesson[0].padEnd(5)} shake ${much}  ${draws ? "drawing " : "hands off"}  seen as moving ${Math.round(100 * moving / (SECONDS * 10))}%  longest rest ${longest / 10} s  ${(took / SECONDS / 10).toFixed(2)} ms a picture`);
  }
}
