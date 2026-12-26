import type { Pt } from "./page.ts";
/** What a drawing needs before it can run live. Add one here, and record its sentences with `npm run voices`. */
export type Live = {
  /** What is where, for each step, written by a person. It is the only place a model learns left and right from. */
  where: string[];
  /** What each step adds, part by part, written by a person. The vision model answers for each one, and our code decides what that means. */
  parts: string[][];
  /** What a person would need to know to answer the usual questions: how big, how long, what if it goes wrong. Measured on the picture, or common to drawing lessons. */
  know?: string;
  /** Steps of shading and small marks, counted from 0. Lines cannot be compared there. */
  loose: number[];
  /** Steps where GPT-Live may watch too, on our own computers. It is paid by the second, so only where it has earned it. */
  second?: number[];
};
const SHELL = "The pointed tip is at the upper left. The big round body is in the middle, a little to the left. The opening is at the lower right. The light comes from the upper left, so the shadow falls on the table at the lower right.";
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
    second: [3],
  },
  shell: {
    know: "Any size is fine, as long as there is room for a shadow at the lower right. The big oval is about as wide as it is tall. The small oval, which is the opening, is clearly smaller than the big one, a bit more than half its width. The tip is not far above the big oval, about a third of its height. There are about five rings between the tip and the body. What makes it look round is going slowly darker towards the lower right and leaving the upper left bright. A line that went wrong can stay: draw a new one beside it and rub the old one out later. Shading that got too dark can be dabbed lighter with an eraser. A shell never has to match the picture exactly, because no two real shells do.",
    where: [
      SHELL,
      `${SHELL} The slanted lines cross the pointed top, between the tip and the body. The thin rim goes all around the opening.`,
      `${SHELL} The ribs run down the big round body, from the seam at the top to the bottom. They bend outward with the shape.`,
      `${SHELL} The grey goes on the lower right of the body, inside the opening, and on the table at the lower right. The upper left of the body stays white.`,
      `${SHELL} The brightest part is the upper left of the body. It gets darker towards the lower right.`,
      `${SHELL} The darkest places are deep inside the opening, the seams between the rings, and the table right under the shell.`,
    ],
    parts: [
      ["one big oval for the body of the shell", "a pointed cone shape going up to a tip at the upper left", "a second oval at the lower right, for the opening"],
      ["the outline of the shell, with a pointed tip at the upper left", "slanted lines across the pointed top that split it into rings", "the opening at the lower right, with a thin rim"],
      ["curved lines running down the big round body"],
      ["pencil shading on the lower right side of the big round body", "pencil shading inside the opening", "a pencil shadow on the table, to the lower right of the shell"],
      ["shading on the big round body that goes softly from light to dark", "shading on the smaller rings near the tip"],
      ["a very dark, almost black inside of the opening", "a very dark shadow right where the shell touches the table"],
    ],
    loose: [3, 4, 5],
  },
};
export type Lines = { all: Pt[][]; add: Pt[][] }[];
