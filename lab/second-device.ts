// How the device's own eyes did on the outlines that GPT-Live is tried on. Run after: node --no-warnings lab/watch.ts calm
import { readFileSync } from "node:fs";
import { OFF } from "../src/live/eyes.ts";
type Row = { id: number; lesson: string; step: number; bad: boolean; kind?: string; by: number; said: number; slipEnd: number | null };
const FRESH = [72, 92, 74, 93, 75, 94, 76, 96, 78, 97, 79, 99, 81, 138, 120, 139, 121, 140, 122, 141, 123, 143];
const all = JSON.parse(readFileSync("lab/out/watch-calm.json", "utf8")) as Row[];
for (const [name, want] of [["First set", (i: number) => (i >= 108 && i < 120) || (i >= 126 && i < 138)], ["Fresh set", (i: number) => FRESH.includes(i)]] as const) {
  const rows = all.filter((r) => want(r.id)), bad = rows.filter((r) => r.bad), good = rows.filter((r) => !r.bad), told = bad.filter((r) => r.said > 0);
  console.log(`${name}, device alone: ${rows.length} outlines | slips raised while drawing ${told.length} of ${bad.length} | found by the end ${bad.filter((r) => r.by > OFF).length} | good ones interrupted ${good.filter((r) => r.said > 0).length} of ${good.length}`);
  console.log(`Missed: ${bad.filter((r) => r.said <= 0).map((r) => `${r.id} ${r.lesson} ${r.step} ${r.kind}`).join(", ") || "none"}`);
}
