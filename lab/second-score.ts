// Reads what GPT-Live noted in lab/second.ts and scores it. Run: node --no-warnings lab/second-score.ts lab/out/second-ours.json
// A note on a drawing with a slip counts only if it came after the slip began to show. Whether a note names the right part is for a person to read, so all are printed.
import { readFileSync } from "node:fs";
import { drawing } from "./second-drawings.ts";
import { Sim } from "./sim.ts";
type Row = { name: string; bad: boolean; what: string; notes: { at: number; text: string }[]; slipEnd: number | null; seconds: number; connectMs: number; billed: number; fps: number; asked: { at: number; text: string; after: number } | null; trouble?: string };
const all = JSON.parse(readFileSync(process.argv[2], "utf8")) as Row[], ran = all.filter((r) => !r.trouble), mid = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1];
const from = (r: Row) => { if (!r.bad) return 0; const d = drawing(r.name), sim = new Sim(d.paths, d.scene, d.first); return d.slipEnd === null ? Math.min(...(d.what === "no scales" ? [0] : d.scene.press!.flatMap((p, i) => (i >= d.first && p <= 0.3 ? [sim.times[i][0]] : [])))) : sim.times[d.slipEnd][0]; };
for (const [kind, name] of [["line", "Outlines"], ["shade", "Shading with no scales drawn"], ["full", "Finished shading"]]) {
  const rows = ran.filter((r) => r.name.startsWith(kind)), good = rows.filter((r) => !r.bad), bad = rows.filter((r) => r.bad), hits = bad.map((r) => ({ r, n: r.notes.find((n) => n.at >= from(r) && (r.what !== "faint fin" || /fin/i.test(n.text)) && (r.what !== "no scales" || /scale/i.test(n.text))) })).filter((x) => x.n), late = hits.filter((x) => x.r.slipEnd).map((x) => +(x.n!.at - x.r.slipEnd!).toFixed(1));
  if (rows.length) console.log(`${name}: ${rows.length} drawings | slips noted ${hits.length} of ${bad.length} | good ones wrongly noted ${good.filter((r) => r.notes.length).length} of ${good.length} | notes per minute ${(rows.reduce((s, r) => s + r.notes.length, 0) / (rows.reduce((s, r) => s + r.seconds, 0) / 60)).toFixed(1)}${late.length ? ` | seconds after the line ended: middle ${mid(late)}, slowest ${Math.max(...late)}` : ""}`);
}
const fine = /^that.?s it|nothing stands out/i, seen = ran.filter((r) => r.asked);
if (seen.length) {
  const bad = seen.filter((r) => r.bad), good = seen.filter((r) => !r.bad);
  console.log(`Asked at the end: slips pointed at ${bad.filter((r) => !fine.test(r.asked!.text)).length} of ${bad.length} | good ones called fine ${good.filter((r) => fine.test(r.asked!.text)).length} of ${good.length} | answered after: middle ${mid(seen.map((r) => r.asked!.after))} s | no answer ${ran.length - seen.length}`);
}
const cost = ran.reduce((s, r) => s + r.billed, 0);
if (ran.length) console.log(`OpenAI counted ${cost.toFixed(0)} s for ${ran.reduce((s, r) => s + r.seconds, 0).toFixed(0)} s of watching, about $${((cost / 60) * 0.07).toFixed(2)} | pictures a second: lowest ${Math.min(...ran.map((r) => r.fps))}`);
if (ran.length) console.log(`Ready to watch after: middle ${mid(ran.map((r) => r.connectMs))} ms, slowest ${Math.max(...ran.map((r) => r.connectMs))} ms`); if (all.length > ran.length) console.log(`Did not run: ${all.length - ran.length} (${[...new Set(all.filter((r) => r.trouble).map((r) => r.trouble))].join(", ")})`);
for (const r of [...ran].sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }))) {
  const d = drawing(r.name);
  console.log(`${r.name} ${d.lesson} ${d.step + 1} [${r.what}${r.slipEnd ? `, line ends ${r.slipEnd}` : ""}] ${r.notes.map((n) => `${n.at} s: ${n.text}`).join(" | ") || "silent"}  ASKED: ${r.asked?.text ?? "no answer"}`);
}
