// Does it see that a box is drawn wrong, and does it leave a good one alone? The model gives the corners, and src/live/shape.ts measures them.
// Run: node --env-file=../plainsight/.env.local --no-warnings --experimental-transform-types --import ./lab/resolve.mjs lab/shape.ts [seeds] [shaded]     One small question for each page.
import { asSent, photo } from "./notice-pages.ts";
import { box, GOOD, WRONG } from "./shape-pages.ts";
import { measured } from "../src/server/sarvam.ts";
const seeds = Number(process.argv[2] ?? 1), shaded = process.argv[3] === "shaded" || undefined, pages = [...Object.entries(GOOD), ...Object.entries(WRONG)].flatMap(([name, b]) => Array.from({ length: seeds }, (_, i) => ({ name, b: { ...b, shaded, seed: (b.seed ?? 1) + i * 20, lean: [0, 0.35, -0.3][(i + (b.seed ?? 1)) % 3] }, turn: [-4, 6, 2][i % 3], good: name in GOOD })));
let next = 0; const score = { good: 0, goods: 0, wrong: 0, wrongs: 0 };
await Promise.all([0, 1, 2, 3].map(async () => { while (next < pages.length) {
  const p = pages[next++], paper = `data:image/jpeg;base64,${(await asSent(await photo(await box(p.b)(), 1.7, p.turn))).toString("base64")}`, found = await measured(paper).catch((e) => String(e)), ok = Array.isArray(found) && (p.good ? !found.length : !!found.length);
  score[p.good ? "goods" : "wrongs"]++; if (ok) score[p.good ? "good" : "wrong"]++; console.log(`${ok ? "right" : "WRONG"}  ${p.name.padEnd(34)} lean ${p.b.lean}  ${Array.isArray(found) ? found.join(", ") || "nothing to say" : found}`);
} }));
console.log(`good boxes left alone ${score.good}/${score.goods}, wrong ones seen ${score.wrong}/${score.wrongs}`);
