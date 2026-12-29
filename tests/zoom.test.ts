import { describe, expect, it } from "vitest";
import { boxOf, zoomed } from "../src/server/zoom.ts";

/** A page on a dark table, with thin lines on it. `hand` is a dark patch. */
const W = 540, H = 960;
function page(lines: [number, number, number, number][], hand?: [number, number, number, number]) {
  const a = new Uint8Array(W * H).fill(238); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (y < 180 || x < 20) a[y * W + x] = 40;
  for (const [x0, y0, x1, y1] of lines) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) * 2; for (let i = 0; i <= n; i++) { const x = Math.round(x0 + ((x1 - x0) * i) / n), y = Math.round(y0 + ((y1 - y0) * i) / n); for (const [u, v] of [[0, 0], [1, 0], [0, 1]]) a[(y + v) * W + x + u] = 120; } }
  if (hand) for (let y = hand[1]; y < hand[3]; y++) for (let x = hand[0]; x < hand[2]; x++) a[y * W + x] = 90;
  return (x: number, y: number) => a[y * W + x];
}
const square = (x: number, y: number, s: number): [number, number, number, number][] => [[x, y, x + s, y], [x + s, y, x + s, y + s], [x + s, y + s, x, y + s], [x, y + s, x, y]];

describe("closer to a small drawing", () => {
  it("finds one-pixel light lines but never zooms in on a ruled sheet or a smooth shadow", () => {
    const faint = (x: number, y: number) => (x === 220 || x === 350) && y >= 420 && y <= 550 || (y === 420 || y === 550) && x >= 220 && x <= 350;
    expect(boxOf((x,y) => faint(x,y) ? 222 : 238, W,H)).not.toBeNull();
    expect(boxOf((x,y) => y % 25 === 0 ? 210 : 238, W,H)).toBeNull();
    expect(boxOf((x) => 220 - Math.min(60, Math.abs(x - 200) * 0.4), W,H)).toBeNull();
  });
  it("finds it on the page, with paper all the way round", () => {
    const b = boxOf(page(square(220, 420, 130)), W, H)!; expect(b).not.toBeNull();
    expect(b.left).toBeLessThan(200); expect(b.top).toBeLessThan(400); expect(b.right).toBeGreaterThan(370); expect(b.bottom).toBeGreaterThan(570); expect(b.right - b.left).toBeLessThan(300);
  });
  it("keeps every part that lies apart, and lets a speck be", () => {
    const b = boxOf(page([...square(120, 300, 90), ...square(360, 600, 90), [60, 900, 64, 900]]), W, H)!; expect(b.left).toBeLessThan(120); expect(b.top).toBeLessThan(300); expect(b.right).toBeGreaterThan(450); expect(b.bottom).toBeGreaterThan(690); expect(b.bottom).toBeLessThan(880);
  });
  it("shows the whole photo for a big drawing, an empty page, a hand at the drawing and a dark photo", () => {
    expect(boxOf(page(square(40, 210, 470).concat([[40, 210, 480, 930]])), W, H)).toBeNull(); expect(boxOf(page([]), W, H)).toBeNull();
    expect(boxOf(page(square(220, 420, 130), [340, 380, 540, 800]), W, H)).toBeNull(); expect(boxOf(() => 30, W, H)).toBeNull();
  });
  it("knows the edge of the table from a hand", () => {
    expect(boxOf(page(square(220, 200, 130)), W, H)).not.toBeNull(); // right under the top edge of the page
    expect(boxOf(page(square(220, 420, 130), [360, 180, 540, 960]), W, H)).toBeNull(); expect(boxOf(page(square(220, 300, 130), [200, 180, 420, 290]), W, H)).toBeNull();
  });
  it("never fails a look: what it cannot read stays as it was", async () => { for (const x of ["data:image/jpeg;base64,AAAA", ""]) expect(await zoomed(x)).toBe(x); });
});
