import { expect, test } from "vitest";
import { SettleDetector } from "@/lib/camera";

const frame = (from = 0, to = 0) => new Float32Array(2304).fill(50).map((x, i) => (i >= from && i < to ? 200 : x));
const feed = (d: SettleDetector, f: (i: number) => Float32Array, n: number) => { let hits = 0; for (let i = 0; i < n; i++) if (d.feed(f(i))) hits++; return hits; };
const drawing = (i: number) => frame((i % 10) * 200, (i % 10) * 200 + 200);

test("a still table never asks for a look", () => expect(feed(new SettleDetector(), () => frame(), 100)).toBe(0));
test("no look while the hand is drawing, then exactly one when it pauses", () => {
  const d = new SettleDetector(); feed(d, () => frame(), 10);
  expect(feed(d, drawing, 30)).toBe(0); expect(feed(d, () => frame(), 100)).toBe(1);
});
test("a quick movement is not drawing", () => {
  const d = new SettleDetector(); feed(d, () => frame(), 10); feed(d, drawing, 4); expect(feed(d, () => frame(), 100)).toBe(0);
});
