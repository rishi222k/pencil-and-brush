import { expect, test } from "vitest";
import { marker, straighten } from "@/lib/paper";

// A square tilted towards a pinhole camera. Generate the picture independently of the app's mapping.
function tilted(angle: number, light = 1, covered = false) {
  const width = 640, height = 480, data = new Uint8ClampedArray(width * height * 4);
  const f = 0.8 * width, c = Math.cos(angle), s = Math.sin(angle);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const v = (y - 240) / (c + (y - 240) * s / f), u = (x - 320) * (1 - v * s / f);
    const sheet = Math.max(Math.abs(u), Math.abs(v)) < 160 && !(covered && u < -70 && v < -60);
    const ink = Math.hypot(u + 80, v - 64) < 12;
    const i = (width * y + x) * 4;
    data.fill((sheet && !ink ? 248 : 38) * light, i, i + 3);
    data[i + 3] = 255;
  }
  const z = 1 - 64 * s / f;
  return { data, width, height, spot: [(320 - 80 / z) / width, (240 + 64 * c / z) / height] };
}

test.each([-0.7, 0, 0.44, 0.72])("rectifies a tilted square and returns the ring to its original spot at %f radians", (angle) => {
  for (const light of [0.55, 1]) {
    const frame = tilted(angle, light), p = straighten(frame)!;
    expect(p).toBeTruthy();
    expect(p.width).toBe(p.height);
    expect(p.data[(Math.round(p.height * 0.7) * p.width + p.width / 4) * 4]).toBeLessThan(50);
    expect(p.data[(p.height / 2 * p.width + p.width / 2) * 4]).toBeGreaterThan(110);
    for (const half of [false, true]) {
      const result = marker(p, 0.25, 0.7, half);
      for (const [i, v] of [result.x, result.y].entries()) {
        expect(Math.abs((half ? 1 - v : v) - frame.spot[i])).toBeLessThan(0.012);
      }
    }
  }
});

test("a covered corner, a cropped page or an empty desk can fall back to the unchanged frame", () => {
  expect(!!straighten(tilted(0.3, 1, true))).toBe(false);
  const f = tilted(0);
  for (const v of [0, 255]) {
    f.data.fill(v);
    expect(!!straighten(f)).toBe(false);
  }
  expect(marker(null, 0.25, 0.75, true)).toEqual({ x: 0.75, y: 0.25 });
});
