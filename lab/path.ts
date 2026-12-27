// Can the vision model follow the drawings on the path? The live look, exactly as the app asks for it, on every step of every drawing:
// with the step on the page, with only the step before it, and for some steps with one part left out. It should let the first pass, and name what is missing in the others.
// The pages are our own pictures: bent a little, drawn lighter, tilted, on a wooden table in uneven light. Easier than a real person's page, so read the result as a lower bar.
// Run: node --no-warnings --experimental-transform-types --import ./lab/resolve.mjs lab/path.ts [ask|score|show] [pear,eye-3]     (SEED=1 tilts the pages another way, SIZE=1280 sends a larger photo than the app does, PLAIN=1 leaves the photo as the camera took it, BY=1.7 makes it clearer than the app does, SMALL=0.65 draws it smaller and to one side, SLOW=1 asks one at a time with a pause, for when people are using the app)     All of it is about 115 looks, or ₹17.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { CLOSE } from "../src/lib/camera.ts";
import { DRAWINGS } from "../src/lib/lessons.ts";
import { LIVE } from "../src/live/books.ts";
import { SAYS } from "../src/live/says.ts";
import { lookAtParts } from "../src/server/sarvam.ts";
import { photo, seen, SEED, SIZE, type Hole } from "./pages.ts";
import { key, wait } from "./voice/key.ts";
process.env.SARVAM_API_KEY = key; const DIR = `lab/out/path-${SEED}-${SIZE}${process.env.TAG ?? ""}`; mkdirSync(DIR, { recursive: true });
const SHAFT = [[214, 1012], [262, 880], [346, 726], [462, 566], [606, 416], [770, 292], [902, 222]].map(([x, y]) => [x / 1100, y / 1100]);
/** How far a spot is from the middle line of the feather. Below nought is the upper left side. */
const fromShaft = (x: number, y: number) => SHAFT.slice(1).map(([bx, by], i) => { const [ax, ay] = SHAFT[i], ux = bx - ax, uy = by - ay, t = Math.min(1, Math.max(0, ((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy))); return Math.hypot(x - ax - t * ux, y - ay - t * uy) * Math.sign(ux * (y - ay) - uy * (x - ax)); }).reduce((a, b) => (Math.abs(b) < Math.abs(a) ? b : a));
const HOLES: Record<string, Hole[]> = {
  shapes: [{ step: 1, part: 2, at: (x, y) => y > (x < 0.234 ? 0.153 + (x - 0.093) * 0.49 : 0.222 - (x - 0.234) * 0.417) + 0.014 }, { step: 2, part: 1, at: (x, y) => x > 0.47 && y < 0.187 }, { step: 3, part: 2, at: (x, y) => x < 0.5 && y > 0.8 }, { step: 4, part: 2, at: (x, y) => x > 0.5 && y > (x < 0.659 ? 0.789 + (x - 0.536) * 0.667 : 0.871 - (x - 0.659) * 0.384) - 0.014 }],
  perspective: [{ step: 1, part: 2, at: (x, y) => Math.hypot(x - 0.5, y - 0.4655) < 0.013 }, { step: 2, part: 1, at: (x, y) => x < 0.45 && y > 0.55 }, { step: 2, part: 3, at: (_, y) => y < 0.37 }, { step: 3, part: 1, at: (x, y) => x < 0.494 && y > 0.478 }, { step: 3, part: 2, at: (x, y) => x > 0.506 && y > 0.478 }],
  pear: [{ step: 1, part: 2, at: (x, y) => y < 0.385 || Math.abs(Math.hypot(x - 0.442, y - 0.299) - 0.124) < 0.02 }, { step: 2, part: 2, at: (_, y) => y < 0.178 }, { step: 3, part: 2, at: (x, y) => y > 0.6 && Math.hypot((x - 0.4) / 0.2473, (y - 0.5955) / 0.24) > 1.02 }, { step: 5, part: 2, at: (_, y) => y < 0.178 }],
  feather: [{ step: 1, part: 2, at: (x, y) => Math.abs(fromShaft(x, y)) > 0.02 }, { step: 3, part: 2, at: (x, y) => fromShaft(x, y) > 0.008 }, { step: 5, part: 3, at: (x, y) => x < 0.4 && y > 0.56 }],
  shell: [{ step: 1, part: 2, at: (x, y) => x + y < 0.62 }],
  eye: [{ step: 2, part: 2, at: (x, y) => Math.hypot(x - 0.5, y - 0.505) < 0.075 }, { step: 3, part: 1, at: (_, y) => y < 0.375 }, { step: 7, part: 2, at: (_, y) => y > 0.6 }],
};
type Row = { id: string; step: number; kind: "done" | "before" | "without"; part: number; there: boolean; all?: boolean; view: string; note: string; ms: number };
const pick = process.argv[3]?.split(","), jobs = DRAWINGS.flatMap((d) => d.stages.flatMap((_, i) => [{ d, i, kind: "done" as const, hole: undefined }, { d, i, kind: "before" as const, hole: undefined }, ...(HOLES[d.id] ?? []).filter((h) => h.step === i + 1).map((hole) => ({ d, i, kind: "without" as const, hole }))])).filter((j) => !pick || pick.includes(j.d.id) || pick.includes(`${j.d.id}-${j.i + 1}`)), file = (j: (typeof jobs)[number]) => `${DIR}/${j.d.id}-${j.i + 1}-${j.kind}${j.hole?.part ?? ""}`;
const mode = process.argv[2] ?? "ask";
if (mode !== "score") {
  const todo = jobs.filter((j) => mode === "show" || !existsSync(file(j) + ".json"));
  await Promise.all((process.env.SLOW ? [0] : [0, 1, 2]).map(async () => { for (let j; (j = todo.shift()); ) { if (process.env.SLOW && mode !== "show") await wait(2000);
    const near = LIVE[j.d.id].near?.[j.i], img = await photo(j.d, j.kind === "before" ? j.i - 1 : j.i, j.hole, near ? Math.max(SIZE, CLOSE) : SIZE); writeFileSync(file(j) + ".jpg", img); if (mode === "show") continue;
    for (let n = 0; ; n++) try { const t = performance.now(), r = await lookAtParts({ drawing: j.d, stage: j.d.stages[j.i], parts: LIVE[j.d.id].parts[j.i], near, seen: await seen(j.d, j.i), paper: "data:image/jpeg;base64," + img.toString("base64") }); writeFileSync(file(j) + ".json", JSON.stringify({ id: j.d.id, step: j.i + 1, kind: j.kind, part: j.hole?.part ?? 0, there: r.there, all: r.done === 1 && !r.off, view: r.view, note: r.note, ms: Math.round(performance.now() - t) } satisfies Row)); break; } catch (e) { if (n > 3) throw e; await wait(4000 * (n + 1)); }
  } }));
}
if (mode !== "show") {
  const rows = jobs.filter((j) => existsSync(file(j) + ".json")).map((j) => JSON.parse(readFileSync(file(j) + ".json", "utf8")) as Row), of = (k: Row["kind"]) => rows.filter((r) => r.kind === k), named = (r: Row) => { const p = SAYS[r.id][r.step - 1].parts[r.part - 1]; return [p.add, p.more, p.fix].includes(r.note); };
  const line = (id?: string) => { const f = (k: Row["kind"]) => of(k).filter((r) => !id || r.id === id); return `${(id ?? "all").padEnd(8)} finished step let through ${f("done").filter((r) => r.there).length} of ${f("done").length} | step not drawn yet noticed ${f("before").filter((r) => !r.there).length} of ${f("before").length} | one part left out noticed ${f("without").filter((r) => !r.there).length} of ${f("without").length}, and named ${f("without").filter(named).length}`; };
  for (const d of DRAWINGS) if (rows.some((r) => r.id === d.id)) console.log(line(d.id)); console.log(line()); const ms = rows.map((r) => r.ms).sort((a, b) => a - b); console.log(`time for a look: middle ${ms[ms.length >> 1]} ms, slowest ${ms.at(-1)} ms`);
  for (const r of rows) if (r.kind === "done" ? !r.there : r.there || (r.kind === "without" && !named(r))) console.log(`  ${r.id} ${r.step} ${r.kind}${r.part ? " part " + r.part : ""}: ${r.view}, ${r.there ? "let through" : "sent back"} | ${r.note}`);
}
