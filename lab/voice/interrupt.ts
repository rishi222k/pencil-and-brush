// How soon does the app go quiet when someone talks over it? And does its own echo, or a pencil, ever fool it?
// Sound is mixed here, so every answer is known. No calls to anyone. Real phones remove echo in their own way: this is not that.
import { readFileSync, writeFileSync } from "node:fs";
import { Ears, FRAME } from "../../src/live/ears.ts";
import { rng } from "../sim.ts";
const load = (k: string) => { const b = readFileSync(`lab/out/voice/${k}.wav`), i = b.indexOf("data") + 8; return Float32Array.from({ length: (b.length - i) >> 1 }, (_, j) => b.readInt16LE(i + j * 2) / 32768); };
const app = ["um_en", "tail_hi", "tail_ta", "tail_en"].map(load), people = ["side_hi", "right_hi", "right_en", "other_en", "other_hi"].map(load), FADE = 30;
const rms = (x: Float32Array) => Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length);
export function room(id: number, talks: boolean, scratch: boolean, echo: number) {
  const r = rng(id), n = 16000 * 7, mic = new Float32Array(n), own = new Float32Array(n), a = app[id % app.length], delay = Math.floor((0.06 + r() * 0.12) * 16000);
  for (let i = 0; i < n; i++) own[i] = a[i % (a.length + 3000)] ?? 0; let lp = 0;
  for (let i = 0; i < n; i++) { lp += ((own[i - delay] ?? 0) - lp) * 0.5; mic[i] = lp * echo + (r() - 0.5) * 0.006; }
  if (scratch) for (let t = 0.3; t < 6.8; t += 0.25 + r() * 0.5) { const len = (0.1 + r() * 0.35) * 16000, at = Math.floor(t * 16000), amp = 0.03 + r() * 0.09; let prev = 0; for (let i = 0; i < len && at + i < n; i++) { const w = r() - 0.5; mic[at + i] += (w - prev * 0.6) * amp * Math.sin((3.14 * i) / len); prev = w; } }
  // The app has been talking for at least 1.5 s before anyone cuts in.
  const p = people[id % people.length], start = Math.floor((1.5 + r() * 2) * 16000), level = 0.35 + r() * 0.65; let on = 0; for (; on < p.length && rms(p.subarray(on, on + FRAME)) < 0.012; on += FRAME); if (talks) for (let i = 0; i < p.length && start + i < n; i++) mic[start + i] += p[i] * level;
  const ears = new Ears(); let at = -1; for (let i = 0; i + FRAME <= n; i += FRAME) if (ears.hear(mic.subarray(i, i + FRAME), rms(own.subarray(i, i + FRAME))) === "start") { at = (i + FRAME) / 16; break; }
  return { at, onset: talks ? (start + on) / 16 : -1 };
}
if (import.meta.main) {
const N = 300, SEED = Number(process.argv[2] ?? 0), out: object[] = [];
for (const echo of [0.02, 0.1, 0.25]) for (const scratch of [false, true]) {
  const hit: number[] = []; let early = 0, never = 0, fooled = 0;
  for (let i = 0; i < N; i++) { const t = room(SEED + i, true, scratch, echo); if (t.at < 0) never++; else if (t.at < t.onset - 20) early++; else hit.push(t.at - t.onset + FADE); if (room(SEED + i + 5000, false, scratch, echo).at >= 0) fooled++; }
  hit.sort((a, b) => a - b); const row = { echo, scratch, quietMid: Math.round(hit[hit.length >> 1]), quiet95: Math.round(hit[Math.floor(hit.length * 0.95)]), caught: hit.length, early, never, fooled, of: N }; out.push(row); console.log(JSON.stringify(row));
}
writeFileSync("lab/out/interrupt.json", JSON.stringify(out));
}
