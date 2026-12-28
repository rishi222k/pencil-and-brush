import type { Part } from "./guide";

/** Where the picture is looked at from: the middle of what is in sight, from 0 to 1, and how much nearer than the whole picture. */
export type View = { x: number; y: number; near: number };
type Box = [left: number, top: number, right: number, bottom: number];

/** The space some strokes take up, from 0 to 1000 across the picture. Shading is as wide as its strokes. */
export function boxOf(parts: Part[]): Box {
  const b: Box = [1000, 1000, 0, 0];
  for (const p of parts) { const w = p.shade ? p.w / 2 : 0; for (const l of p.lines) for (let i = 0; i < l.length; i += 2) { b[0] = Math.min(b[0], l[i] - w); b[1] = Math.min(b[1], l[i + 1] - w); b[2] = Math.max(b[2], l[i] + w); b[3] = Math.max(b[3], l[i + 1] + w); } }
  return b[0] > b[2] ? [0, 0, 1000, 1000] : [Math.max(0, b[0]), Math.max(0, b[1]), Math.min(1000, b[2]), Math.min(1000, b[3])];
}
/** Looks at a box with some room around it. It never shows anything beyond the edge of the picture. */
function at([l, t, r, b]: Box, room: number, most: number): View {
  const near = Math.min(most, Math.max(1, 1000 / (Math.max(r - l, b - t) + room * 2))), half = 500 / near, keep = (v: number) => Math.min(1000 - half, Math.max(half, v)) / 1000;
  return { x: keep((l + r) / 2), y: keep((t + b) / 2), near };
}
/** The whole drawing, from the first step to the last, so it stays where it is as the lesson goes on. */
export const wholeOf = (steps: Part[][]) => at(boxOf(steps.flat()), 40, 1.35);
/** One part of it, close enough to see how it goes, and with enough around it to know where it belongs. */
export const closeOf = (part: Part) => at(boxOf([part]), 110, 2.4);
