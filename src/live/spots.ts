import type { Remark } from "../server/notice";

/** One place in a step that asks for the same thing in several places. */
export type Spot = {
  /** Where it is in the drawing's own box: left, top, right and bottom, from 0 to 1, measured on the picture. */ box: [number, number, number, number];
  /** What is true there when it is drawn, and when it isn't. */ has: string; lacks: string; tip: string;
};
const grey = (who: string) => ({ has: `${who} has grey pencil strokes that fill part of it`, lacks: `${who} is only an outline, white inside` });
const firm = (who: string) => ({ has: `${who} has a dark, firm outline`, lacks: `${who} has only pale, thin lines` });
/**
 * "Shade the right side" is one instruction, and a look at the whole page says yes as soon as most of it is done. On 29 December a thumb without any grey was called finished that way.
 * So each place is held next to the same place in the picture, one by one. `unfinished` holds the step open. Anything else is only mentioned, and the step can still be done.
 */
export const SPOTS: Record<string, { about: Remark["about"]; spots: Spot[] }> = {
  "hand-5": { about: "shading", spots: [
    { box: [0, 0.3, 0.38, 0.62], ...grey("the thumb"), tip: "Your thumb is still white. Add a few grey strokes down its right side." },
    { box: [0.2, 0.05, 0.5, 0.42], ...grey("the finger on the left"), tip: "Your first finger, next to the thumb, is still white. Add a few grey strokes down its right side." },
    { box: [0.4, 0, 0.66, 0.4], ...grey("the longest finger"), tip: "Your middle finger is still white. Add a few grey strokes down its right side." },
    { box: [0.72, 0.18, 1, 0.55], ...grey("the little finger on the right"), tip: "Your little finger is still white. Add a few grey strokes down its right side." },
    { box: [0.3, 0.4, 0.95, 0.8], ...grey("the palm"), tip: "Your palm is still white. Add some grey strokes down its right side." },
  ] },
  "heads-5": { about: "shading", spots: [
    { box: [0, 0, 0.3, 0.46], ...grey("the side of this head or its neck"), tip: "The head at the top left is still white. Add some grey on its side and under the jaw." },
    { box: [0.64, 0, 1, 0.48], ...grey("the side of this head or its neck"), tip: "The head at the top right is still white. Add some grey on its side and under the jaw." },
    { box: [0.21, 0.35, 0.71, 1], ...grey("the side of this head or its neck"), tip: "The big head is still white. Add some grey on its side and under the jaw." },
  ] },
  "body-4": { about: "pressure", spots: [
    { box: [0.12, 0, 0.42, 0.34], ...firm("the raised arm"), tip: "The raised arm is still light. Go round it once more, a bit darker." },
    { box: [0.5, 0.2, 1, 0.36], ...firm("the arm that points to the side"), tip: "The arm on the right is still light. Go round it once more, a bit darker." },
    { box: [0, 0.3, 0.44, 0.62], ...firm("the lifted leg"), tip: "The lifted leg is still light. Go round it once more, a bit darker." },
    { box: [0.34, 0.55, 0.6, 1], ...firm("the leg they stand on"), tip: "The standing leg is still light. Go round it once more, a bit darker." },
  ] },
  "body-5": { about: "shading", spots: [
    { box: [0.4, 0.32, 0.6, 0.62], ...grey("the body"), tip: "The body itself is still white. Add some quick strokes down its right side." },
    { box: [0.34, 0.55, 0.6, 1], ...grey("the leg they stand on"), tip: "The standing leg is still white. Add some quick strokes down its right side." },
  ] },
  "eye-4": { about: "shading", spots: [
    { box: [0, 0.35, 0.33, 0.85], ...grey("the corner of the eye, beside the big circle,"), tip: "The left corner of the eye is still white. Shade it very lightly." },
    { box: [0.6, 0.35, 0.96, 0.85], ...grey("the corner of the eye, beside the big circle,"), tip: "The right corner of the eye is still white. Shade it very lightly." },
  ] },
  "hand-4": { about: "pressure", spots: [
    { box: [0, 0.3, 0.38, 0.62], ...firm("the thumb"), tip: "Your thumb is still light. Go round the outside of it once more, a bit darker." },
    { box: [0.2, 0.05, 0.5, 0.42], ...firm("the finger on the left"), tip: "Your first finger, next to the thumb, is still light. Go round it once more, a bit darker." },
    { box: [0.4, 0, 0.66, 0.4], ...firm("the longest finger"), tip: "Your middle finger is still light. Go round it once more, a bit darker." },
    { box: [0.72, 0.18, 1, 0.55], ...firm("the little finger on the right"), tip: "Your little finger is still light. Go round it once more, a bit darker." },
  ] },
  "heads-4": { about: "unfinished", spots: [
    { box: [0, 0, 0.32, 0.5], has: "the face has a nose and a mouth", lacks: "the face is empty, with no nose and no mouth", tip: "The face at the top left is still empty. Add a wedge for the nose, and a line for the mouth." },
    { box: [0.62, 0, 1, 0.5], has: "the face has a nose and a mouth", lacks: "the face is empty, with no nose and no mouth", tip: "The face at the top right is still empty. Add a wedge for the nose, and a line for the mouth." },
    { box: [0.2, 0.38, 0.72, 1], has: "the face has a nose and a mouth", lacks: "the face is empty, with no nose and no mouth", tip: "The big face is still empty. Add a wedge for the nose, and a line for the mouth." },
  ] },
};
