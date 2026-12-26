import type { Pt } from "./page.ts";
/** What a drawing needs before it can run live. Add one here, and record its sentences with `npm run voices`. */
export type Live = {
  /** What is where, for each step, written by a person. It is the only place a model learns left and right from. */
  where: string[];
  /** Steps of shading and small marks, counted from 0. Lines cannot be compared there. */
  loose: number[];
};
const FISH = "The two curves cross left of the middle. The tail is left of that crossing. The nose is on the right. The eye goes at the upper right, just behind the nose.";
export const LIVE: Record<string, Live> = {
  fish: {
    where: [
      FISH,
      `${FISH} The line that closes the tail goes at the far left. The mouth is on the right, just under the nose. The gill curve is on the right, just left of the eye.`,
      `${FISH} There are five fins. The biggest is the spiky one, on top, a little right of the middle. Three are small: one on top near the tail, one below near the tail, and one below a little right of the middle. The last is the side fin, on the body, just left of the gill curve.`,
      `${FISH} The scales go on the upper half of the body, between the tail and the gill curve. The dark top fin is a little right of the middle. The mouth is on the right, under the eye.`,
    ],
    loose: [3],
  },
};
export type Lines = { all: Pt[][]; add: Pt[][] }[];
