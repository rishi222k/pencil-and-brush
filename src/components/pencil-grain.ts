/**
 * What the light in the drawing screen is made of. Each pixel says how much light it needs before there is a mark on it, so the marks stay where they are and the light moves through them, the way a pencil finds the grain of the paper.
 * It is made once, when the screen opens, and it repeats without a seam. Red is the first layer of pencil strokes, green the strokes that cross them, and blue is the hair of a brush.
 */
const N = 512;
/** The same strokes every time. */
const dice = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

export function marks(): Uint8Array {
  const out = new Uint8Array(N * N * 4), roll = dice(7), paper = tooth(roll);
  hatch(out, 0, [3, 4], 13, 118, roll, paper); hatch(out, 1, [5, 4], 11, 104, roll, paper); hair(out, roll);
  for (let i = 3; i < out.length; i += 4) out[i] = 255 * paper[(i - 3) / 4];
  return out;
}

/** The grain of the paper: soft noise at two sizes that repeats at the edges. */
function tooth(roll: () => number) {
  const make = (cells: number) => { const g = Float32Array.from({ length: cells * cells }, roll), at = (x: number, y: number) => g[(y % cells) * cells + (x % cells)]; return (x: number, y: number) => { const u = x / N * cells, v = y / N * cells, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b); return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t; }; };
  const fine = make(200), wide = make(84), p = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) p[y * N + x] = fine(x, y) * 0.62 + wide(x, y) * 0.38; return p;
}

/** Pencil strokes side by side along one direction. The rows close on themselves, so the picture repeats. */
function hatch(out: Uint8Array, channel: number, [dx, dy]: [number, number], rows: number, long: number, roll: () => number, paper: Float32Array) {
  const far = Math.hypot(dx, dy), ux = dx / far, uy = dy / far, loop = N * far, many = Math.round(loop / long), step = loop / many; let phase = 0;
  for (let r = 0; r < rows; r++) {
    phase += 0.38 + (roll() - 0.5) * 0.5; // neighbours begin nearly level, as a hand does it
    for (let k = 0; k < many; k++) {
      const along = (k + phase + (roll() - 0.5) * 0.2) * step, off = r / rows * N, x0 = -uy * 0 + ux * along + (Math.abs(dy) > 0 ? off / Math.abs(dy) : 0), y0 = uy * along + (roll() - 0.5) * 2.2;
      const half = step * (0.46 + roll() * 0.2), wide = 2.7 + roll() * 1.3, dark = 0.45 + roll() * 0.55, bow = 2 + roll() * 4, tilt = (roll() - 0.5) * 0.08, cx = ux - uy * tilt, cy = uy + ux * tilt;
      for (let s = -half; s <= half; s += 0.5) { const u = s / half, end = (1 - Math.abs(u) ** 2) ** 0.8, b = bow * (1 - u * u);
        for (let w = -wide; w <= wide; w += 0.5) { const x = ((Math.round(x0 + cx * s - cy * (w + b)) % N) + N) % N, y = ((Math.round(y0 + cy * s + cx * (w + b)) % N) + N) % N, i = y * N + x, v = 255 * dark * end * (1 - (w / wide) ** 2 * 0.7) * (0.66 + 0.5 * paper[i]); if (v > out[i * 4 + channel]) out[i * 4 + channel] = Math.min(255, v); } }
    }
  }
}

/** Hairs of a brush, all the way up. Each one runs out at its own height. */
function hair(out: Uint8Array, roll: () => number) {
  const line = (cells: number) => { const g = Float32Array.from({ length: cells }, roll); return (x: number) => { const u = ((x / N * cells) % cells + cells) % cells, i = Math.floor(u), a = u - i, s = a * a * (3 - 2 * a); return g[i] * (1 - s) + g[(i + 1) % cells] * s; }; }, a = line(150), b = line(52), c = line(17);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const lean = Math.sin(y / N * Math.PI * 2) * 7; out[(y * N + x) * 4 + 2] = 255 * (a(x + lean) * 0.42 + b(x + lean * 1.3) * 0.36 + c(x + lean * 0.7) * 0.22); }
}
export const MARKS = N;
