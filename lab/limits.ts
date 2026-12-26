// How many people can draw at once before Sarvam starts refusing us? A stand-in with the published Pay as you go limits. No calls to anyone.
// The request rates marked "guess" are ours. Change them here if real sessions look different.
import { rng } from "./sim.ts";
const LIMIT = { decide: 120, talk: 60, gemma: 50, translate: 60, voiceOpen: 150, earsOpen: 150, sttRest: 150, ttsRest: 60 } as const; type K = keyof typeof LIMIT;
const TURNS = 3, OPEN = 0.5, PIECES = 1.5, CUTS = 1; // per person per minute (guess): 3 things said, half of them open questions, 1.5 pauses in each, 1 cut-off
const designs: Record<string, Partial<Record<K, number>>> = {
  "today, Sarvam only": { sttRest: TURNS, decide: TURNS, talk: TURNS * OPEN, gemma: 4.5, translate: 4.5 + TURNS * OPEN },
  "A. the book knows": { decide: TURNS * PIECES + 1, talk: TURNS * OPEN, voiceOpen: CUTS + TURNS * OPEN * 0.2, earsOpen: 0.1 },
  "B. one wire, a look each second": { decide: TURNS * PIECES + 60, talk: TURNS * OPEN, voiceOpen: CUTS, earsOpen: 0.1 },
  "B. one wire, a look per finished line": { decide: TURNS * PIECES + 7.9, talk: TURNS * OPEN, voiceOpen: CUTS, earsOpen: 0.1 },
  "B. same, five people per look": { decide: TURNS * PIECES + 7.9 / 5, talk: TURNS * OPEN, voiceOpen: CUTS, earsOpen: 0.1 },
};
function refused(per: Partial<Record<K, number>>, people: number, seed: number) {
  const r = rng(seed); let all = 0, no = 0; for (const [k, v] of Object.entries(per) as [K, number][]) { const rate = (v * people) / 60, win: number[] = []; let t = 0; while (t < 900) { t += -Math.log(1 - r()) / rate; all++; while (win.length && win[0] < t - 60) win.shift(); if (win.length >= LIMIT[k]) no++; else win.push(t); } } return no / all;
}
export const people = (per: Partial<Record<K, number>>) => { let n = 0; while (n < 200) { let bad = 0; for (let s = 0; s < 8; s++) bad += refused(per, n + 1, s * 31 + n) / 8; if (bad > 0.01) break; n++; } return n; };
if (import.meta.main) for (const [name, per] of Object.entries(designs)) { const first = (Object.entries(per) as [K, number][]).sort((a, b) => b[1] / LIMIT[b[0]] - a[1] / LIMIT[a[0]])[0]; console.log(name.padEnd(40), String(people(per)).padStart(3), "people |", Object.values(per).reduce((s, v) => s + v, 0).toFixed(1), "requests a minute each | first to run out:", first[0]); }
