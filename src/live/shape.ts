/**
 * Whether the box they drew holds together. Asked "is this top a flat diamond?", the vision model says yes to almost anything,
 * because it knows what a box should look like. Asked where each corner is, it answers from the page. So it only gives us the corners,
 * and this code measures the lines between them. Wobble, size and a turned page all pass. It is made for one drawing, the Box.
 */
export type Corner = [number, number];
export const CORNERS = ["top_left", "top_back", "top_right", "top_front", "bottom_left", "bottom_front", "bottom_right"] as const;
export type Corners = Record<(typeof CORNERS)[number], Corner>;
/** `part`: which part of the step it is about, as in books.ts. `claim`: what we saw. `tip`: what to change, said while they draw and after the finished drawing. `fixed`: said once it has changed. */
export type Problem = { part: 0 | 1; claim: string; tip: string; fixed: string };
export const SHAPE = {
  top: { part: 0, claim: "The top of the box is lopsided.", tip: "The top is a bit lopsided. Draw the sides across from each other at the same slant.", fixed: "The top looks even now." },
  apart: { part: 1, claim: "The three lines down spread apart or start away from the corners.", tip: "The three lines down don't match yet. Start each one at a corner, and go straight down.", fixed: "All three lines go straight down now." },
  lean: { part: 1, claim: "The three lines down lean to one side.", tip: "The box is leaning to one side. Draw the three lines straight down.", fixed: "The box stands straight now." },
  short: { part: 1, claim: "The middle line down is too short.", tip: "The middle line stops early. Bring it down a little lower than the other two.", fixed: "The middle line comes down far enough now." },
  flat: { part: 1, claim: "The bottom of the box is one flat line.", tip: "The bottom is almost flat. Curve it down a little in the middle.", fixed: "The bottom matches the top now." },
} as const satisfies Record<string, Problem>;
export const SHAPE_LINES: string[] = [...Object.values(SHAPE).flatMap((p) => [p.tip, p.fixed])];

/** In degrees, how far off a line may be before anyone would mention it. Set between good boxes, drawn by hand and seen at an angle, and ones that are plainly wrong: lab/shape.ts. */
export const LIMIT = { pair: 19, both: 28, apart: 26, lean: 17, dip: 18 };
/** The angle of a line, and how far two of them are apart. */
const angle = ([x, y]: Corner, [u, v]: Corner) => (Math.atan2(v - y, u - x) * 180) / Math.PI, apart = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);
/** The model places a corner to about a hundredth of the photo. On a small drawing that alone can tilt a side by ten degrees or more. */
const MISS = 0.01;
/** In a box narrower than this share of the photo, four such misses together can bend a good top past every limit. So nothing is said about its top. */
const SMALL = 0.25;
/** What does not hold together, the first thing to change first. Null if they are not the corners of anything. `wide`: the longer side of the photo. A lopsided top has to stand out from what a misplaced corner could do. */
export function boxShape(c: Corners, wide = 0): (keyof typeof SHAPE)[] | null {
  const { top_left: l, top_back: b, top_right: r, top_front: f, bottom_left: dl, bottom_front: df, bottom_right: dr } = c;
  const long = (p: Corner, q: Corner) => Math.hypot(p[0] - q[0], p[1] - q[1]), across = long(l, r);
  if (![l, b, r, f, dl, df, dr].flat().every(Number.isFinite) || across < 40 || [long(l, b), long(b, r), long(r, f), long(f, l), long(l, dl), long(r, dr)].some((s) => s < across * 0.12)) return null;
  const one = apart(angle(l, b), angle(f, r)), two = apart(angle(b, r), angle(l, f)), level = angle(l, r), down = [angle(l, dl), angle(f, df), angle(r, dr)].map((a) => a - level - 90);
  const spread = Math.max(...down) - Math.min(...down), lean = Math.abs(down.reduce((s, a) => s + a, 0) / 3), dip = angle(dl, df) - angle(df, dr), found: (keyof typeof SHAPE)[] = [];
  const could = (side: number) => (Math.atan((MISS * wide) / side) * 180) / Math.PI, a = could(Math.min(long(l, b), long(f, r))), z = could(Math.min(long(b, r), long(l, f)));
  if (across >= wide * SMALL && (one - a > LIMIT.pair || two - z > LIMIT.pair || one + two - Math.hypot(a, z) > LIMIT.both)) found.push("top");
  if (dip < -LIMIT.dip / 2) found.push("short"); else if (dip < LIMIT.dip) found.push("flat");
  if (spread > LIMIT.apart && !found.includes("short")) found.push("apart"); else if (lean > LIMIT.lean) found.push("lean");
  return found;
}
