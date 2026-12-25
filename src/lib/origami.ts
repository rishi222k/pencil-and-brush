// Flat-folding geometry. Paper is a stack of convex pieces, bottom first.
// A fold reflects everything on one side of a line and lays it on top.
export type Point = [number, number];
export type Paper = { p: Point[]; up: boolean }[];
export type Line = { a: Point; b: Point; from: Point };
export type Step = Line & { say: string; look: string; wrong?: Line; wrongSay?: string };
export type Model = { name: string; done: string; steps: Step[] };
export type Outcome = { id: "right" | "unfolded" | "crooked" | "wrong_side"; paper: Paper; problem?: string };

const side = (a: Point, b: Point, p: Point) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);

export function mirror(a: Point, b: Point, p: Point): Point {
  const dx = b[0] - a[0], dy = b[1] - a[1], k = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy);
  return [2 * (a[0] + k * dx) - p[0], 2 * (a[1] + k * dy) - p[1]];
}
export const area = (P: Point[]) => Math.abs(P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;

function clip(P: Point[], a: Point, b: Point, sign: number) {
  const out: Point[] = [];
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length], s = side(a, b, p) * sign, t = side(a, b, q) * sign;
    if (s >= -1e-6) out.push(p);
    if ((s > 1e-6 && t < -1e-6) || (s < -1e-6 && t > 1e-6)) { const k = s / (s - t); out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); }
  });
  return out.length > 2 && area(out) > .5 ? out : null;
}

export const sheet = (): Paper => [{ p: [[0, 0], [100, 0], [100, 100], [0, 100]], up: true }];

/** Split into the part that stays and the part that moves. */
export function split(paper: Paper, { a, b, from }: Line) {
  const sign = Math.sign(side(a, b, from)), stay: Paper = [], move: Paper = [];
  for (const q of paper) {
    const k = clip(q.p, a, b, -sign), m = clip(q.p, a, b, sign);
    if (k) stay.push({ ...q, p: k });
    if (m) move.push({ ...q, p: m });
  }
  return { stay, move };
}
export function fold(paper: Paper, step: Line): Paper {
  const { stay, move } = split(paper, step);
  return [...stay, ...move.map(q => ({ p: q.p.map(p => mirror(step.a, step.b, p)), up: !q.up })).reverse()];
}
export const after = (model: Model, n: number): Paper => model.steps.slice(0, n).reduce<Paper>((p, s) => fold(p, s), sheet());

/** The visible stretch of the crease: where the fold line crosses the paper. */
export function crease(paper: Paper, { a, b }: Line): [Point, Point] {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
  let lo = Infinity, hi = -Infinity;
  for (const { p: P } of paper) P.forEach((p, i) => {
    const q = P[(i + 1) % P.length], s = side(a, b, p), t = side(a, b, q);
    if (s * t > 0 || Math.abs(s - t) < 1e-9) return;
    const k = s / (s - t), d = (p[0] + (q[0] - p[0]) * k - a[0]) * u[0] + (p[1] + (q[1] - p[1]) * k - a[1]) * u[1];
    lo = Math.min(lo, d); hi = Math.max(hi, d);
  });
  return [[a[0] + u[0] * lo, a[1] + u[1] * lo], [a[0] + u[0] * hi, a[1] + u[1] * hi]];
}

const turn = ({ a, b, from }: Line, deg: number): Line => {
  const c: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], r = deg * Math.PI / 180;
  const f = (p: Point): Point => [c[0] + (p[0] - c[0]) * Math.cos(r) - (p[1] - c[1]) * Math.sin(r), c[1] + (p[0] - c[0]) * Math.sin(r) + (p[1] - c[1]) * Math.cos(r)];
  return { a: f(a), b: f(b), from };
};

/** The right result, plus the mistakes people actually make. No photos or training needed. */
export function outcomes(model: Model, n: number): Outcome[] {
  const before = after(model, n), step = model.steps[n];
  const all: Outcome[] = [
    { id: "right", paper: fold(before, step) },
    { id: "unfolded", paper: before, problem: "the last fold has not been made yet, or it opened up again" },
    { id: "crooked", paper: fold(before, turn(step, 13)), problem: "the fold is crooked, so the edges do not line up" },
  ];
  // Some mistakes look identical once the paper is turned, so those steps leave this one out.
  if (step.wrong) all.push({ id: "wrong_side", paper: fold(before, step.wrong), problem: step.wrongSay });
  return all;
}

/** Written as you see the paper on a table: x runs left to right, y runs top to bottom, 0,0 is the middle. */
const at = (x: number, y: number): Point => [50 + (x + y) / 2, 50 + (y - x) / 2];
const line = (x1: number, y1: number, x2: number, y2: number, fx: number, fy: number): Line => ({ a: at(x1, y1), b: at(x2, y2), from: at(fx, fy) });

/** The sheet is stored as an upright square and shown turned by 45 degrees, as a diamond. */
export const VIEW_TURN = 45;

export const dog: Model = {
  name: "dog",
  done: "Draw two eyes and a nose. You made a dog.",
  steps: [
    { ...line(-100, 0, 100, 0, 0, -90),
      say: "Turn your square so it looks like a diamond. Now fold the top corner down to the bottom corner.",
      look: "a triangle with its long edge at the top and its point at the bottom" },
    { ...line(-28, 0, -72, 26, -98, 0),
      say: "Take the left corner and fold it down at a slant. That is the first ear.",
      look: "a triangle with one flap hanging down on the left" },
    { ...line(28, 0, 72, 26, 98, 0), wrong: line(-20, 0, -60, 30, -90, 10), wrongSay: "the same ear was folded twice",
      say: "Do the same on the right, so both ears match.",
      look: "a dog face shape with matching flaps hanging on the left and right" },
    { ...line(-60, 72, 60, 72, 0, 95), wrong: line(-60, 45, 60, 45, 0, 95), wrongSay: "the chin was folded up too far",
      say: "Fold the bottom tip up a little, to make the chin.",
      look: "two matching ears and a small flat chin at the bottom" },
  ],
};
