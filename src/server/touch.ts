/** Side of the squares the photo is looked at in, for a photo of 640 pixels. */
const C = 10;
/** "at": on the drawing or touching it. "near": beside it, with some bare paper in between. "none": the drawing is free. */
export type Hand = "at" | "near" | "none";
/**
 * Whether a hand is at the drawing, measured from the photo itself. A vision model often misses one that is drawing right beside the lines, and then fills in what it hides from the picture.
 * In a real lesson it counted four fingers while the fourth was being drawn. Skin, next to paper in the same light, is always much warmer in colour. Pencil and shadow are not.
 * Null when there is no paper or no drawing to be found.
 */
export async function handAt(photo: string): Promise<Hand | null> {
  try {
    const { default: sharp } = await import("sharp"), from = sharp(Buffer.from(photo.slice(photo.indexOf(",") + 1), "base64"), { limitInputPixels: 4_000_000 });
    const { data, info } = await from.resize({ width: 640, height: 640, fit: "inside", withoutEnlargement: true }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    return touching(data, info.width, info.height);
  } catch { return null; }
}
/** From this share of the squares at the drawing on, it is a hand and not a warm speck. On 33 real photos every hand at the drawing gave 0.012 or more, and every page without one gave 0. */
const HAND = 0.01;
/** Pure, so it can be tested. `rgb` holds three bytes a pixel. */
export function touching(rgb: Uint8Array, w: number, h: number): Hand | null {
  const cols = Math.floor(w / C), rows = Math.floor(h / C), n = cols * rows; if (cols < 8 || rows < 8) return null;
  const light = new Float32Array(n), deep = new Float32Array(n), warm = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const all: number[] = []; let red = 0, blue = 0;
    for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) { const p = ((((i / cols) | 0) * C + y) * w + (i % cols) * C + x) * 3; all.push((rgb[p] + rgb[p + 1] * 2 + rgb[p + 2]) >> 2); red += rgb[p]; blue += rgb[p + 2]; }
    all.sort((a, b) => a - b); light[i] = all[(C * C * 0.7) | 0]; deep[i] = all[(C * C * 0.03) | 0]; warm[i] = (red + C * C * 4) / (blue + C * C * 4);
  }
  // Paper is among the lightest things there are, and whatever tint the light gives it is what counts as white.
  const bright = [...light].sort((a, b) => a - b)[(n * 0.85) | 0]; if (bright < 90) return null;
  const sheet = [...light.keys()].filter((i) => light[i] > bright * 0.9), white = sheet.map((i) => warm[i]).sort((a, b) => a - b)[sheet.length >> 1];
  const bare = (i: number) => light[i] > bright * 0.72 && warm[i] < white * 1.2, skin = (i: number) => warm[i] > white * 1.32 && light[i] > 24;
  const lines: number[] = []; for (let r = 1; r < rows - 1; r++) for (let c = 1; c < cols - 1; c++) { const i = r * cols + c; if (1 - deep[i] / light[i] > 0.09 && [-1, 0, 1].every((v) => [-1, 0, 1].every((u) => bare(i + v * cols + u)))) lines.push(i); }
  const near = new Set(lines), seen = new Set<number>(); let best: number[] = [];
  for (const i of lines) if (!seen.has(i)) {
    const group = [i]; seen.add(i); for (let k = 0; k < group.length; k++) for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const c = (group[k] % cols) + u, j = group[k] + v * cols + u; if (c >= 0 && c < cols && near.has(j) && !seen.has(j)) { seen.add(j); group.push(j); } }
    if (group.length > best.length) best = group;
  }
  // Only a hand on the paper counts. The other one often holds the page from outside, and a wooden table is as warm as a hand.
  const sheets = onPaper(bare, cols, rows);
  // No drawing to be seen, but a hand on the sheet: it may well be covered.
  if (best.length < 6) { let on = 0, all = 0; for (let i = 0; i < n; i++) if (sheets(i % cols, (i / cols) | 0)) { all++; if (skin(i)) on++; } return on > all * 0.03 ? "near" : null; }
  const xs = best.map((i) => i % cols), ys = best.map((i) => (i / cols) | 0), l = Math.min(...xs), r = Math.max(...xs), t = Math.min(...ys), b = Math.max(...ys);
  const share = (pad: number) => { let n = 0, of = 0; for (let y = Math.max(0, t - pad); y <= Math.min(rows - 1, b + pad); y++) for (let x = Math.max(0, l - pad); x <= Math.min(cols - 1, r + pad); x++) { of++; if (skin(y * cols + x) && sheets(x, y)) n++; } return n / of; };
  return share(3) >= HAND ? "at" : share(Math.max(5, Math.round(0.35 * Math.max(r - l, b - t)))) >= HAND ? "near" : "none";
}
/** Whether a square lies on the sheet, well inside its edges: within the shape stretched around all the bare paper that hangs together. A hand on the sheet leaves a gap in the paper, and this closes it. */
function onPaper(bare: (i: number) => boolean, cols: number, rows: number) {
  const seen = new Uint8Array(cols * rows), parts: number[][] = [];
  for (let i = 0; i < cols * rows; i++) if (!seen[i] && bare(i)) { const group = [i]; seen[i] = 1; for (let k = 0; k < group.length; k++) { const c = group[k] % cols; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = group[k] + v * cols + u; if (c + u >= 0 && c + u < cols && j >= 0 && j < cols * rows && !seen[j] && bare(j)) { seen[j] = 1; group.push(j); } } } parts.push(group); }
  const most = Math.max(0, ...parts.map((p) => p.length)), sheet = parts.filter((p) => p.length >= most * 0.06).flat(); // an arm across the page splits it
  type P = [number, number]; const points = sheet.map((i): P => [i % cols, (i / cols) | 0]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (o: P, a: P, b: P) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: P[]) => { const out: P[] = []; for (const p of list) { while (out.length > 1 && turn(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop(); out.push(p); } return out.slice(0, -1); };
  const hull = [...half(points), ...half([...points].reverse())];
  return (x: number, y: number) => hull.length > 2 && hull.every((a, i) => { const b = hull[(i + 1) % hull.length]; return turn(a, b, [x, y]) / Math.hypot(b[0] - a[0], b[1] - a[1]) >= 1.5; });
}
