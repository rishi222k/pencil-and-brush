import { readFileSync } from "node:fs";
import { needed } from "REPO/src/live/books.ts"; const S = "WORK/";
import { seen, photo } from "REPO/lab/pages.ts"; import { DRAWINGS } from "REPO/src/lib/lessons.ts"; import { lookAtParts } from "REPO/src/server/sarvam.ts";
const url = (x: Buffer) => "data:image/jpeg;base64," + x.toString("base64"), bad: string[] = []; let n = 0;
const jobs = DRAWINGS.flatMap((d) => d.stages.map((_, s) => ({ d, s })));
await Promise.all(jobs.map(async ({ d, s }, i) => { await new Promise((r) => setTimeout(r, i * 1350)); const pic = await seen(d, s), r = await lookAtParts({ seen: pic, paper: url(readFileSync(`${S}real/pages/gen-${d.id}-${s}/14.jpg`)), drawing: d, stage: d.stages[s], parts: needed(d.id, s) } as any).catch((e) => ({ there: String(e).slice(0, 60), done: 0, need: "" })); n++; if (r.there !== true) bad.push(`${d.id} ${s + 1}: ${r.there} ${Number(r.done).toFixed(2)} ${r.need}`); }));
console.log(n, "finished steps, not seen as finished:", bad.length); console.log(bad.join("\n"));
