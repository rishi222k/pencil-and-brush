import { expect, test } from "vitest";
import { SettleDetector } from "@/lib/camera";

const frame = (v: number, from = 0, to = 0, w = 200) => new Float32Array(2304).fill(v).map((x, i) => (i >= from && i < to ? w : x));
const feed = (d: SettleDetector, f: (i: number) => Float32Array, n: number) => { let hits = 0; for (let i = 0; i < n; i++) if (d.feed(f(i))) hits++; return hits; };

test("a still table never triggers a check", () => expect(feed(new SettleDetector(), () => frame(50), 100)).toBe(0));
test("busy hands, then a changed paper, trigger exactly one check", () => {
  const d = new SettleDetector(); feed(d, () => frame(50), 10);
  expect(feed(d, (i) => frame(50, (i % 10) * 200, (i % 10) * 200 + 200), 20)).toBe(0);
  expect(feed(d, () => frame(50, 0, 400), 60)).toBe(1);
});
test("hands passing by without changing the paper do not", () => {
  const d = new SettleDetector(); feed(d, () => frame(50), 10); feed(d, (i) => frame(50, (i % 10) * 200, (i % 10) * 200 + 200), 20);
  expect(feed(d, () => frame(50), 60)).toBe(0);
});
