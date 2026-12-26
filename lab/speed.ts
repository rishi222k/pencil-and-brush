// How much of the device's time does watching take? One process, nothing else running, on this laptop. A phone is slower: Rishi's test will say how much.
import { fit, sample, sparse, widest } from "../src/live/follow.ts";
import { findPage, movedPage, PageMemory } from "../src/live/page.ts";
import { session } from "./watch.ts";
const s = session(75), { sim } = s, q = findPage(sim.frame(0))!.quad, mem = new PageMemory(q), book = sample([...s.old, ...s.add]), part = sample(s.add), t: Record<string, number[]> = { "find the page": [], "update the memory": [], "compare with the book": [] }; let before: Float32Array | null = null;
const time = (k: string, f: () => void) => { const a = performance.now(); f(); t[k].push(performance.now() - a); };
for (let k = 0; k * 0.2 < sim.length; k++) { const f = sim.frame(k * 0.2); if (k % 2 === 0) time("find the page", () => { movedPage(findPage(f), q, null); }); time("update the memory", () => mem.see(f)); if (k === 5) before = mem.ink.slice(); if (before && k % 2 === 0) time("compare with the book", () => { const n = sparse(mem.lines(before!)), g = fit(sparse(mem.lines()), book); if (g) widest(n, g, book, part); }); }
for (const [k, v] of Object.entries(t)) { v.sort((a, b) => a - b); console.log(k.padEnd(24), "middle", v[v.length >> 1].toFixed(1), "ms, slowest", v[v.length - 1].toFixed(1), "ms"); }
