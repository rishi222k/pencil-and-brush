// Is a small model a good second opinion, and which picture should it be shown? About 85 small requests, spaced out.
// Run: node lab/clef.ts            Results: lab/out/clef/answers.json
import { readFileSync, writeFileSync } from "node:fs";
import { BOOK } from "../src/lib/lessons.ts";
import { sarvam, wait } from "./voice/key.ts";
type Page = { id: number; lesson: string; step: number; bad: boolean; kind: string | null; spot: [number, number] | null };
const pages: Page[] = JSON.parse(readFileSync("lab/out/clef/" + (process.argv[2] ?? "pages") + ".json", "utf8")), pic = (n: string) => "data:image/jpeg;base64," + readFileSync(`lab/out/clef/${n}.jpg`).toString("base64");
const CELLS = ["top left", "top middle", "top right", "middle left", "centre", "middle right", "bottom left", "bottom middle", "bottom right"];
/** One prepared sentence per kind of slip. The model only picks which is true, or none. */
const SAY = { fine: "None of these: it follows the book, with only small wobbles", squash: "One shape is clearly narrower than in the book", bulge: "One line has a clear bump or dent that the book's line does not have", shift: "One shape sits in a clearly different place, next to the others, than in the book" };
const about = (two: string) => `Image 1 is the book's picture. Image 2 is ${two}. Their size and place on the page may differ, and small wobbles are fine.`;
const SEEN = { camera: "the person's page, seen by a phone at an angle, with faint pencil lines", memory: "the person's drawing, cleaned up", both: "the person's drawing in black, with the book's lines laid over it as blue dots" } as const;
const ask = (which: string) => ({
  slip: { type: "noul", instructions: `${which}Is there one clear difference in shape, width or place between the person's drawing and the book, big enough that it is worth redrawing?` },
  say: { type: "choice", instructions: `${which}Which sentence is true of the person's drawing?`, criteria: SAY },
  where: { type: "choice", instructions: `${which}Where in the person's picture is the biggest difference from the book?`, criteria: Object.fromEntries(CELLS.map((c) => [c, null])) },
  hand: { type: "noul", instructions: `${which}Is a hand or pencil in front of part of the drawing?` },
});
type Ans = { slip: { noul: number }; say: { choice: string; probabilities: Record<string, number> }; where: { choice: string }; hand: { noul: number } };
const clef = async (body: object) => { const t = performance.now(), j = (await (await sarvam("/v2/systemone", { model: "clef", ...body })).json()) as { answers: Record<string, never>; usage: { input_tokens: number } }; return { ms: Math.round(performance.now() - t), tokens: j.usage.input_tokens, answers: j.answers }; };
const one = async (p: Page, when: string, view: keyof typeof SEEN) => { const r = await clef({ state: { step: BOOK.find((b) => b.id === p.lesson)!.stages[p.step - 1].say, pictures: about(SEEN[view]) }, images: [pic(`${p.id}-book`), pic(`${p.id}-${when}-${view}`)], questions: ask("") }), a = r.answers as unknown as Ans; return { ...p, when, view, ms: r.ms, tokens: r.tokens, slip: +a.slip.noul.toFixed(3), say: a.say.choice, fine: +a.say.probabilities.fine.toFixed(3), where: a.where.choice, hand: +a.hand.noul.toFixed(3) }; };
const only = process.argv[3]; const out: Awaited<ReturnType<typeof one>>[] = [], jobs: (() => Promise<unknown>)[] = [];
for (const v of (only ? [only] : ["camera", "memory", "both"]) as (keyof typeof SEEN)[]) for (const p of pages) jobs.push(async () => out.push(await one(p, "done", v)));
if (!only) for (const p of pages.slice(0, 8)) jobs.push(async () => out.push(await one(p, "hand", "camera")));
// Five people in one request: does each still get the same answer, and how much slower is it?
const groups: object[] = []; if (!only) for (let g = 0; g < 4; g++) jobs.push(async () => {
  const five = pages.filter((_, i) => i % 4 === g), imgs = five.flatMap((p) => [pic(`${p.id}-book`), pic(`${p.id}-done-both`)]);
  const r = await clef({ state: { people: five.map((p, i) => ({ person: i + 1, step: BOOK.find((b) => b.id === p.lesson)!.stages[p.step - 1].say, book_picture: `image ${i * 2 + 1}`, their_page: `image ${i * 2 + 2}: ${SEEN.both}` })), note: "Size and place on the page may differ, and small wobbles are fine." }, images: imgs, questions: Object.fromEntries(five.flatMap((p, i) => Object.entries(ask(`Person ${i + 1}, images ${i * 2 + 1} and ${i * 2 + 2} only. `)).map(([k, v]) => [`p${i}_${k}`, v]))) });
  groups.push({ ms: r.ms, tokens: r.tokens, people: five.map((p, i) => ({ id: p.id, bad: p.bad, slip: +(r.answers[`p${i}_slip`] as { noul: number }).noul.toFixed(3), say: (r.answers[`p${i}_say`] as { choice: string }).choice })) }); });
const t0 = performance.now(); await Promise.all(jobs.map(async (j, i) => { await wait(i * 750); try { await j(); } catch (e) { console.log("trouble", (e as Error).message.slice(0, 160)); } }));
writeFileSync(`lab/out/clef/answers${only ? "-fresh" : ""}.json`, JSON.stringify({ out, groups })); const mid = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1];
console.log(jobs.length, "requests in", Math.round((performance.now() - t0) / 1000), "s");
for (const v of only ? [only] : ["camera", "memory", "both"]) { const r = out.filter((o) => o.view === v && o.when === "done"), b = r.filter((o) => o.bad), g = r.filter((o) => !o.bad); let auc = 0; for (const x of b) for (const y of g) auc += x.slip > y.slip ? 1 : x.slip === y.slip ? 0.5 : 0; console.log(v.padEnd(7), `slip vs good told apart ${((100 * auc) / (b.length * g.length)).toFixed(0)}%`, "| slips:", b.map((o) => o.slip.toFixed(2)).join(" "), "| good:", g.map((o) => o.slip.toFixed(2)).join(" "), "| right sentence:", b.filter((o) => o.say === o.kind).length, "of", b.length, "and stays quiet", g.filter((o) => o.say === "fine").length, "of", g.length, "| ms", mid(r.map((o) => o.ms)), "max", Math.max(...r.map((o) => o.ms)), "| tokens", mid(r.map((o) => o.tokens))); }
console.log("hand seen when there:", out.filter((o) => o.when === "hand").map((o) => o.hand).join(" "), "| when not:", out.filter((o) => o.view === "camera" && o.when === "done").map((o) => o.hand).join(" "));
for (const g of groups as { ms: number; tokens: number; people: { id: number; bad: boolean; slip: number; say: string }[] }[]) console.log("five in one:", g.ms, "ms", g.tokens, "tokens |", g.people.map((p) => { const s = out.find((o) => o.id === p.id && o.view === "both")!; return `${p.id}${p.bad ? "*" : ""} ${p.slip} (alone ${s.slip}) ${p.say === s.say ? "same" : `${p.say}/${s.say}`}`; }).join(", "));
