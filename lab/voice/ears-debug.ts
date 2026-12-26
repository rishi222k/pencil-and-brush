// Which interruptions are never heard? Same rooms as interrupt.ts, split by who spoke.
import { room } from "./interrupt.ts";
const who = ["side_hi", "right_hi", "right_en", "other_en", "other_hi"], t: Record<string, string> = {};
for (const echo of [0.02, 0.1, 0.25]) for (const scratch of [false, true]) { const n = who.map(() => 0); for (let i = 0; i < 300; i++) { const r = room(i, true, scratch, echo); if (r.at < 0) n[i % 5]++; } t[`${echo} ${scratch}`] = who.map((w, k) => `${w} ${n[k]}/60`).join("  "); }
console.log(t);
