/**
 * A pretend person drawing a whole lesson: they draw a step when the app shows it, make one clear slip, and redraw that line when told.
 * It is NOT real pencil. It lets us run a lesson from first line to last against known answers, in a test and in the browser.
 */
import type { Frame, Pt, Quad } from "../src/live/page.ts";
import { pose, redraw, rng, Sim, type Path } from "./sim.ts";
type Lines = { all: Path[]; add: Path[] }[];
/** The sheet on its side, as a laptop or a phone across the table sees it. */
const LYING = (r: () => number): Quad => { const j = () => (r() - 0.5) * 20, w = 410; return [[640 - w + j(), 660 + j()], [640 - w * 0.8 + j(), 95 + j()], [640 + w * 0.8 + j(), 95 + j()], [640 + w + j(), 660 + j()]]; };
export class Person {
  /** When the pencil leaves the page for the last time in this step, in seconds. */
  restsAt = 0; fixed = false;
  private sim: Sim | null = null; private from = 0; private good: Path[][]; private bad: Path[][]; private scene; private step = 0; private slipIn: number; private wait: number; private lines: Lines;
  constructor(lines: Lines, o: { seed?: number; lying?: boolean; slipIn?: number; speed?: number; wait?: number } = {}) {
    this.lines = lines; this.slipIn = o.slipIn ?? -1; this.wait = o.wait ?? 0; const seed = o.seed ?? 11, r = rng(seed), quad = o.lying ? LYING(r) : pose(r), adds = lines.map((l) => l.add);
    const big = this.slipIn < 0 ? -1 : adds.slice(0, this.slipIn).flat().length + adds[this.slipIn].map((p, k) => [p.length, k]).sort((a, b) => b[0] - a[0])[0][1];
    const hand = (slips: boolean) => { const all = redraw(adds.flat(), { size: o.lying ? 480 : 380, angle: 0.06, at: [240, 340], wobble: 0.01 }, rng(seed + 1), slips ? { kind: "bulge", path: big, amount: 0.22, at: 0.5 } : undefined).map((p) => (o.lying ? p.map(([x, y]) => [240 + y - 340, 340 - (x - 240)] as Pt) : p)); let n = 0; return adds.map((a) => all.slice(n, (n += a.length))); };
    this.good = hand(false); this.bad = big < 0 ? this.good : hand(true); this.scene = { quad, dark: 0.3, noise: 4, light: 0.25, seed, speed: o.speed ?? 240, rest: 0.5 };
  }
  private draw(old: Path[], add: Path[], t: number) { this.sim = new Sim([...old, ...add], this.scene, old.length); this.from = t; const last = this.sim.times.at(-1)!; this.restsAt = t + this.wait + last[1]; }
  /** The app shows a new step. */
  begin(step: number, t: number) { this.step = step; this.draw(this.good.slice(0, step).flat(), this.slipIn === step ? this.bad[step] : this.good[step], t); }
  /** They rub out the line that was off and draw it again. */
  redo(t: number) { if (this.slipIn !== this.step || this.fixed) return; this.fixed = true; const g = this.good[this.step], b = this.bad[this.step], at = g.findIndex((p, i) => Math.max(...p.map((q, k) => Math.hypot(q[0] - b[i][k][0], q[1] - b[i][k][1]))) > 8); this.draw([...this.good.slice(0, this.step).flat(), ...g.filter((_, i) => i !== at)], [g[at]], t); }
  frame(t: number): Frame { if (!this.sim) this.sim = new Sim([], this.scene); return this.sim.frame(Math.max(0, t - this.from - this.wait)); }
}
