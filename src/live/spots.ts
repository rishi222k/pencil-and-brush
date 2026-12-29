import type { Remark } from "../server/notice";

/** One place in a step that asks for the same thing in several places. */
export type Spot = {
  /** Where it is in the drawing's own box: left, top, right and bottom, from 0 to 1, measured on the picture. */ box: [number, number, number, number];
  /** The whole thing this place belongs to, such as one of three heads. Nobody puts things exactly where the picture has them, so something only counts as missing if it isn't on the whole head either, wherever that was drawn. */ wide?: [number, number, number, number]; who?: string;
  /** What is true there when it is drawn, and when it isn't. */ has: string; lacks: string; tip: string;
};
const grey = (who: string) => ({ has: `${who} has grey pencil strokes that fill part of it`, lacks: `${who} is only an outline, white inside` });
/**
 * "Shade the right side" is one instruction, and a look at the whole page says yes as soon as most of it is done. On 29 December a thumb without any grey was called finished that way.
 * So each place is held next to the same place in the picture, one by one. It is mentioned once, and the step can still be done. Only steps that were tried on photos of real pages belong here.
 */
export type Places = { about: Remark["about"]; /** The step is not done without them. */ must?: true; /** How sure it has to be that a place is empty, if not as sure as everywhere else. */ limit?: number; /** The drawing is made of things that stand apart from each other. */ apart?: true; /** What to say when more than one place is empty. It is said once, so it names them all. */ several?: (who: string[]) => string; spots: Spot[] };
/** Three heads on one page. The question whether each face has a nose and a mouth was answered with yes when two of them did. So each face is looked at by itself. */
const HEADS = [["The head at the top left", [0.03, 0.13, 0.3, 0.4], [0, 0, 0.32, 0.47]], ["The head at the top right", [0.84, 0.1, 1, 0.37], [0.64, 0, 1, 0.47]], ["The big head at the bottom", [0.46, 0.5, 0.7, 0.86], [0.21, 0.35, 0.72, 1]]] as const;
export const SPOTS: Record<string, Places> = {
  // Finished faces gave 0.37 at most, on three made-up hands and two other layouts, and a face without them 0.64 and more.
  "heads-4": { about: "unfinished", must: true, limit: 0.6, apart: true, several: (who) => `${who.map((w, i) => (i ? w.replace("The", "the") : w)).join(" and ")} are still not finished. Give each a small wedge for the nose, and a short mouth line.`, spots: HEADS.map(([who, box, wide]) => ({ who, box: [...box], wide: [...wide], has: "a nose and a short mouth line below it are both drawn", lacks: "the nose or the mouth line is not drawn yet", tip: `${who} is still not finished. Give it a small wedge for the nose, and a short mouth line.` })) },
  "hand-5": { about: "shading", spots: [
    { box: [0, 0.3, 0.38, 0.62], ...grey("the thumb"), tip: "Your thumb is still white. Add a few grey strokes down its right side." },
    { box: [0.2, 0.05, 0.5, 0.42], ...grey("the finger on the left"), tip: "Your first finger, next to the thumb, is still white. Add a few grey strokes down its right side." },
    { box: [0.4, 0, 0.66, 0.4], ...grey("the longest finger"), tip: "Your middle finger is still white. Add a few grey strokes down its right side." },
    { box: [0.72, 0.18, 1, 0.55], ...grey("the little finger on the right"), tip: "Your little finger is still white. Add a few grey strokes down its right side." },
    { box: [0.3, 0.4, 0.95, 0.8], ...grey("the palm"), tip: "Your palm is still white. Add some grey strokes down its right side." },
  ] },
};
