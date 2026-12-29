import type { Remark } from "../server/notice";

/** One place in a step that asks for the same thing in several places. */
export type Spot = {
  /** Where it is in the drawing's own box: left, top, right and bottom, from 0 to 1, measured on the picture. */ box: [number, number, number, number];
  /** What is true there when it is drawn, and when it isn't. */ has: string; lacks: string; tip: string;
};
const grey = (who: string) => ({ has: `${who} has grey pencil strokes that fill part of it`, lacks: `${who} is only an outline, white inside` });
/**
 * "Shade the right side" is one instruction, and a look at the whole page says yes as soon as most of it is done. On 29 December a thumb without any grey was called finished that way.
 * So each place is held next to the same place in the picture, one by one. It is mentioned once, and the step can still be done. Only steps that were tried on photos of real pages belong here.
 */
export const SPOTS: Record<string, { about: Remark["about"]; spots: Spot[] }> = {
  "hand-5": { about: "shading", spots: [
    { box: [0, 0.3, 0.38, 0.62], ...grey("the thumb"), tip: "Your thumb is still white. Add a few grey strokes down its right side." },
    { box: [0.2, 0.05, 0.5, 0.42], ...grey("the finger on the left"), tip: "Your first finger, next to the thumb, is still white. Add a few grey strokes down its right side." },
    { box: [0.4, 0, 0.66, 0.4], ...grey("the longest finger"), tip: "Your middle finger is still white. Add a few grey strokes down its right side." },
    { box: [0.72, 0.18, 1, 0.55], ...grey("the little finger on the right"), tip: "Your little finger is still white. Add a few grey strokes down its right side." },
    { box: [0.3, 0.4, 0.95, 0.8], ...grey("the palm"), tip: "Your palm is still white. Add some grey strokes down its right side." },
  ] },
};
