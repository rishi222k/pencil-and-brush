import { findPage, mapTo, pageAspect, through, type Frame } from "../live/page.ts";

/** One still for a standard lesson. Keep the map from that exact exposure until its answer comes back. */
export function straighten(frame: Frame) {
  const { width: w, height: h } = frame, page = findPage(frame);
  if (!page || page.clear < 0.92) return null;
  const q = page.quad;
  // A cropped edge, a fold or a hand can make a very plausible but unusable quadrilateral.
  if (q.some(([x, y], i) => {
    const [u, v] = q[(i + 1) % 4], [a, b] = q[(i + 2) % 4];
    return x < 2 || y < 2 || x > w - 2 || y > h - 2 ||
      (u - x) * (b - v) - (v - y) * (a - u) < w * h * 0.04;
  })) return null;
  // Reject the diagonal shortcut across a hidden corner. A real edge separates paper from desk.
  const brightness = (x: number, y: number) => {
    const i = (Math.round(y) * w + Math.round(x)) * 4;
    return (frame.data[i] + frame.data[i + 1] + frame.data[i + 2]) / 3;
  };
  for (let i = 0; i < 4; i++) {
    const [x, y] = q[i], dx = q[(i + 1) % 4][0] - x, dy = q[(i + 1) % 4][1] - y;
    const k = Math.max(4, w / 100) / Math.hypot(dx, dy);
    let edges = 0;
    for (let n = 1; n <= 9; n++) {
      const u = x + n * dx / 10, v = y + n * dy / 10;
      if (brightness(u - dy * k, v + dx * k) > brightness(u + dy * k, v - dx * k) + 12) edges++;
    }
    if (edges < 6) return null;
  }
  const ratio = pageAspect(q, w, h);
  if (!(ratio >= 0.48 && ratio <= 2.1)) return null;
  const aspect = Math.abs(1 - ratio) < 0.08 ? 1 : ratio;
  const size = Math.min(800, Math.max(w, h));
  const width = Math.round(size * Math.min(1, aspect)), height = Math.round(size / Math.max(1, aspect));
  const m = mapTo(q, width, height);
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0, j = 0; y < height; y++) for (let x = 0; x < width; x++, j += 4) {
    const [u, v] = through(m, x + 0.5, y + 0.5);
    const i = (Math.floor(v) * w + Math.floor(u)) * 4;
    data[j] = frame.data[i]; data[j + 1] = frame.data[i + 1]; data[j + 2] = frame.data[i + 2]; data[j + 3] = 255;
  }
  return {
    width, height, data,
    point(x: number, y: number) {
      const [u, v] = through(m, x * width, y * height);
      return { x: u / w, y: v / h };
    },
  };
}

/** The notch draws over raw frames. First undo perspective, then undo the across-table rotation. */
export function marker(page: ReturnType<typeof straighten>, x: number, y: number, half: boolean) {
  const p = page?.point(x, y) ?? { x, y };
  return half ? { x: 1 - p.x, y: 1 - p.y } : p;
}
