/**
 * What the device knows about the paper, worked out for free and never sent anywhere.
 * Pure: frames in, facts out. The same code runs in the browser and in the lab tests.
 */
export type Pt = [number, number];
/** Corners of the paper in the camera picture: top left, top right, bottom right, bottom left. */
export type Quad = [Pt, Pt, Pt, Pt];
export type Frame = { data: Uint8ClampedArray | Uint8Array; width: number; height: number };

/** The remembered page is this big. A pencil line is about two of these pixels wide on an A5 page. */
export const PW = 480, PH = 680;
const B = 10, BW = PW / B, BH = PH / B;

/** The 3 by 3 map from page pixels to camera pixels. */
export function mapTo(q: Quad, w = PW, h = PH) {
  const from: Pt[] = [[0, 0], [w, 0], [w, h], [0, h]], a: number[][] = [];
  from.forEach(([x, y], i) => { const [u, v] = q[i]; a.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]); });
  for (let c = 0; c < 8; c++) {
    let p = c; for (let r = c + 1; r < 8; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
    [a[c], a[p]] = [a[p], a[c]];
    for (let r = 0; r < 8; r++) if (r !== c) { const k = a[r][c] / a[c][c]; for (let j = c; j < 9; j++) a[r][j] -= k * a[c][j]; }
  }
  return [...a.map((r, i) => r[8] / r[i]), 1];
}
export const through = (m: number[], x: number, y: number): Pt => { const d = m[6] * x + m[7] * y + m[8]; return [(m[0] * x + m[1] * y + m[2]) / d, (m[3] * x + m[4] * y + m[5]) / d]; };

