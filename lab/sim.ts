/**
 * A pretend camera looking at a pretend page while someone draws on it. It is NOT real pencil: it exists so we can test
 * the device code against known answers. Tilted page, uneven light, a moving hand with a shadow, faint grainy lines, camera noise.
 */
import type { Frame, Pt, Quad } from "../src/live/page.ts";
import { mapTo, through } from "../src/live/page.ts";

export type Path = Pt[];
export const rng = (s: number) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.2832 * r());

export type Hand = { size: number; angle: number; at: Pt; wobble: number };
/** How a person redraws the book's lines: their own size and place, a little unsteady, and maybe one clear slip. */
export type Slip = { kind: "squash" | "bulge" | "shift"; path: number; amount: number; at: number };
export function redraw(paths: Path[], hand: Hand, r: () => number, slip?: Slip): Path[] {
  const pts = paths.flat(), cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  const span = Math.sqrt((Math.max(...pts.map((p) => p[0])) - Math.min(...pts.map((p) => p[0]))) * (Math.max(...pts.map((p) => p[1])) - Math.min(...pts.map((p) => p[1])))) || 0.2;
  return paths.map((path, i) => {
    const f = Array.from({ length: 3 }, (_, k) => [gauss(r), gauss(r), r() * 6.28, (k + 1) * 1.7]); let p = path;
    if (slip?.path === i) {
      const mx = path.reduce((s, q) => s + q[0], 0) / path.length;
      if (slip.kind === "squash") p = path.map(([x, y]) => [mx + (x - mx) * slip.amount, y]);
      if (slip.kind === "shift") p = path.map(([x, y]) => [x + Math.cos(slip.at * 6.28) * slip.amount * span, y + Math.sin(slip.at * 6.28) * slip.amount * span]);
      if (slip.kind === "bulge") p = path.map(([x, y], k) => { const t = k / (path.length - 1), a = Math.exp(-(((t - slip.at) / 0.16) ** 2)) * slip.amount * span, q = path[Math.min(path.length - 1, k + 3)], o = path[Math.max(0, k - 3)], l = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1; return [x - ((q[1] - o[1]) / l) * a, y + ((q[0] - o[0]) / l) * a]; });
    }
    const c = Math.cos(hand.angle), s = Math.sin(hand.angle);
    return p.map(([x, y], k) => {
      const t = k / Math.max(1, p.length - 1); let dx = 0, dy = 0; for (const [a, b, ph, w] of f) { dx += a * Math.sin(w * t * 3 + ph); dy += b * Math.cos(w * t * 3 + ph); }
      const u = (x - cx) + dx * hand.wobble * span * 0.55, v = (y - cy) + dy * hand.wobble * span * 0.55;
      return [hand.at[0] + (u * c - v * s) * hand.size, hand.at[1] + (u * s + v * c) * hand.size] as Pt;
    });
  });
}

