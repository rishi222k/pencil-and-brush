// A second reader for src/server/lines, by another model than the one that wrote them: which lines say something else than the English, and which sound written rather than spoken.
// What it finds is written again with its reason, and read once more. What is left after that is printed for a person.
// Run: node --no-warnings --experimental-transform-types --import ./lab/resolve.mjs lab/lines-check.ts [ta-IN] [folder]     With a folder of older files, only the lines that are new since then are read.
import { readFileSync, writeFileSync } from "node:fs";
import { ENGLISH_NAME, type Lang } from "../src/lib/languages.ts";
import { HINDI } from "../src/live/says.ts";
import { write } from "./lines.ts";
import { plain, tidy, wrong } from "./lines-rules.ts";
import { sarvam, wait } from "./voice/key.ts";
type Found = { number: number; kind: string; why: string }; const every = Object.keys(HINDI), before = process.argv[3], langs = process.argv[2].split(",") as Lang[]; let calls = 0;
async function read(lang: Lang, had: Record<string, string>, keys: string[]) {
  const found: Record<string, string> = {};
  for (let i = 0; i < keys.length; i += 19) {
    const some = keys.slice(i, i + 19), ask = async (): Promise<Response> => { try { return await sarvam("/v2/chat/completions", { model: "gemma4", temperature: 0, max_tokens: 900, response_format: { type: "json_schema", json_schema: { name: "found", strict: true, schema: { type: "object", additionalProperties: false, required: ["found"], properties: { found: { type: "array", items: { type: "object", additionalProperties: false, required: ["number", "kind", "why"], properties: { number: { type: "integer" }, kind: { type: "string", enum: ["wrong", "stiff"] }, why: { type: "string" } } } } } } } }, messages: [{ role: "user", content: `These are lines an app says to someone sketching with a pencil, in English and in casual spoken ${ENGLISH_NAME[lang]} mixed with English words. The ${ENGLISH_NAME[lang]} is meant to be loose, not word for word. Report a line only if it would make them draw something else, in the wrong place, or makes no sense ("wrong"), or if a native speaker would find it formal, written or literary ("stiff"). Mixed-in English is fine. Most lines are fine. Keep "why" under 12 words, in English.\n\n${some.map((k, n) => `${n}. ${plain(k)}\n   ${had[k]}`).join("\n")}` }] }); } catch (e) { if (!String(e).includes(" 429 ")) throw e; await wait(20_000); return ask(); } };
    calls++; const r = await (await ask()).json() as { choices: { message: { content: string } }[] };
    try { for (const f of (JSON.parse(r.choices[0].message.content) as { found: Found[] }).found) if (some[f.number]) found[some[f.number]] = `${f.kind}: ${f.why}`; } catch { console.log(lang, "could not read an answer from line", i); }
    await wait(1200);
  }
  return found;
}
for (const lang of langs) {
  const file = `src/server/lines/${lang}.json`, had: Record<string, string> = JSON.parse(readFileSync(file, "utf8")), old = before ? JSON.parse(readFileSync(`${before}/${lang}.json`, "utf8")) as typeof had : {}, all = every.filter((k) => had[k] && had[k] !== old[k]); let found = await read(lang, had, all); const first = Object.keys(found).length;
  for (let go = 0; go < 2 && Object.keys(found).length; go++) {
    const redo = Object.keys(found), changed: string[] = [];
    for (let i = 0; i < redo.length; i += 10) { const some = redo.slice(i, i + 10); calls++; const got = await write(lang, some, some.map((k) => `"${had[k]}" (${found[k]})`)); some.forEach((k, n) => { const said = tidy(got[n]); if (!wrong(lang, k, said) && said !== had[k]) { had[k] = said; changed.push(k); } }); await wait(1500); }
    writeFileSync(file, JSON.stringify(had, null, 1) + "\n"); const again = await read(lang, had, changed); found = Object.fromEntries(redo.filter((k) => again[k] || !changed.includes(k)).map((k) => [k, again[k] ?? found[k]]));
  }
  console.log(`${lang}: ${first} found, ${Object.keys(found).length} left\n${Object.entries(found).map(([k, why]) => `  ${k}\n     ${had[k]}\n     ${why}`).join("\n")}`);
}
console.log(calls, "requests");