/** Finds a sheet of paper: the largest bright, colourless patch. `clear` near 1 means nothing covers its edges. */
export function findPage(f: Frame) {
  const page = patch(f); if (page) return page;
  // Under a warm lamp even white paper has a colour. Take the brightest part of the picture as white, and look again.
  const white = lamp(f), warm = white && patch(f, white);
  // A desk can be the brightest thing too, but it runs out of the picture. A page has to lie inside it, with clean edges.
  return warm && warm.clear > 0.9 && warm.quad.every(([x, y]) => x > 4 && y > 4 && x < f.width - 4 && y < f.height - 4) ? warm : null;
}
/** The colour of the brightest part of the picture, or null when it is not the colour of lamp light. */
function lamp(f: Frame): [number, number, number] | null {
  const hist = new Uint32Array(256), light = (i: number) => (f.data[i] * 3 + f.data[i + 1] * 6 + f.data[i + 2]) / 10, step = 4 * 37; let n = 0, cut = 255;
  for (let i = 0; i < f.data.length; i += step) { hist[light(i) | 0]++; n++; } for (let m = 0; cut > 0 && (m += hist[cut]) < n * 0.06; cut--);
  const c = [0, 0, 0]; for (let i = 0; i < f.data.length; i += step) if (light(i) >= cut) for (let k = 0; k < 3; k++) c[k] += f.data[i + k];
  const [r, g, b] = c; return r >= g && g > b && r - b < r * 0.5 ? [1, g / r, b / r] : null;
}
/** The largest bright, colourless patch, in a picture about 320 wide. `id` is `top` wherever it is. */
function largest(f: Frame, white = [1, 1, 1]) {
  const k = Math.max(1, Math.round(f.width / 320)), w = Math.floor(f.width / k), h = Math.floor(f.height / k), L = new Uint8Array(w * h), hist = new Uint32Array(256), pale = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * k * f.width + x * k) * 4, r = f.data[i], g = f.data[i + 1], b = f.data[i + 2], R = r / white[0], G = g / white[1], Z = b / white[2], hi = Math.max(R, G, Z), l = (r * 3 + g * 6 + b) / 10;
    L[y * w + x] = l; hist[l | 0]++; pale[y * w + x] = hi - Math.min(R, G, Z) < hi * 0.24 ? 1 : 0;
  }
  let sum = 0, n0 = 0, s0 = 0, best = 0, cut = 128; const n = w * h; for (let i = 0; i < 256; i++) sum += i * hist[i];
  for (let i = 0; i < 256; i++) { n0 += hist[i]; if (!n0 || n0 === n) continue; s0 += i * hist[i]; const d = s0 / n0 - (sum - s0) / (n - n0), v = n0 * (n - n0) * d * d; if (v > best) { best = v; cut = i; } }
  const id = new Int32Array(n), stack: number[] = []; let top = 0, topSize = 0, next = 0;
  for (let i = 0; i < n; i++) {
    if (id[i] || L[i] <= cut || !pale[i]) continue; next++; let size = 0; id[i] = next; stack.push(i);
    while (stack.length) { const p = stack.pop()!, x = p % w; size++; for (const q of [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) if (q >= 0 && q < n && !id[q] && L[q] > cut && pale[q]) { id[q] = next; stack.push(q); } }
    if (size > topSize) { topSize = size; top = next; }
  }
  return topSize < n * 0.08 ? null : { id, top, topSize, w, h, k };
}
/** The rim of the paper, point by point, in a picture `w` by `h`. Where the picture ends is no edge of the paper, so that is left out. */
export function rim(f: Frame): { at: Pt[]; w: number; h: number } | null {
  const p = largest(f) ?? largest(f, lamp(f) ?? undefined); if (!p) return null;
  const { id, top, w, h } = p, at: Pt[] = [], m = 3; for (let y = m; y < h - m; y++) for (let x = m; x < w - m; x++) { const i = y * w + x; if (id[i] === top && (id[i - 1] !== top || id[i + 1] !== top || id[i - w] !== top || id[i + w] !== top)) at.push([x, y]); }
  return { at, w, h };
}
function patch(f: Frame, white = [1, 1, 1]): { quad: Quad; clear: number } | null {
  const found = largest(f, white); if (!found) return null; const { id, top, topSize, w, h, k } = found;
  const pick = (s: (x: number, y: number) => number) => { let b = -1e9, at: Pt = [0, 0]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (id[y * w + x] === top) { const v = s(x, y); if (v > b) { b = v; at = [x, y]; } } return at; };
  let c: Quad = [pick((x, y) => -x - y), pick((x, y) => x - y), pick((x, y) => x + y), pick((x, y) => y - x)];
  // Each edge is refitted as a straight line through the border, so one covered or curled corner matters less.
  const edge = (a: Pt, b: Pt, side: Pt) => {
    const pts: Pt[] = [], len = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len, s = nx * side[0] + ny * side[1] > 0 ? 1 : -1;
    for (let t = 0.06; t < 0.94; t += 0.02) for (let o = 9; o > -9; o -= 0.5) { const x = a[0] + (b[0] - a[0]) * t + nx * s * o, y = a[1] + (b[1] - a[1]) * t + ny * s * o, i = Math.round(y) * w + Math.round(x); if (x >= 0 && y >= 0 && x < w && y < h && id[i] === top) { pts.push([x, y]); break; } }
    let use = pts, line = [nx, ny, nx * a[0] + ny * a[1]];
    for (let i = 0; i < 4 && use.length > 5; i++) {
      const mx = use.reduce((q, p) => q + p[0], 0) / use.length, my = use.reduce((q, p) => q + p[1], 0) / use.length; let xx = 0, xy = 0, yy = 0;
      for (const [x, y] of use) { xx += (x - mx) ** 2; xy += (x - mx) * (y - my); yy += (y - my) ** 2; }
      const th = 0.5 * Math.atan2(2 * xy, xx - yy), px = -Math.sin(th), py = Math.cos(th); line = [px, py, px * mx + py * my];
      const off = (p: Pt) => Math.abs(px * p[0] + py * p[1] - line[2]), mid = pts.map(off).sort((q, r) => q - r)[pts.length >> 1]; use = pts.filter((p) => off(p) <= Math.max(0.7, mid * 1.5));
    }
    return line;
  };
  const e = [edge(c[0], c[1], [0, -1]), edge(c[1], c[2], [1, 0]), edge(c[2], c[3], [0, 1]), edge(c[3], c[0], [-1, 0])];
  const meet = (a: number[], b: number[], or: Pt): Pt => { const d = a[0] * b[1] - a[1] * b[0]; if (Math.abs(d) < 0.05) return or; const p: Pt = [(a[2] * b[1] - a[1] * b[2]) / d, (a[0] * b[2] - a[2] * b[0]) / d]; return Math.hypot(p[0] - or[0], p[1] - or[1]) < w / 5 ? p : or; };
  c = [meet(e[3], e[0], c[0]), meet(e[0], e[1], c[1]), meet(e[1], e[2], c[2]), meet(e[2], e[3], c[3])];
  const area = Math.abs(c.reduce((s, p, i) => { const q = c[(i + 1) % 4]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
  return { quad: c.map(([x, y]) => [(x + 0.5) * k, (y + 0.5) * k]) as Quad, clear: Math.min(1, topSize / area) };
}

const turned = (q: Quad, n: number) => q.map((_, i) => q[(i + n) % 4]) as Quad;
/**
 * A sheet lying on its side comes back with its long edges on top. This puts them back at the sides, so nothing gets squashed.
 * How long the edges really are is worked out from the slant, for a camera about as wide as phones and laptops have.
 */
export function pageAspect(q: Quad, w: number, h: number) {
  const m = mapTo(q, 1, 1), f = 0.8 * Math.max(w, h), long = (x: number, y: number, z: number) => Math.hypot((x - (w / 2) * z) / f, (y - (h / 2) * z) / f, z);
  return long(m[0], m[3], m[6]) / long(m[1], m[4], m[7]);
}
export function tall(q: Quad, w: number, h: number): Quad {
  return pageAspect(q, w, h) > 1 ? turned(q, 3) : q;
}
/** The same corners, named in the order we already use. */
export function like(q: Quad, was: Quad): Quad {
  const far = (p: Quad) => p.reduce((s, c, i) => s + Math.hypot(c[0] - was[i][0], c[1] - was[i][1]), 0); return [0, 1, 2, 3].map((n) => turned(q, n)).reduce((a, b) => (far(b) < far(a) ? b : a));
}

/**
 * Was the paper bumped? A hand over an edge disturbs one or two corners. A moved page shifts at least three, and stays there.
 * Call it a few times a second. While `maybe` is set, don't add to the memory.
 */
export function movedPage(now: ReturnType<typeof findPage>, was: Quad, maybe: Quad | null): { quad?: Quad; maybe: Quad | null } {
  if (!now || now.clear < 0.93) return { maybe: null };
  const far = (q: Quad) => now.quad.map((c, i) => Math.hypot(c[0] - q[i][0], c[1] - q[i][1]));
  if (far(was).filter((d) => d > 4).length < 3) return { maybe: null };
  return maybe && Math.max(...far(maybe)) < 4 ? { quad: now.quad, maybe: null } : { maybe: now.quad };
}

/**
 * One memory of the page: straight, without the hand, and clearer than any single picture, because each spot is
 * the average of every time it was in plain sight. Everything that looks at the drawing looks at this.
 */
export class PageMemory {
  /** How dark each spot is against the paper around it, from 0 to 1. */
  readonly ink = new Float32Array(PW * PH);
  readonly views = new Uint16Array(PW * PH);
  /** 1 where something is in the way now, in blocks of 10 by 10. */
  covered = new Uint8Array(BW * BH);
  /** The share of the page that is hidden now. */
  hidden = 0;
  private L = new Float32Array(PW * PH);
  private sum = new Float64Array((PW + 1) * (PH + 1));
  private paper: Float32Array | null = null;
  private tint: Float32Array | null = null;
  private lastMean = new Float32Array(BW * BH);
  private still = new Uint8Array(BW * BH);
  private map: number[];
  constructor(quad: Quad) { this.map = mapTo(quad); }
  /** The paper moved. Lines are kept, because they moved with it. Stay quiet for a few seconds afterwards. */
  moved(quad: Quad) {
    this.map = mapTo(quad); this.relight = true; this.unsure = 0; this.slid = null; this.ink.set(this.past[0]); // forget the last second, seen through the wrong corners
    for (let i = 0; i < this.views.length; i++) if (this.views[i] > 3) this.views[i] = 3; // spots in view are learned again quickly, hidden ones are kept
  }
  private relight = false;
  /** The memory as it was one to two seconds ago, and since. */
  private past = [new Float32Array(PW * PH), new Float32Array(PW * PH)];
  private count = 0;

  see(f: Frame) {
    if (++this.count % 5 === 0) { this.past.reverse(); this.past[1].set(this.ink); }
    const { L, sum, map: m } = this, d = f.data, mean = new Float32Array(BW * BH), tint = new Float32Array(BW * BH);
    for (let y = 0; y < PH; y++) {
      const by = Math.floor(y / B) * BW;
      for (let x = 0; x < PW; x++) {
        const px = x + 0.5, py = y + 0.5, z = m[6] * px + m[7] * py + 1, u = (m[0] * px + m[1] * py + m[2]) / z - 0.5, v = (m[3] * px + m[4] * py + m[5]) / z - 0.5;
        const x0 = u < 0 ? 0 : u > f.width - 2 ? f.width - 2 : u | 0, y0 = v < 0 ? 0 : v > f.height - 2 ? f.height - 2 : v | 0, fx = u - x0, fy = v - y0, i = (y0 * f.width + x0) * 4, j = i + f.width * 4;
        const top = d[i + 1] * (1 - fx) + d[i + 5] * fx, bot = d[j + 1] * (1 - fx) + d[j + 5] * fx, l = top * (1 - fy) + bot * fy, b = by + ((x / B) | 0);
        L[y * PW + x] = l; mean[b] += l; tint[b] += d[i] - d[i + 2];
      }
    }
    for (let i = 0; i < mean.length; i++) { mean[i] /= B * B; tint[i] /= B * B; }
    if (!this.paper) { this.paper = mean.slice(); this.tint = tint.slice(); this.still.fill(9); }
    const paper = this.paper, tint0 = this.tint!, raw = new Uint8Array(BW * BH);
    this.light(mean, tint, paper, tint0);
    for (let i = 0; i < raw.length; i++) {
      const dark = (paper[i] - mean[i]) / paper[i], skin = Math.abs(tint[i] - tint0[i]) > 14, moving = Math.abs(mean[i] - this.lastMean[i]) > paper[i] * 0.05;
      this.still[i] = moving ? 0 : Math.min(200, this.still[i] + 1);
      // Dark, colourless and still for a second or more is pencil, not a hand.
      raw[i] = skin || (dark > 0.16 && this.still[i] < 8) || dark < -0.14 ? 1 : 0;
      if (!raw[i]) { paper[i] += (Math.max(mean[i], paper[i] * 0.9) - paper[i]) * 0.04; tint0[i] += (tint[i] - tint0[i]) * 0.04; }
    }
    this.lastMean = mean; const cov = new Uint8Array(BW * BH); let hid = 0;
    for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) { let on = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (x + i >= 0 && x + i < BW && y + j >= 0 && y + j < BH && raw[(y + j) * BW + x + i]) on = 1; cov[y * BW + x] = on; hid += on; }
    this.covered = cov; this.hidden = hid / cov.length;
    for (let y = 0; y < PH; y++) { let r = 0; for (let x = 0; x < PW; x++) { r += L[y * PW + x]; sum[(y + 1) * (PW + 1) + x + 1] = sum[y * (PW + 1) + x + 1] + r; } }
    const R = 9, now = this.now.fill(-1);
    for (let y = 0; y < PH; y++) {
      const ya = Math.max(0, y - R), yb = Math.min(PH, y + R + 1), by = Math.floor(y / B) * BW;
      for (let x = 0; x < PW; x++) {
        if (cov[by + ((x / B) | 0)]) continue;
        const xa = Math.max(0, x - R), xb = Math.min(PW, x + R + 1), W1 = PW + 1, avg = (sum[yb * W1 + xb] - sum[ya * W1 + xb] - sum[yb * W1 + xa] + sum[ya * W1 + xa]) / ((yb - ya) * (xb - xa));
        now[y * PW + x] = Math.max(0, (avg - L[y * PW + x]) / avg);
      }
    }
    if (this.lost()) return;
    for (let i = 0; i < now.length; i++) { if (now[i] < 0) continue; const n = this.views[i]; this.views[i] = Math.min(60000, n + 1); this.ink[i] += (now[i] - this.ink[i]) * Math.max(1 / (n + 1), 0.12); }
  }
  private now = new Float32Array(PW * PH);
  /** Looks in a row in which the remembered lines were not where they should be. While this is above 0, stay quiet. */
  unsure = 0;
  /** How far the page has just slid, once, for whoever is keeping the corners. */
  slid: Pt | null = null;
  /**
   * The drawing is its own marker. If the lines we remember are suddenly not there, the page moved: slide the memory until
   * it matches again. This works with a hand over the edges, where looking for corners does not.
   */
  private lost() {
    const { now, ink, views } = this, cut = this.cut() * 1.25, pts: Pt[] = [], hit = (x: number, y: number, r: number) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (now[(y + j) * PW + x + i] > cut * 0.62) return 1; return 0; };
    for (let y = 40; y < PH - 40; y++) for (let x = 40; x < PW - 40; x++) { const i = y * PW + x; if (ink[i] > cut && views[i] > 6 && now[i] >= 0) pts.push([x, y]); }
    if (pts.length < 25) { return this.unsure > 0 && ++this.unsure < 25; }
    const few = pts.filter((_, i) => i % Math.ceil(pts.length / 160) === 0), share = (dx: number, dy: number, r: number) => few.reduce((s, [x, y]) => s + hit(x + dx, y + dy, r), 0) / few.length;
    if (share(0, 0, 2) > 0.55) { this.unsure = 0; return false; }
    if (++this.unsure < 2) return true;
    let best = 0, at: Pt = [0, 0]; for (let dy = -36; dy <= 36; dy += 4) for (let dx = -36; dx <= 36; dx += 4) { const v = share(dx, dy, 2); if (v > best) { best = v; at = [dx, dy]; } }
    let fine = 0, to = at; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const v = share(at[0] + dx, at[1] + dy, 1) - Math.hypot(dx, dy) * 0.002; if (v > fine) { fine = v; to = [at[0] + dx, at[1] + dy]; } }
    if (best > 0.7) { this.slid = to; return true; }
    if (this.unsure > 25) { this.unsure = 0; return false; } // five seconds without a match: the lines were rubbed out, so believe the page
    return true;
  }
  /** Where the corners are after a slide of the drawing by `d` page pixels. */
  after(d: Pt): Quad { return ([[0, 0], [PW, 0], [PW, PH], [0, PH]] as Pt[]).map(([x, y]) => through(this.map, x + d[0], y + d[1])) as Quad; }
  /** A lamp, a cloud or a bump changes the light all at once. The paper is re-lit from the blocks that are plainly paper, never from the hand. */
  private light(mean: Float32Array, tint: Float32Array, paper: Float32Array, tint0: Float32Array) {
    const use: [number, number, number][] = []; for (let i = 0; i < mean.length; i++) if (Math.abs(tint[i] - tint0[i]) < 12) use.push([(i % BW) / BW - 0.5, Math.floor(i / BW) / BH - 0.5, mean[i] / paper[i]]);
    if (use.length < mean.length * 0.25) return; const mid = use.map((u) => u[2]).sort((a, b) => a - b)[use.length >> 1]; if (!this.relight && Math.abs(mid - 1) < 0.03) return;
    let a = mid, b = 0, c = 0;
    for (let r = 0; r < 4; r++) { // a gentle slope of light, refitted without whatever does not follow it
      const near = use.filter(([x, y, z]) => Math.abs(z - a - b * x - c * y) < (r ? 0.07 : 0.2)); if (near.length < 40) return; let sx = 0, sy = 0, sz = 0; for (const [x, y, z] of near) { sx += x; sy += y; sz += z; } sx /= near.length; sy /= near.length; sz /= near.length;
      let xx = 0, xy = 0, yy = 0, xz = 0, yz = 0; for (const [x, y, z] of near) { xx += (x - sx) ** 2; xy += (x - sx) * (y - sy); yy += (y - sy) ** 2; xz += (x - sx) * (z - sz); yz += (y - sy) * (z - sz); }
      const d = xx * yy - xy * xy; if (d < 1e-6) return; b = (xz * yy - yz * xy) / d; c = (yz * xx - xz * xy) / d; a = sz - b * sx - c * sy;
    }
    for (let i = 0; i < paper.length; i++) paper[i] *= a + b * ((i % BW) / BW - 0.5) + c * (Math.floor(i / BW) / BH - 0.5); this.relight = false;
  }
  /** The darkness that counts as a line, judged from how noisy this page is. */
  cut() {
    const s: number[] = []; for (let i = 0; i < this.ink.length; i += 37) if (this.views[i] > 2) s.push(this.ink[i]);
    s.sort((a, b) => a - b); const mid = s[s.length >> 1] || 0, hi = s[Math.floor(s.length * 0.84)] || 0; return Math.max(0.035, mid + (hi - mid) * 5);
  }
  /** Lines on the page that were not in `before`. Specks are dropped. */
  lines(before?: Float32Array, cut = this.cut()) {
    const on = new Uint8Array(PW * PH), { ink } = this;
    for (let y = 6; y < PH - 6; y++) for (let x = 6; x < PW - 6; x++) { const i = y * PW + x; if (this.views[i] > 2 && ink[i] > cut && (!before || (ink[i] - before[i] > cut * 0.7 && before[i] < cut && before[i - 1] < cut && before[i + 1] < cut && before[i - PW] < cut && before[i + PW] < cut))) on[i] = 1; }
    const seen = new Uint8Array(PW * PH), keep: Pt[] = [], stack: number[] = [];
    for (let i = 0; i < on.length; i++) {
      if (!on[i] || seen[i]) continue; const blob: number[] = []; seen[i] = 1; stack.push(i); let x0 = PW, x1 = 0, y0 = PH, y1 = 0;
      while (stack.length) { const p = stack.pop()!, x = p % PW, y = (p / PW) | 0; blob.push(p); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); for (let j = -2; j <= 2; j++) for (let k = -2; k <= 2; k++) { const q = p + j * PW + k; if (q >= 0 && q < on.length && on[q] && !seen[q]) { seen[q] = 1; stack.push(q); } } }
      if (blob.length >= 14 && Math.max(x1 - x0, y1 - y0) >= 7) for (const p of blob) keep.push([p % PW, (p / PW) | 0]);
    }
    return keep;
  }
}
/** Thickens remembered lines a little, so that after a bump an old line two pixels away is not taken for a new one. */
export function thicker(ink: Float32Array, by = 3) {
  const a = ink.slice(), b = ink.slice();
  for (let y = 0; y < PH; y++) for (let x = by; x < PW - by; x++) { let m = 0; for (let k = -by; k <= by; k++) m = Math.max(m, ink[y * PW + x + k]); a[y * PW + x] = m; }
  for (let y = by; y < PH - by; y++) for (let x = 0; x < PW; x++) { let m = 0; for (let k = -by; k <= by; k++) m = Math.max(m, a[(y + k) * PW + x]); b[y * PW + x] = m; }
  return b;
}