export type Scene = { quad: Quad; dark: number; noise: number; light: number; seed: number; rest?: number; speed?: number; /** How hard each path is pressed, from 0 to 1. */ press?: number[]; /** Half the width of the line. Pencil is 1.5, a marker about 6. */ pen?: number };
const nr = rng(99), NOISE = Float32Array.from({ length: 1_000_003 }, () => gauss(nr));
const blob = (hx: number, hy: number, px: number, py: number, rx: number, ry: number, th: number) => { const cs = Math.cos(th), sn = Math.sin(th), ex = (hx - px) * cs + (hy - py) * sn, ey = -(hx - px) * sn + (hy - py) * cs; return (ex / rx) ** 2 + (ey / ry) ** 2; };
const W = 1280, H = 720, S = 2, IW = 480 * S, IH = 680 * S;
/** Page units are the 480 by 680 of the page memory. */
export class Sim {
  readonly length: number;
  /** When each path starts and ends, in seconds. */
  readonly times: [number, number][] = [];
  private ink = new Float32Array(IW * IH);
  private done = 0;
  private map: number[];
  private r: () => number;
  private base: Float32Array;
  /** Where each camera pixel lands on the page. */
  private uv = new Float32Array(W * H * 2);
  private paths: Path[];
  private s: Scene;
  private first: number;
  constructor(paths: Path[], s: Scene, first = 0) {
    this.paths = paths; this.s = s; this.first = first;
    this.r = rng(s.seed); this.map = mapTo(s.quad); const back = invert(this.map);
    let t = 1.5; const speed = s.speed ?? 150;
    paths.forEach((p, i) => { if (i < first) { this.times.push([0, 0]); this.stroke(p, 0, 1, i); return; } const len = p.reduce((a, q, k) => (k ? a + Math.hypot(q[0] - p[k - 1][0], q[1] - p[k - 1][1]) : 0), 0), d = Math.max(0.4, len / speed); this.times.push([t, t + d]); t += d + (s.rest ?? 0.9); });
    this.length = t + 2; this.base = new Float32Array(W * H * 3); this.lit(back);
  }
  /** Someone bumps the page, or a cloud passes. */
  change(quad: Quad, light: number) { this.s = { ...this.s, quad, light }; this.map = mapTo(quad); this.lit(invert(this.map)); }
  private lit(back: number[]) {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const g = 1 - this.s.light * ((x / W) * 0.6 + (y / H) * 0.4), [u, v] = through(back, x, y), on = u >= 0 && v >= 0 && u < 480 && v < 680, i = (y * W + x) * 3, grain = Math.sin(x * 0.021 + Math.sin(y * 0.05) * 2) * 6;
      this.uv[(y * W + x) * 2] = u * S; this.uv[(y * W + x) * 2 + 1] = v * S; const c = on ? [236, 233, 224] : [128 + grain, 92 + grain, 62 + grain]; for (let k = 0; k < 3; k++) this.base[i + k] = c[k] * g;
    }
  }
  private stroke(p: Path, a: number, b: number, which: number) {
    const hard = this.s.press?.[which] ?? 1, n = Math.max(2, Math.ceil((b - a) * p.length * 6)); const r = this.r;
    for (let k = 0; k <= n; k++) {
      const f = (a + (b - a) * (k / n)) * (p.length - 1), i = Math.min(p.length - 2, Math.floor(f)), t = f - i; if (i < 0) continue;
      const x = (p[i][0] + (p[i + 1][0] - p[i][0]) * t) * S, y = (p[i][1] + (p[i + 1][1] - p[i][1]) * t) * S, w = this.s.pen ?? 1.5, R = Math.ceil(w * 2);
      for (let j = -R; j <= R; j++) for (let l = -R; l <= R; l++) { const X = Math.round(x) + l, Y = Math.round(y) + j; if (X < 0 || Y < 0 || X >= IW || Y >= IH) continue; const q = Math.exp(-((X - x) ** 2 + (Y - y) ** 2) / (w * w)) * (0.55 + r() * 0.45) * hard, o = Y * IW + X; if (q > this.ink[o]) this.ink[o] = q; }
    }
  }
  /** Where the pencil tip is, and whether it is drawing. Null when the hand is away from the page. */
  tip(t: number): { at: Pt; drawing: boolean } | null {
    const i = this.times.findIndex(([, e], k) => k >= this.first && t < e + 0.35); if (i < 0) return null; const [a, b] = this.times[i], p = this.paths[i];
    if (t >= a) { const f = Math.min(1, (t - a) / (b - a)) * (p.length - 1), k = Math.min(p.length - 2, Math.floor(f)); return { at: [p[k][0] + (p[k + 1][0] - p[k][0]) * (f - k), p[k][1] + (p[k + 1][1] - p[k][1]) * (f - k)], drawing: t <= b }; }
    return a - t < 0.45 ? { at: [p[0][0] + (a - t) * 220, p[0][1] + (a - t) * 260], drawing: false } : null;
  }
  /** `small` only fills the 48 by 48 spots today's pause detector reads, which is much quicker. */
  frame(t: number, small = false): Frame {
    this.paths.forEach((p, i) => { const [a, b] = this.times[i]; if (i < this.first || t <= a || this.drawn(i) >= 1) return; const to = Math.min(1, (t - a) / (b - a)); this.stroke(p, this.drawn(i), to, i); this.progress.set(i, to); });
    const data = new Uint8ClampedArray(W * H * 4), { base, uv, ink, r } = this, tip = this.tip(t), hand = tip && through(this.map, tip.at[0], tip.at[1]), dk = this.s.dark, nz = this.s.noise;
    const sx = gauss(r) * 0.4, sy = gauss(r) * 0.4; let ni = (r() * NOISE.length) | 0;
    for (let y = small ? 7 : 0; y < H; y += small ? 15 : 1) for (let x = small ? 287 : 0; x < (small ? 1000 : W); x += small ? 15 : 1) {
      const at = y * W + x, i = at * 3, o = at * 4, q2 = at * 2;
      let k = 1, a = base[i], b = base[i + 1], c = base[i + 2]; const u = uv[q2] + sx, v = uv[q2 + 1] + sy;
      if (u > 1 && v > 1 && u < IW - 2 && v < IH - 2) { const q = (v | 0) * IW + (u | 0); k = 1 - dk * (ink[q] + ink[q + 1] + ink[q + IW] + ink[q + IW + 1]) * 0.25; }
      if (hand && x > hand[0] - 90 && y > hand[1] - 90) {
        // Fingers around the pencil, a palm, and a forearm leaving by the lower right.
        const hx = x - hand[0], hy = y - hand[1], skin = Math.min(blob(hx, hy, 34, 26, 34, 15, 0.7), blob(hx, hy, 52, 48, 38, 18, 0.9), blob(hx, hy, 95, 88, 62, 48, 0.75), hx > 60 && hy > 40 ? blob(hx, hy, 260, 270, 270, 52, 0.8) : 9);
        const pen = Math.abs(hx * 0.62 + hy * 0.78) < 4.5 && hx > 0 && hx < 95 && hy < 0, soft = Math.min(blob(hx, hy, 18, 34, 50, 26, 0.7), blob(hx, hy, 80, 104, 84, 62, 0.75));
        if (skin < 1) { const l = 1 - 0.28 * skin; a = 196 * l; b = 142 * l; c = 112 * l; k = 1; } else if (pen) { a = 214; b = 168; c = 52; k = 1; } else if (soft < 1) k *= 0.86 + 0.14 * soft;
      }
      if (++ni >= NOISE.length) ni = 0; const g = NOISE[ni] * nz; data[o] = a * k + g; data[o + 1] = b * k + g; data[o + 2] = c * k + g; data[o + 3] = 255;
    }
    return { data, width: W, height: H };
  }
  private progress = new Map<number, number>();
  private drawn = (i: number) => this.progress.get(i) ?? 0;
}
function invert(m: number[]) {
  const [a, b, c, d, e, f, g, h, i] = m, A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, D = a * A + b * B + c * C;
  return [A, -(b * i - c * h), b * f - c * e, B, a * i - c * g, -(a * f - c * d), C, -(a * h - b * g), a * e - b * d].map((x) => x / D);
}
/** A phone on a stand: the page is a trapezoid, wider near the person, turned a little. */
export function pose(r: () => number): Quad {
  const cx = 640 + gauss(r) * 40, top = 70 + r() * 40, bot = 660 + r() * 40, half = 215 + r() * 20, tilt = 0.72 + r() * 0.16, lean = gauss(r) * 22;
  return [[cx - half * tilt + lean, top + gauss(r) * 6], [cx + half * tilt + lean, top + gauss(r) * 6], [cx + half - lean, bot + gauss(r) * 6], [cx - half - lean, bot + gauss(r) * 6]];
}
