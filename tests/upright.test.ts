import { expect, test } from "vitest";
import { cameraPoint } from "@/live/coaching";
import { leanOf } from "@/live/lean";
import { TURNING, Upright } from "@/live/upright";

/** A white sheet on a dark table, turned clockwise by so many degrees. */
function sheet(deg: number, w = 240, h = 320, half = [70, 100]) {
  const data = new Uint8ClampedArray(w * h * 4), a = (deg * Math.PI) / 180;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = x - w / 2, v = y - h / 2, p = u * Math.cos(a) + v * Math.sin(a), q = v * Math.cos(a) - u * Math.sin(a), on = Math.abs(p) < half[0] && Math.abs(q) < half[1] ? 230 : 40; data.set([on, on, on, 255], (y * w + x) * 4); }
  return { data, width: w, height: h };
}
test.each([-60, -42, -25, 15, 30, 55])("the edges of a sheet turned by %i degrees say how to straighten it", (deg) => {
  const lean = leanOf(sheet(deg))!, want = ((-deg % 90) + 90) % 90; expect(Math.min(Math.abs(lean - want), 90 - Math.abs(lean - want))).toBeLessThan(5);
});
test("a straight sheet reads as straight, also when it runs out of the picture, and an empty table says nothing", () => {
  for (const f of [sheet(0), sheet(0, 240, 320, [70, 400]), sheet(2)]) { const l = leanOf(f)!; expect(Math.min(l, 90 - l)).toBeLessThan(5); }
  expect(leanOf({ data: new Uint8ClampedArray(240 * 320 * 4).fill(40), width: 240, height: 320 })).toBeNull();
});
test("a straight page keeps the very photo it always had, whatever its edges say", () => {
  const up = new Upright(0); for (const l of [0, 3, 13, 77, 88, null]) { up.see(l, 0); expect(up.lies).toBe(0); expect(up.ways()[0]).toBe(0); }
  up.told(0); expect(up).toMatchObject({ sure: true, lies: 0 }); for (const l of [5, 82, null, 0]) { expect(up.see(l, 1)).toBe(false); expect(up.lies).toBe(0); }
  const front = new Upright(2); front.see(1, 0); expect(front.lies).toBe(2); front.told(180); expect(front.lies).toBe(2);
});
test("a slanted page is turned as soon as the drawing says which side is up, and never before", () => {
  const up = new Upright(0); expect(up.see(56, 0)).toBe(true); expect(up.lies).toBe(0); expect(up.straight).toBe(false); expect(up.ways()).toEqual([326, 56, 146, 236]);
  up.told(null); expect(up.lies).toBe(0); expect(up.see(56, 0)).toBe(true); up.told(56); expect(up.lies).toBeCloseTo(4 - 56 / 90); expect(up.see(58, 1)).toBe(false); expect(up.turn).toBe(56); // a little shake changes nothing
  up.see(70, 1); expect(up.turn).toBe(70); up.see(null, 1); expect(up.turn).toBe(70); // a hand over the edges
});
test("one odd photo is ignored, and a page that has really moved is asked about again", () => {
  const up = new Upright(0); up.see(50, 0); up.told(50); expect(up.see(5, 1)).toBe(false); expect(up.turn).toBe(50); expect(up.see(52, 1)).toBe(false); expect(up.sure).toBe(true);
  up.see(5, 1); expect(up.see(5, 1)).toBe(true); expect(up).toMatchObject({ sure: false, lies: 0 });
});
test("a page that looks straight is only turned round when two photos in a row agree", () => {
  const up = new Upright(0); up.see(2, 1); up.told(182); expect(up.lies).toBe(0); expect(up.see(2, 1)).toBe(true); up.told(0); expect(up.lies).toBe(0);
  const side = new Upright(0); side.see(null, 1); side.told(90); side.see(null, 1); side.told(90); expect(side.lies).toBe(3);
});
test("it stops asking after a few answers that lead nowhere, until the next step", () => {
  const up = new Upright(0); for (let i = 0; i < TURNING.tries; i++) { expect(up.see(40, 0)).toBe(true); up.told(null); } expect(up.see(40, 0)).toBe(false); expect(up.see(40, 1)).toBe(true);
});
test("a spot on the turned photo is found again on the camera picture", () => {
  const w = 720, h = 960, lies = 4 - 40 / 90, t = (-lies * Math.PI) / 2, C = Math.cos(t), S = Math.sin(t), W = w * Math.abs(C) + h * Math.abs(S), H = w * Math.abs(S) + h * Math.abs(C);
  for (const [x, y] of [[0.5, 0.5], [0.2, 0.7], [0.9, 0.1]]) { const a = (x - 0.5) * w, b = (y - 0.5) * h, p = cameraPoint({ x: 0.5 + (a * C - b * S) / W, y: 0.5 + (a * S + b * C) / H }, lies, w, h); expect(p.x).toBeCloseTo(x); expect(p.y).toBeCloseTo(y); }
});
