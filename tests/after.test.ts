import { expect, test } from "vitest";
import { DRAWINGS } from "@/lib/lessons";
import { ABSENT, after, AFTER, AFTER_LINES, BEGUN } from "@/live/after";
import { HINDI } from "@/live/says";
import { SHAPE } from "@/live/shape";

const yes = (id: string) => AFTER[id].points.map(() => "yes");
test("every drawing has its own few points, and a step further for when they are all there", () => {
  expect(Object.keys(AFTER)).toEqual(DRAWINGS.map((d) => d.id)); for (const [id, a] of Object.entries(AFTER)) { expect(a.points.length, id).toBeGreaterThanOrEqual(4); expect(a.points.length, id).toBeLessThanOrEqual(5); }
});
test("it says everything that works and everything that needs work, and nothing that it did not see", () => {
  const { points, more } = AFTER.pear, all = points.length, no = (n: number) => points.map((_, i) => (i === n ? "no" : i === 0 ? "partly" : "yes"));
  expect(after("pear", yes("pear"))).toEqual({ good: points.map((p) => p.good), next: [more], match: 90 });
  expect(after("pear", no(3))).toEqual({ good: points.filter((_, i) => i && i !== 3).map((p) => p.good), next: [points[3].next, points[0].next], match: Math.round(((all - 1.5) / all) * 10) * 10 }); // what isn't there comes before what is only weak
});
test("a page where little of it is there begins with something kind, says one thing to do, and shows no number", () => {
  expect(after("ball", ["no", "no", "partly", "no", "no"])).toEqual({ good: [BEGUN], next: [AFTER.ball.points[0].next], match: null }); // one thing to begin with, not five faults
  expect(after("ball", ["no", "yes", "partly", "no", "no"])!.next).toHaveLength(4); // something is there, so all of it is said
});
test("a part that was never drawn is not criticised for how it looks", () => { const { points } = AFTER.eye; expect(after("eye", ["yes", "yes", "yes", "yes", "absent"])).toEqual({ good: points.slice(0, 4).map((p) => p.good), next: [ABSENT], match: 80 }); });
test("a row of crosses for the S curves, or a cone without its base, is never called all there", () => {
  const without = (id: string, about: RegExp, how: string) => after(id, AFTER[id].points.map((p) => (about.test(p.ask) ? how : "yes")))!;
  for (const [id, about] of [["lines", /S-shaped/], ["shapes", /closes the bottom of the cone/]] as const) {
    expect(AFTER[id].points.filter((p) => about.test(p.ask)), id).toHaveLength(1);
    for (const how of ["no", "absent"]) expect(without(id, about, how)).toMatchObject({ next: [ABSENT], match: 80 });
    expect(without(id, about, "partly").next).toEqual([AFTER[id].more]); // it is there, so nothing is missing
    expect(after(id, yes(id))).toMatchObject({ next: [AFTER[id].more], match: 90 }); expect(after(id, yes(id))!.good.every(Boolean)).toBe(true);
  }
});
test("the Box is measured, and a crooked one is never called solid, whatever the model makes of it", () => {
  const { points } = AFTER.box, even = after("box", yes("box"), [])!, off = after("box", yes("box"), ["top", "flat"])!;
  expect(even.good).toEqual(points.map((p) => p.good)); expect(even.match).toBe(90); // never "just like the picture" from one photo
  expect(off.next).toEqual([SHAPE.top.tip, SHAPE.flat.tip]); expect(off.good).toEqual(points.slice(1).map((p) => p.good)); expect(off.match).toBeLessThan(70);
  expect(after("box", yes("box"), null)).toEqual(after("box", yes("box"))); // no corners to be found, so the model's word has to do
});
test("an answer that doesn't fit the drawing says nothing at all", () => { expect(after("pear", ["yes"])).toBeNull(); expect(after("nope", ["yes"])).toBeNull(); });
test("the words are about the page and what to do: never a verdict on the person, or a scolding", () => {
  for (const s of AFTER_LINES) {
    expect(HINDI[s], s).toBeTruthy(); expect(s.split(" ").length, s).toBeLessThanOrEqual(19); expect(HINDI[s].length, HINDI[s]).toBeLessThanOrEqual(130);
    expect(s).not.toMatch(/\?|!|\d|score|grade|marks?\b|correct|wrong|mistake|bad|fail|poor|should have|didn't|perfect|amazing|talent|you are|you're/i);
  }
  for (const a of Object.values(AFTER)) for (const p of a.points) expect(p.next.split(/[.] /).length, p.next).toBe(2); // what we see, and then what to do about it
});
