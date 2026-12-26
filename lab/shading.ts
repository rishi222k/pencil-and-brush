// An experiment, not part of the app: can the device judge shading by itself?
import { lay, type Fit } from "../src/live/follow.ts";
import { PH, PW, type PageMemory, type Pt } from "../src/live/page.ts";

/** A part of the picture that a shading step asks for: an area to darken, or a place for small marks. `at` are spots spread over it, in the book's units. */
export type Part = { name: string; kind: "dark" | "marks"; at: Pt[] };
/** The straightened page as the camera sees it now. The app keeps it to itself, so this experiment reaches in. */
const grey = (mem: PageMemory) => (mem as unknown as { L: Float32Array }).L;
const B = 10, BW = PW / B, BH = PH / B, AROUND = 6;

/**
 * How much darker each part of the page has become since the step began. It compares the page with itself, so the paper's colour,
 * a shadow or a lamp doesn't matter, and it needs no model and no connection.
 */
export class Shade {
  private was: Float32Array; private now: Float32Array; private seen = new Uint16Array(PW * PH);
  constructor(mem: PageMemory) { this.was = grey(mem).slice(); this.now = grey(mem).slice(); }
  /** Call it with every look. Spots under a hand keep what was last seen there. */
  see(mem: PageMemory) {
    const { was, now, seen } = this, L = grey(mem), ratio = new Float32Array(BW * BH).fill(-1);
    for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) { if (mem.covered[y * BW + x]) continue; let a = 0, b = 0; for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) { const k = (y * B + j) * PW + x * B + i; a += L[k]; b += was[k]; } ratio[y * BW + x] = a / b; }
    for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) {
      if (ratio[y * BW + x] < 0) continue; const near: number[] = [];
      for (let j = Math.max(0, y - AROUND); j <= Math.min(BH - 1, y + AROUND); j++) for (let i = Math.max(0, x - AROUND); i <= Math.min(BW - 1, x + AROUND); i++) if (ratio[j * BW + i] >= 0) near.push(ratio[j * BW + i]);
      const light = near.sort((a, b) => a - b)[Math.floor(near.length * 0.7)]; // most of the page around here is bare paper, so this is how the light changed
      for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) { const k = (y * B + j) * PW + x * B + i, n = ++seen[k]; now[k] += (L[k] / light - now[k]) * Math.max(1 / n, 0.15); }
    }
  }
  /** How much of the light a spot has lost since the step began, from 0 to 1. */
  private lost(x: number, y: number) { let s = 0, n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = Math.round(x) + i, Y = Math.round(y) + j; if (X < 0 || Y < 0 || X >= PW || Y >= PH) continue; const k = Y * PW + X; s += 1 - this.now[k] / this.was[k]; n++; } return n ? s / n : 0; }
  /** For an area: how dark it got on average. For small marks: the share of spots with something new beside them. `place` turns the page the way it lies. */
  amount(part: Part, f: Fit, place: (p: Pt) => Pt, cut: number) {
    const spots = part.at.map((q) => place(lay(f, q))); if (part.kind === "dark") return spots.reduce((s, [x, y]) => s + this.lost(x, y), 0) / spots.length;
    const r = Math.max(3, Math.round(f.s * 0.02)); return spots.filter(([x, y]) => { let n = 0; for (let j = -r; j <= r; j += 2) for (let i = -r; i <= r; i += 2) if (this.lost(x + i, y + j) > cut && ++n >= 3) return true; return false; }).length / spots.length;
  }
}
