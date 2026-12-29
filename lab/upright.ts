// Pretend pages turned on the table by many angles: does the app find which way is up? The same code as in the app, with real answers from Sarvam.
// Run: node --no-warnings --experimental-transform-types --import ./lab/resolve.mjs lab/upright.ts -40,-55,30,0,90 [every nth step, from which]      Two questions for each page. Slow on purpose: everyone shares the limit.
import sharp from "sharp";
import { DRAWINGS } from "../src/lib/lessons.ts";
import { leanOf } from "../src/live/lean.ts";
import { Upright } from "../src/live/upright.ts";
import { wayUp } from "../src/server/turn.ts";
import { photo, seen } from "./pages.ts";
import { key, wait } from "./voice/key.ts";
process.env.SARVAM_API_KEY = key;

const turns = process.argv[2].split(",").map(Number), nth = Number(process.argv[3] ?? 3), from = Number(process.argv[4] ?? 0), all = DRAWINGS.flatMap((d) => d.stages.map((_, i) => ({ d, i }))).filter((_, k) => k % nth === from), sum = { upright: 0, unsure: 0, wrong: 0 }, notes: string[] = []; let line = Promise.resolve();
await Promise.all(all.map(async ({ d, i }, k) => {
  const turn = turns[k % turns.length], img = await photo(d, i, undefined, 640, undefined, undefined, turn), small = await sharp(img).resize(320, 320, { fit: "inside" }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const up = new Upright(0); up.see(leanOf({ data: new Uint8ClampedArray(small.data), width: small.info.width, height: small.info.height }), i); await (line = line.then(() => wait(2600)));
  const way = await wayUp(await seen(d, i), "data:image/jpeg;base64," + img.toString("base64"), up.ways()).catch((e) => { notes.push(String(e).slice(0, 80)); return null; }), off = way === null ? null : Math.abs(((way + turn + 540) % 360) - 180);
  const what = off === null ? "unsure" : off <= 25 ? "upright" : "wrong"; sum[what]++; if (what !== "upright") notes.push(`${d.id}-${i + 1} at ${turn}: ${what} ${way ?? ""}`);
}));
console.log(sum, notes.join(" | "));
