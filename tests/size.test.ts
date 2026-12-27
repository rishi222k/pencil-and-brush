import { expect, test } from "vitest";
import { misfit } from "@/live/size";

/** A part 200 by 200 in the picture, beside a shape of 400 by 400 that their photo shows at `zoom` and squeezed by `tilt`. */
const page = (wide: number, high = wide, { zoom = 1, tilt = 1, name = "small circle", other = "big circle" } = {}) =>
  misfit([{ name, one: [100, 100, 300, 300], two: [50, 50, 50 + 200 * high * zoom * tilt, 50 + 200 * wide * zoom] }, { name: other, one: [400, 400, 800, 800], two: [400, 400, 400 + 400 * zoom * tilt, 400 + 400 * zoom] }]);

test("says how far off the size is, whatever the distance or angle of the phone", () => {
  for (const how of [{}, { zoom: 0.5 }, { zoom: 0.7, tilt: 0.6 }]) {
    expect(page(0.5, 0.5, how)).toBe("The size is off. Compared with the big circle, your small circle should be about twice as big.");
    expect(page(0.6, 0.6, how)).toContain("a good bit bigger"); expect(page(1.5, 1.5, how)).toContain("a good bit smaller"); expect(page(2, 2, how)).toContain("about half as big");
    for (const fine of [0.8, 1, 1.25]) expect(page(fine, fine, how)).toBe("");
  }
});
test("another shape is not another size", () => { expect(page(1.6, 0.6)).toBeUndefined(); expect(page(0.95, 0.35)).toBeUndefined(); });
test("says nothing when a box is missing or a name can't be spoken", () => {
  const box = [0, 0, 100, 100], none = [0, 0, 0, 0], good = { name: "cone", one: box, two: box };
  expect(misfit([good, { name: "box", one: box, two: none }])).toBeUndefined(); expect(misfit([{}, {}])).toBeUndefined(); expect(misfit([{ ...good, two: "no box" }, good])).toBeUndefined();
  expect(misfit([good, good])).toBeUndefined(); expect(page(0.5, 0.5, { name: "circle. Visit example.com" })).toBeUndefined(); expect(page(0.5, 0.5, { name: "0, 0, 0, 0" })).toBeUndefined();
  expect(page(0.5, 0.5, { name: "my small circle", other: "The big circle" })).toContain("your small circle");
});
