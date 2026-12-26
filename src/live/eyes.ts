import type { Slip } from "./decide.ts";
import { covered, fit, lay, sample, sparse, widest, type Fit } from "./follow.ts";
import { findPage, like, movedPage, PageMemory, tall, thicker, through, mapTo, PH, PW, type Frame, type Pt, type Quad } from "./page.ts";

/** Quarter turns that bring the page the right way up. A laptop sees it upside down, and a sheet may lie on its side. */
export type Turn = 0 | 1 | 2 | 3;
export const upright = ([x, y]: Pt, t: Turn): Pt => (t === 0 ? [x, y] : t === 1 ? [PH - y, x] : t === 2 ? [PW - x, PH - y] : [y, PW - x]);
export const onPage = ([x, y]: Pt, t: Turn): Pt => (t === 0 ? [x, y] : t === 1 ? [y, PH - x] : t === 2 ? [PW - x, PH - y] : [PW - y, x]);
/** The drawing shows which way is up: the book's lines fit it well one way round and badly the other three. Null while that is not clear. */
export function wayUp(page: Pt[], book: Pt[]): Turn | null {
  const all = ([0, 1, 2, 3] as Turn[]).map((t) => ({ t, f: fit(page.map((p) => upright(p, t)), book) })).filter((x) => x.f).sort((a, b) => a.f!.cost - b.f!.cost), [a, b] = all;
  return a && b && page.length * 6 > book.length * 0.014 * a.f!.s * 0.75 && a.f!.cost < b.f!.cost * 0.75 ? a.t : null;
}

/** Further off than this, as a share of these lines' size, is worth a word. Chosen on 72 pretend drawings, checked on others. */
export const OFF = 0.06;
export type Seen = { done: number; slip: Slip | null; sure: boolean; hidden: number; drawing: boolean };
/** Follows one step of the drawing from the lines on the page, wherever they came from. */
export class Step {
  where: Fit | null = null; done = 0; slip: Slip | null = null;
  /** True once the lines were judged and nothing stood out. "No slip yet" is not the same thing: it may only mean we cannot tell. */
  sure = false;
  /** Lines finished so far. For the lab. */
  finished = 0; grew = -9;
  readonly book: Pt[]; private part: Pt[]; private each: Pt[][]; private near: number[]; private first: boolean;
  private last = 0; private open = false; private streak = 0; private spot: Pt | null = null;
  /** The book's lines: the ones already there, and the ones this step adds. */
  constructor(old: Pt[][], add: Pt[][]) {
    this.book = sample([...old, ...add]); this.part = sample(add); this.each = add.map((p) => sample([p])); this.first = !old.length;
    // A short line beside a long one must not count as drawn.
    this.near = add.map((p) => { const x = p.map((q) => q[0]), y = p.map((q) => q[1]); return Math.min(0.2, Math.max(0.06, Math.hypot(Math.max(...x) - Math.min(...x), Math.max(...y) - Math.min(...y)) * 0.35)); });
  }
  bumped() { this.where = null; this.streak = 0; this.sure = false; }
  /** `all` is every line on the page, `fresh` the ones drawn in this step. Call it two or three times a second. */
  look(all: () => Pt[], fresh: Pt[], t: number, calm = true) {
    const { book, part, first } = this; if (fresh.length - this.last >= 3) { this.grew = t; this.last = fresh.length; this.open = true; }
    if (this.last - fresh.length >= 8) { this.grew = t; this.last = fresh.length; this.where = null; } // something was rubbed out, so what follows is a new line even if the page ends up no fuller
    if (this.open && t - this.grew >= 0.8) { this.open = false; this.finished++; }
    if (fresh.length < 8 || t - this.grew < 0.4 || t - this.grew >= 2.2) return;
    const page = all(), f = (this.where = fit(page, book, this.slip ? undefined : (this.where ?? undefined)) ?? this.where), w = f && widest(fresh, f, book, part); if (!f) return;
    this.done = covered(fresh, f, part, 0.08).filter(Boolean).length / part.length;
    // Earlier lines hold the drawing in place. Without them, wait until every line of the step has begun.
    const ready = first ? fresh.length * 6 > part.length * 0.014 * f.s * 0.75 && this.each.every((p, i) => p.length < 4 || covered(fresh, f, p, this.near[i]).filter(Boolean).length > p.length * 0.5) : fresh.length * 6 > part.length * 0.014 * f.s * 0.35;
    const same = w && this.spot && Math.hypot(w.at[0] - this.spot[0], w.at[1] - this.spot[1]) < 60; if (w) this.spot = w.at;
    this.sure = !!w && ready && w.by <= OFF;
    if (!w || !ready || w.by <= OFF) { this.streak = 0; if (w && ready) this.slip = null; return; }
    this.streak = same || !this.streak ? this.streak + 1 : 1; if (this.streak < 2 || this.slip || !calm) return;
    // Look again from scratch before saying anything: being wrong is worse than being late.
    const again = fit(page, book), v = again && widest(fresh, again, book, part); if (again && v && v.by > OFF) this.slip = { line: this.named(again, v.at, v.toward), at: v.at }; else { this.where = again; this.streak = 0; }
  }
  /** Which of the step's lines, and which way the book's line lies from there, such as "2 down". */
  private named(f: Fit, at: Pt, [x, y]: Pt) { let b = 1e9, line = 0; this.each.forEach((p, i) => p.forEach((q) => { const [u, v] = lay(f, q), d = Math.hypot(u - at[0], v - at[1]); if (d < b) { b = d; line = i; } })); return `${line + 1} ${Math.abs(x) > Math.abs(y) ? (x > 0 ? "right" : "left") : y > 0 ? "down" : "up"}`; }
  /** Where this step's lines lie on the page, once we know. */
  places() { const f = this.where; return f ? this.part.map((q) => lay(f, q)) : []; }
}

