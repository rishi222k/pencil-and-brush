import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BOOK, MUG } from "@/lib/lessons";
import { LEVELS, TO_OPEN, finish, fresh, inLevel, isOpen, pick, streak, type StepEnd } from "@/lib/progress";

const all = (d: { stages: unknown[] }, s: StepEnd) => d.stages.map(() => s);
const by = (id: string) => BOOK.find((d) => d.id === id)!;

describe("growing", () => {
  it("pays more for harder drawings and cleaner steps, and never takes points away", () => {
    const p = fresh(), gain = (id: string, s: StepEnd) => finish(p, by(id), all(by(id), s)).result.delta;
    expect(gain("frog", "first")).toBeGreaterThan(gain("fish", "first"));
    expect(gain("fish", "first")).toBeGreaterThan(gain("fish", "moved"));
    expect(finish({ ...p, rating: 2000 }, by("fish"), all(by("fish"), "moved")).result.delta).toBeGreaterThan(0);
  });
  it("opens the next level after a few drawings, once", () => {
    let p = fresh(); expect(isOpen(p, 1)).toBe(false);
    const opened = inLevel(0).map((d) => { const r = finish(p, d, all(d, "moved")); p = r.progress; return r.result.opened; });
    expect(opened).toEqual(opened.map((_, i) => (i === TO_OPEN - 1 ? 1 : null)));
    expect(isOpen(p, 1)).toBe(true); expect(isOpen(p, 2)).toBe(false); expect(p.rating).toBeGreaterThanOrEqual(LEVELS[1].from);
  });
  it("climbs through every drawing, from easy to hard, whatever the starting level", () => {
    for (const start of [0, 1, 2] as const) {
      let p = fresh(start); const order: number[] = [];
      for (const _ of BOOK) { const d = pick(p); expect(isOpen(p, d.level)).toBe(true); order.push(d.rating); p = finish(p, d, all(d, "first")).progress; void _; }
      expect(new Set(order).size).toBe(BOOK.length); expect(order[0]).toBeLessThan(LEVELS[start].from + 60);
      expect(pick(p).id).not.toBe(p.last);
    }
  });
  it("pays less for a repeat but keeps the best count", () => {
    const d = by("fish"), a = finish(fresh(), d, all(d, "first")), b = finish(a.progress, d, all(d, "moved"));
    expect(b.result.delta).toBeLessThan(a.result.delta); expect(b.progress.done.fish.first).toBe(4);
  });
  it("counts days in a row and forgives a day that isn't over", () => {
    const now = new Date(2026, 11, 25, 9);
    expect(streak(["2026-12-24", "2026-12-23"], now)).toBe(2);
    expect(streak(["2026-12-25", "2026-12-24"], now)).toBe(2);
    expect(streak(["2026-12-22"], now)).toBe(0);
  });
});

describe("lessons", () => {
  it("have a picture for every step", () => {
    for (const d of BOOK) {
      const file = `public/lessons/${d.id}.webp`; expect(existsSync(file), file).toBe(true);
      const b = readFileSync(file); expect(b.toString("latin1", 12, 16)).toBe("VP8X"); // width is stored as width - 1
      expect(b.readUIntLE(24, 3) + 1, d.id).toBe(560 * d.stages.length); expect(b.readUIntLE(27, 3) + 1).toBe(1120);
    }
  });
  it("are short enough to say aloud, and get harder", () => {
    for (const d of [...BOOK, MUG]) for (const s of d.stages) expect(s.say.length, s.say).toBeLessThanOrEqual(130);
    expect(BOOK.map((d) => d.rating)).toEqual(BOOK.map((d) => d.rating).sort((a, b) => a - b));
    for (const l of [0, 1, 2] as const) expect(inLevel(l).length).toBeGreaterThan(TO_OPEN);
  });
});
