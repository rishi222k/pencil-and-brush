// Can the look at the finished page be trusted? Every drawing as a finished page, and as pages that stop a step or two early.
// On a page that stops early we know which points can't be there yet, so a "yes" to one of those is praise for something that isn't on the paper.
// Run: node --no-warnings --experimental-transform-types --import ./lab/resolve.mjs lab/after.ts [pear,ball]     (SEED=1 tilts the pages another way)     All of it is about 40 looks, or ₹7.
import { DRAWINGS } from "../src/lib/lessons.ts";
import { after, AFTER } from "../src/live/after.ts";
import { lookBack } from "../src/server/sarvam.ts";
import { photo } from "./pages.ts";
import { reference } from "./notice-pages.ts";
import { key, wait } from "./voice/key.ts";
process.env.SARVAM_API_KEY = key;
/** The step that puts each point on the page, counted from 1. */
const FROM: Record<string, number[]> = { lines: [1, 1, 3, 4, 2], shapes: [1, 2, 3, 4, 3], perspective: [3, 3, 2, 1], shades: [2, 3, 4, 3], box: [1, 3, 4, 2], ball: [3, 4, 3, 1, 3], heads: [3, 2, 4, 3, 5], hand: [3, 2, 3, 5], body: [1, 3, 3, 4, 5], pear: [2, 4, 5, 4, 4], feather: [1, 3, 5, 4, 2], shell: [1, 6, 4, 3, 2], eye: [2, 5, 5, 6, 7] };
const only = process.argv[2]?.split(","), jobs = DRAWINGS.filter((d) => !only || only.includes(d.id)).flatMap((d) => [0, 1, 2, 3].map((n) => d.stages.length - n).filter((n) => n > 0).map((upto) => ({ d, upto })));
const rows: { id: string; upto: number; end: boolean; found: string[]; from: number[]; next: string; match: number | null; ms: number }[] = [], todo = [...jobs];
await Promise.all([0, 1].map(async () => { for (let j; (j = todo.shift()); ) {
  const picture = "data:image/png;base64," + (await reference(j.d.id, j.d.stages.length - 1)).toString("base64"), paper = "data:image/jpeg;base64," + (await photo(j.d, j.upto - 1)).toString("base64");
  for (let n = 0; ; n++) try { const t = performance.now(), r = await lookBack(j.d, paper, false, picture); rows.push({ id: j.d.id, upto: j.upto, end: j.upto === j.d.stages.length, found: r.view === "clear" ? r.found : [r.view], from: FROM[j.d.id], next: after(j.d.id, r.found, r.lines)?.next[0] ?? "", match: after(j.d.id, r.found, r.lines)?.match ?? null, ms: Math.round(performance.now() - t) }); break; } catch (e) { if (n > 3) throw e; await wait(4000 * (n + 1)); }
} }));
rows.sort((a, b) => jobs.findIndex((j) => j.d.id === a.id && j.upto === a.upto) - jobs.findIndex((j) => j.d.id === b.id && j.upto === b.upto));
let there = 0, seen = 0, not = 0, early = 0, empty = 0;
for (const r of rows) {
  const marks = r.found.map((f, i) => { const on = r.upto >= r.from[i]; if (on) { there++; if (f === "yes" || f === "partly") seen++; } else { empty++; if (f !== "yes") not++; else early++; } return `${f}${on ? "" : f === "yes" ? " (NOT THERE)" : "*"}`; });
  console.log(`${r.id.padEnd(8)} up to ${r.upto}${r.end ? " end" : ""}`.padEnd(20), marks.join(" | "), ` → ${r.match ?? "no number"} | `, r.next.slice(0, 60));
}
console.log(`\nthere, and seen at least partly: ${seen} of ${there} | not there yet, and not praised: ${not} of ${empty} | praised by mistake: ${early}`);
for (const [id, a] of Object.entries(AFTER)) if (FROM[id].length !== a.points.length) console.log("steps and points differ:", id);
const ms = rows.map((r) => r.ms).sort((a, b) => a - b); console.log(`time: middle ${ms[ms.length >> 1]} ms, slowest ${ms.at(-1)} ms`);