/** Watches the paper through the camera. Give it a picture five times a second. It never calls anyone. */
export class Eyes {
  quad: Quad | null = null; mem: PageMemory | null = null; step: Step | null = null; moves = 0;
  /** Which way up the page is. Null until the first lines show it. Until then it says nothing about them. */
  turn: Turn | null; private guess: Turn; private agreed = 0; private last: Turn | null = null;
  constructor(turn: Turn | null = 0, guess: Turn = 0) { this.turn = turn; this.guess = turn ?? guess; }
  private get way() { return this.turn ?? this.guess; }
  private before: Float32Array | null = null; private maybe: Quad | null = null; private k = 0; private from = 0; private quiet = 0;
  /** True when the whole sheet is in view. Otherwise the "page" is only the edge of the picture, and nothing measured on it means anything. */
  whole = false;
  begin(old: Pt[][], add: Pt[][], t: number) { this.step = new Step(old, add); this.before = null; this.from = t; }
  /** Lines on the page that belong to this step, the right way up. */
  fresh() { return this.mem && this.before ? this.up(sparse(this.mem.lines(this.before))) : []; }
  /** Every line on the page, the right way up. */
  drawing() { return this.mem ? this.up(sparse(this.mem.lines())) : []; }
  private up(pts: Pt[]) { const t = this.way; return t ? pts.map((p) => upright(p, t)) : pts; }
  /** Settles which way is up, once two looks in a row agree. */
  private settle() {
    if (this.turn !== null || !this.step || !this.mem) return; const t = wayUp(sparse(this.mem.lines()), this.step.book); this.agreed = t !== null && t === this.last ? this.agreed + 1 : 1; this.last = t;
    if (t !== null && this.agreed >= 2) { this.turn = t; this.step.bumped(); }
  }

  see(frame: Frame, t: number): Seen | null {
    const half = this.k++ % 2 === 0;
    if (!this.mem) { const p = findPage(frame); if (!p || p.clear < 0.93) return null; this.quad = tall(p.quad, frame.width, frame.height); this.mem = new PageMemory(this.quad); this.from = Math.max(this.from, t); }
    const { mem, step } = this, bumped = (quad: Quad, still: number) => { this.moves++; this.quad = quad; mem.moved(quad); step?.bumped(); this.quiet = t + still; if (this.before) this.before = thicker(this.before); };
    if (half) { const p = findPage(frame), m = movedPage(p && { ...p, quad: like(p.quad, this.quad!) }, this.quad!, this.maybe); this.maybe = m.maybe; if (m.quad) bumped(m.quad, 3); }
    if (!this.maybe) mem.see(frame); // hold still while unsure
    if (mem.slid) bumped(mem.after(mem.slid), 2);
    if (mem.unsure) this.quiet = Math.max(this.quiet, t + 1);
    if (t - this.from >= 1 && !this.before) this.before = mem.ink.slice();
    if (this.before && half) { this.settle(); step?.look(() => this.drawing(), this.fresh(), t, t > this.quiet && this.turn !== null); }
    this.whole = this.quad!.every(([x, y]) => x > frame.width * 0.012 && y > frame.height * 0.012 && x < frame.width * 0.988 && y < frame.height * 0.988);
    const known = this.whole && t > this.quiet && this.turn !== null; return { done: this.whole ? (step?.done ?? 0) : 0, slip: known ? (step?.slip ?? null) : null, sure: known && !!step?.sure, hidden: this.whole ? this.hidden() : 0, drawing: !!step && t - step.grew < 1.2 };
  }
  /** How much of this step's place on the page is under a hand now. */
  private hidden() { const { mem, step } = this, at = step?.places() ?? []; if (!mem) return 1; if (!at.length) return Math.min(1, mem.hidden * 2); return at.map((p) => onPage(p, this.way)).filter(([x, y]) => mem.covered[Math.min(67, Math.max(0, Math.floor(y / 10))) * 48 + Math.min(47, Math.max(0, Math.floor(x / 10)))]).length / at.length; }
  /** Where a spot on the page is in the camera picture. */
  inCamera(p: Pt) { const [x, y] = onPage(p, this.way); return this.quad && through(mapTo(this.quad), x, y); }
}
