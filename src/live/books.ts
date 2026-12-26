import type { Pt } from "./page.ts";
/** What a drawing needs before it can run live. Add one here, and record its sentences with `npm run voices`. */
export type Live = {
  /** What is where, for each step, written by a person. It is the only place a model learns left and right from. */
  where: string[];
  /** What each step adds, part by part, written by a person. The vision model answers for each one, and our code decides what that means. */
  parts: string[][];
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
    parts: [
      ["the long upper curve of the body", "the long lower curve of the body", "the two curves crossing near the tail", "the eye, up near the nose"],
      ["a line that closes the tail", "a mouth at the front of the face", "a curved gill line behind the eye"],
      ["the big spiky fin on top of the back", "the small fin on top near the tail", "the small fin underneath near the tail", "the small fin under the belly", "the side fin on the body"],
      ["small curved scale marks on the body", "pencil pressed harder on the top fin", "pencil pressed harder around the mouth"],
    ],
    loose: [3],
  },
};
export type Lines = { all: Pt[][]; add: Pt[][] }[];
