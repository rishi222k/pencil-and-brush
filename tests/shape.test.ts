import { expect, test } from "vitest";
import { boxShape, CORNERS, type Corner, type Corners } from "@/live/shape";

/** The corners of our own picture of the box, and of a box whose top really is lopsided, `size` pixels across in a photo 960 wide. */
const OURS: Corner[] = [[222, 300], [530, 172], [858, 306], [520, 452], [233, 720], [521, 922], [847, 720]], LOPSIDED: Corner[] = [[222, 300], [370, 140], [858, 370], [570, 430], ...OURS.slice(4)], PULLED: Corner[] = [OURS[0], [530, 40], OURS[2], [520, 385], ...OURS.slice(4)];
const at = (all: Corner[], size: number, off: Corner[] = []) => Object.fromEntries(CORNERS.map((c, i) => [c, all[i].map((v, k) => (v / 1100) * size + (off[i]?.[k] ?? 0))])) as Corners;
test("corners that the model misplaced by a hundredth of the photo don't make our own box lopsided", () => {
  // Real runs called our own picture lopsided in 2 of 2 takes.
  const off: Corner[] = [[0, -9], [0, 9], [0, -9], [0, 9]]; for (const size of [360, 420]) { expect(boxShape(at(OURS, size, off))).toContain("top"); expect(boxShape(at(OURS, size, off), 960)).toEqual([]); }
  for (let size = 200; size <= 700; size += 20) for (const s of [1, -1]) expect(boxShape(at(OURS, size, off.map(([x, y]) => [x * s, y * s])), 960), `${size}`).not.toContain("top");
});
test("a top that really is lopsided still gets the tip", () => {
  for (const wrong of [LOPSIDED, PULLED]) for (const size of [450, 600]) expect(boxShape(at(wrong, size), 960)).toContain("top");
});
