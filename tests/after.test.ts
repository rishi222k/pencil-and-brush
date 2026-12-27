import { expect, test } from "vitest";
import { DRAWINGS } from "@/lib/lessons";
import { after, AFTER, AFTER_LINES, BEGUN } from "@/live/after";
import { HINDI } from "@/live/says";

const yes = (id: string) => AFTER[id].points.map(() => "yes");
test("every drawing has its own few points, and a step further for when they are all there", () => {
  expect(Object.keys(AFTER)).toEqual(DRAWINGS.map((d) => d.id)); for (const [id, a] of Object.entries(AFTER)) { expect(a.points.length, id).toBeGreaterThanOrEqual(4); expect(a.points.length, id).toBeLessThanOrEqual(5); }
});
test("it says up to three things that work, and only one to try", () => {
  const { points, more } = AFTER.pear;
  expect(after("pear", yes("pear"))).toEqual({ good: points.slice(0, 3).map((p) => p.good), next: more });
  expect(after("pear", ["yes", "no", "yes", "no"])).toEqual({ good: [points[0].good, points[2].good], next: points[1].next }); // the one that helps most comes first
  expect(after("pear", ["partly", "yes", "no", "yes"])).toEqual({ good: [points[1].good, points[3].good], next: points[2].next }); // what isn't there comes before what is only weak
  expect(after("pear", ["partly", "yes", "yes", "yes"])!.next).toBe(points[0].next);
});
test("a page where none of it is there yet still begins with something true and kind", () => { expect(after("ball", ["no", "no", "partly", "no"])).toEqual({ good: [BEGUN], next: AFTER.ball.points[0].next }); });
test("an answer that doesn't fit the drawing says nothing at all", () => { expect(after("pear", ["yes"])).toBeNull(); expect(after("nope", ["yes"])).toBeNull(); });
test("the words are about the page and what to do: never a score, a verdict on the person, or a scolding", () => {
  for (const s of AFTER_LINES) {
    expect(HINDI[s], s).toBeTruthy(); expect(s.split(" ").length, s).toBeLessThanOrEqual(19); expect(HINDI[s].length, HINDI[s]).toBeLessThanOrEqual(130);
    expect(s).not.toMatch(/\?|!|\d|score|grade|marks?\b|correct|wrong|mistake|bad|fail|poor|should have|didn't|perfect|amazing|talent|you are|you're/i);
  }
  for (const a of Object.values(AFTER)) for (const n of [...a.points.map((p) => p.next), a.more]) expect(n).toMatch(/^Next time, /); // something to do, not something they did
});
