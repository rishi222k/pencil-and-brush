// What each kind of look really costs, from the tokens Sarvam reports and its published prices (Gemma 4, 27 December 2026: ₹35 in, ₹10 for input it has just seen, ₹90 out, per million. Clef: ₹20 in, nothing for what comes back).
// Run lab/notice.ts first, which draws the pages. Then: node --env-file=.env.local --no-warnings --experimental-transform-types --import ./lab/resolve.mjs lab/cost.ts
import { readFileSync } from "node:fs";
import sharp from "sharp";
import { LIVE } from "../src/live/books.ts";
import { drawing } from "../src/lib/lessons.ts";
type Use = { prompt_tokens: number; completion_tokens: number; prompt_tokens_details?: { cached_tokens?: number } | null };
const rows = new Map<string, number[][]>(), send = fetch;
globalThis.fetch = async (...a: Parameters<typeof fetch>) => {
  const r = await send(...a), b = JSON.parse(String(a[1]?.body ?? "{}")), c = b.messages?.[0]?.content as { type: string }[] | undefined; if (b.model === "clef" && r.ok) { const n = (await r.clone().json()).usage.input_tokens; rows.set("Clef, is that so", [...(rows.get("Clef, is that so") ?? []), [n, 0, 0, (n * 20) / 1e6]]); } if (b.model !== "gemma4" || !Array.isArray(c) || !r.ok) return r;
  const name = b.response_format?.json_schema?.name !== "look" ? "is it better now" : /SECOND JOB/.test(JSON.stringify(c)) ? "both in one" : "is the step there";
  const u = (await r.clone().json()).usage as Use, hit = u.prompt_tokens_details?.cached_tokens ?? 0; rows.set(name, [...(rows.get(name) ?? []), [u.prompt_tokens, hit, u.completion_tokens, ((u.prompt_tokens - hit) * 35 + hit * 10 + u.completion_tokens * 90) / 1e6]]); return r;
};
const { lookAtParts, mended } = await import("../src/server/sarvam.ts"), { remarkOn } = await import("./remark.ts"), url = (b: Buffer) => `data:image/jpeg;base64,${b.toString("base64")}`;
const cell = async (id: string, step: number) => url(await sharp(await sharp(`public/lessons/${id}.webp`).extract({ left: step * 560, top: 0, width: 560, height: 560 }).flatten({ background: "#fff" }).png().toBuffer()).resize(640).jpeg({ quality: 85 }).toBuffer());
const PAGES: [string, number, string][] = [["pear", 0, "good-pear-1"], ["pear", 0, "circles-the-same-size"], ["pear", 2, "good-pear-3"], ["pear", 0, "circles-apart"], ["pear", 0, "top-circle-far-too-small"], ["pear", 2, "good-pear-4"]];
for (const [id, step, file] of PAGES) { const d = drawing(id)!, seen = await cell(id, step), paper = url(readFileSync(`lab/out/notice/${file}.jpg`)), b = { drawing: d, stage: d.stages[step], seen, paper }; await lookAtParts({ ...b, parts: LIVE[id].parts![step] }); await remarkOn(b).catch(() => {}); await mended(d, "The two circles are about the same size.", paper).catch(() => {}); }
const mean = (r: number[][], i: number) => r.reduce((a, b) => a + b[i], 0) / r.length;
for (const [name, r] of rows) console.log(name.padEnd(20), `${r.length} calls: ${Math.round(mean(r, 0))} tokens in, ${Math.round(mean(r, 1))} of them seen before, ${Math.round(mean(r, 2))} out. ₹${mean(r, 3).toFixed(4)} each, at most ₹${Math.max(...r.map((x) => x[3])).toFixed(4)}`);
