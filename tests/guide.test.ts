import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { drawn, runsOf, timeFor, type Part } from "@/lib/guide";
import { DRAWINGS } from "@/lib/lessons";
import { LIVE } from "@/live/books";

describe("the drawing that draws itself", () => {
  test.each(DRAWINGS)("$title has strokes for every part the app can talk about", (d) => {
    const steps = JSON.parse(readFileSync(`public/guides/${d.id}.json`, "utf8")) as Part[][]; expect(steps.map((s) => s.length)).toEqual(LIVE[d.id].parts.map((p) => p.length));
    for (const p of steps.flat()) { expect(p.w).toBeGreaterThan(0); expect(p.lines.length).toBeGreaterThan(0); for (const l of p.lines) { expect(l.length).toBeGreaterThanOrEqual(4); expect(l.length % 2).toBe(0); expect(Math.min(...l)).toBeGreaterThanOrEqual(0); expect(Math.max(...l)).toBeLessThanOrEqual(1000); } }
  });
  test("a whole step never takes long to show", () => {
    for (const d of DRAWINGS) for (const s of JSON.parse(readFileSync(`public/guides/${d.id}.json`, "utf8")) as Part[][]) expect(s.reduce((n, p) => n + timeFor(runsOf(p).all), 0), d.id).toBeLessThan(14_000);
  });
  test("follows the lines in order, lifts between them, and leaves nothing out", () => {
    const { runs, all } = runsOf({ w: 10, lines: [[0, 0, 100, 0], [500, 500, 500, 600, 600, 600]] }); expect(all).toBe(300);
    expect(drawn(runs, 0, 50)).toEqual([[[0, 0], [50, 0]]]); expect(drawn(runs, 50, 250)).toEqual([[[50, 0], [100, 0]], [[500, 500], [500, 600], [550, 600]]]);
    const long = (ps: [number, number][][]) => ps.reduce((n, p) => n + p.slice(1).reduce((k, q, i) => k + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0), 0);
    let sum = 0; for (let at = 0; at < all; at += 7) sum += long(drawn(runs, at, Math.min(all, at + 7))); expect(sum).toBeCloseTo(all);
    expect(long(drawn(runs, 0, Infinity))).toBe(all); // the whole part at once
  });
});
