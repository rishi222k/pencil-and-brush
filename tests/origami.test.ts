import { expect, test } from "vitest";
import { after, area, crease, dog, fold, mirror, outcomes, type Paper } from "@/lib/origami";

const total = (P: Paper) => P.reduce((s, q) => s + area(q.p), 0);

test("folding never adds or loses paper", () => { for (let n = 0; n <= dog.steps.length; n++) expect(total(after(dog, n))).toBeCloseTo(10000, 5); });
test("mirroring twice returns the same point", () => {
  const p = mirror([3, 4], [70, 20], mirror([3, 4], [70, 20], [12, 80])); expect(p[0]).toBeCloseTo(12); expect(p[1]).toBeCloseTo(80);
});
test.each(dog.steps.map((s, n) => [n + 1, s] as const))("fold %i has a real crease and moves some paper", (n, s) => {
  const before = after(dog, n - 1), [p, q] = crease(before, s);
  expect(Math.hypot(p[0] - q[0], p[1] - q[1])).toBeGreaterThan(8);
  expect(fold(before, s).length).toBeGreaterThan(before.length);
});
test("the ears match", () => {
  const P = after(dog, 3).flatMap((q) => q.p).map(([x, y]) => [x - y, x + y - 100]); // left-right, then up-down
  for (const [x, y] of P) expect(P.some(([a, b]) => Math.hypot(a + x, b - y) < 1e-6)).toBe(true);
});
test.each(dog.steps.map((_, n) => n))("mistakes on fold %i look different from the right fold", (n) => {
  const seen = outcomes(dog, n).map((o) => {
    const P = o.paper.flatMap((q) => q.p), c = [0, 1].map((k) => (Math.min(...P.map((p) => p[k])) + Math.max(...P.map((p) => p[k]))) / 2);
    return o.paper.map((q) => Math.round(area(q.p))).sort().join() + "|" + P.map((p) => Math.round(Math.hypot(p[0] - c[0], p[1] - c[1]))).sort().join();
  });
  expect(new Set(seen).size).toBe(seen.length); expect(seen.length).toBeGreaterThanOrEqual(3);
});
