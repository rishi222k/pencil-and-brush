// How the app looks at the page today: Gemma, the raw camera picture, today's own prompt. For comparison only. 20 requests.
import { readFileSync, writeFileSync } from "node:fs";
import { BOOK } from "../src/lib/lessons.ts";
import { key, wait } from "./voice/key.ts";
process.env.SARVAM_API_KEY = key; const { look } = await import("../src/server/sarvam.ts");
type Page = { id: number; lesson: string; step: number; bad: boolean; kind: string | null };
const view = process.argv[2] ?? "camera", pages: Page[] = JSON.parse(readFileSync("lab/out/clef/pages-a.json", "utf8")), pic = (n: string) => "data:image/jpeg;base64," + readFileSync(`lab/out/clef/${n}.jpg`).toString("base64"), out: object[] = [];
await Promise.all(pages.map(async (p, i) => { await wait(i * 1800); const d = BOOK.find((b) => b.id === p.lesson)!, t = performance.now(); try { const l = await look({ seen: pic(`${p.id}-book`), paper: pic(`${p.id}-done-${view}`), drawing: d, stage: d.stages[p.step - 1] }); out.push({ ...p, ms: Math.round(performance.now() - t), matches: l.matches, view: l.view, note: l.note }); } catch (e) { out.push({ ...p, trouble: (e as Error).message }); } }));
const r = out as { id: number; bad: boolean; kind: string; ms: number; matches: boolean; note: string; trouble?: string }[]; r.sort((a, b) => a.id - b.id); for (const o of r) console.log(o.id, o.bad ? o.kind : "good", o.trouble ?? `${o.matches ? "moves on" : "speaks up"} ${o.ms} ms: ${o.note}`);
const ms = r.filter((o) => o.ms).map((o) => o.ms).sort((a, b) => a - b); console.log(view, "slips spoken about", r.filter((o) => o.bad && !o.matches).length, "of", r.filter((o) => o.bad).length, "| good drawings spoken about", r.filter((o) => !o.bad && !o.matches).length, "of", r.filter((o) => !o.bad).length, "| ms", ms[ms.length >> 1], "max", ms[ms.length - 1]);
writeFileSync(`lab/out/clef/gemma-${view}.json`, JSON.stringify(r));
