/** Side of the squares the photo is looked at in, for a photo of 960 pixels. */
const C = 16;
/** The longest side of what the model gets to see. */
const SIDE = 900;
/**
 * The same photo, close up on the drawing. People draw small on a big page, and then a circle inside a circle is a few pixels, which the model misses.
 * On four real pages of an eye with every part of the step drawn, it asked for a missing circle each time. Close up it saw all of them each time.
 * It finds thin dark lines on bare paper. Whenever that is not clear, such as with a hand at the drawing, the photo stays as it is.
 */
export async function zoomed(photo: string): Promise<string> { try { return (await closeTo(photo)) ?? photo; } catch { return photo; } }
async function closeTo(photo: string) {
  const { default: sharp } = await import("sharp"), from = sharp(Buffer.from(photo.slice(photo.indexOf(",") + 1), "base64"), { limitInputPixels: 4_000_000 });
  const { data, info } = await from.clone().resize({ width: 960, height: 960, fit: "inside", withoutEnlargement: true }).greyscale().raw().toBuffer({ resolveWithObject: true }), { width: w, height: h, channels: by } = info;
  const box = boxOf((x, y) => data[(y * w + x) * by], w, h); if (!box) return null; const full = await from.clone().metadata(), k = (full.width ?? w) / w, at = (v: number, most: number) => Math.max(0, Math.min(most, Math.round(v * k)));
  const left = at(box.left, full.width!), top = at(box.top, full.height!), width = at(box.right, full.width!) - left, height = at(box.bottom, full.height!) - top;
  return "data:image/jpeg;base64," + (await from.clone().extract({ left, top, width, height }).resize({ width: SIDE, height: SIDE, fit: "inside" }).jpeg({ quality: 88 }).toBuffer()).toString("base64");
}
/** Where the drawing is, with some paper around it, or null when that is not clear or would show little more. Pure, so it can be tested. */
export function boxOf(grey: (x: number, y: number) => number, w: number, h: number) {
  const cols = Math.floor(w / C), rows = Math.floor(h / C), n = cols * rows, light = new Float32Array(n), deep = new Float32Array(n); if (cols < 8 || rows < 8) return null;
  for (let i = 0; i < n; i++) { const all: number[] = []; for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) all.push(grey((i % cols) * C + x, ((i / cols) | 0) * C + y)); all.sort((a, b) => a - b); light[i] = all[(C * C * 0.7) | 0]; deep[i] = all[(C * C * 0.03) | 0]; }
  // A hand, a shadow or the table is dark all over. Paper is among the lightest things there are.
  const paper = [...light].sort((a, b) => a - b)[(n * 0.85) | 0], bare = (i: number) => light[i] > paper * 0.72; if (paper < 90) return null;
  // A one-pixel stroke can be only 5% darker than its tile after resizing.
  // Lower the threshold only above the noise measured on this sheet.
  const noise = [...light.keys()].filter(bare).map(i => 1 - deep[i] / light[i]).sort((a,b) => a - b);
  const contrast = Math.max(0.045, Math.min(0.09, noise[Math.floor(noise.length * 0.6)] * 2.5));
  const lines = new Uint8Array(n); for (let r = 1; r < rows - 1; r++) for (let c = 1; c < cols - 1; c++) { const i = r * cols + c; if (1 - deep[i] / light[i] > contrast && [-1, 0, 1].every((v) => [-1, 0, 1].every((u) => bare(i + v * cols + u)))) lines[i] = 1; }
  // Squares with lines that lie together belong together. A drawing may have several groups, such as rows of strokes. A speck is none.
  const seen = new Uint8Array(n), groups: number[][] = [];
  for (let i = 0; i < n; i++) if (lines[i] && !seen[i]) {
    const group = [i]; seen[i] = 1;
    for (let k = 0; k < group.length; k++) for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const c = (group[k] % cols) + u, r = ((group[k] / cols) | 0) + v, j = r * cols + c; if (r >= 0 && r < rows && c >= 0 && c < cols && lines[j] && !seen[j]) { seen[j] = 1; group.push(j); } }
    groups.push(group);
  }
  const most = Math.max(0, ...groups.map((g) => g.length)); if (most < 8) return null;
  const all = groups.filter((g) => g.length >= 3).flat(), xs = all.map((i) => i % cols), ys = all.map((i) => (i / cols) | 0);
  const l = Math.min(...xs), r = Math.max(...xs) + 1, t = Math.min(...ys), b = Math.max(...ys) + 1, pad = Math.max(2.5, 0.15 * Math.max(r - l, b - t)); // a faint line may reach further than what was found
  const box = { left: Math.max(0, (l - pad) * C), top: Math.max(0, (t - pad) * C), right: Math.min(w, (r + pad) * C), bottom: Math.min(h, (b + pad) * C) };
  const table = beyond(bare, cols, rows);
  // With a hand at the drawing, part of it may be hidden, and then the box is wrong. The whole photo tells more.
  const dark = (x0: number, y0: number, x1: number, y1: number) => { let n = 0, of = 0; for (let y = Math.max(0, y0); y < Math.min(rows, y1); y++) for (let x = Math.max(0, x0); x < Math.min(cols, x1); x++) { of++; if (!bare(y * cols + x) && !table[y * cols + x]) n++; } return n / Math.max(1, of); };
  if (dark(l - 3, t - 3, r + 3, b + 3) > 0.02 || dark(Math.ceil(box.left / C), Math.ceil(box.top / C), Math.floor(box.right / C), Math.floor(box.bottom / C)) > 0.12) return null;
  return SIDE / Math.max(box.right - box.left, box.bottom - box.top) > 1.25 * Math.min(1, 960 / Math.max(w, h)) ? box : null;
}
/** The squares beyond a straight edge of the paper: the table. A hand has no straight edge from one side of the photo to the other. */
function beyond(bare: (i: number) => boolean, cols: number, rows: number) {
  const out = new Uint8Array(cols * rows);
  for (const [wide, deep, cell] of [
    [cols, rows, (a: number, d: number) => d * cols + a], [cols, rows, (a: number, d: number) => (rows - 1 - d) * cols + a],
    [rows, cols, (a: number, d: number) => a * cols + d], [rows, cols, (a: number, d: number) => a * cols + cols - 1 - d],
  ] as [number, number, (a: number, d: number) => number][]) {
    // How deep the table reaches in, seen from this side of the photo, all along it.
    const depth = Array.from({ length: wide }, (_, a) => { let d = 0; while (d < deep - 1 && !(bare(cell(a, d)) && bare(cell(a, d + 1)))) d++; return d; }), third = Math.floor(wide / 3), middle = (l: number[]) => [...l].sort((x, y) => x - y)[l.length >> 1];
    const first = middle(depth.slice(0, third)), last = middle(depth.slice(-third)), at = (a: number) => first + ((last - first) * (a - (third - 1) / 2)) / (wide - third);
    if (first < 1 && last < 1) continue; if (depth.filter((d, a) => Math.abs(d - at(a)) <= 1.6).length < wide * 0.85) continue;
    for (let a = 0; a < wide; a++) for (let d = 0; d < Math.min(deep, at(a) + 1.6); d++) out[cell(a, d)] = 1;
  }
  return out;
}
