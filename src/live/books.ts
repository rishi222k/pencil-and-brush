import type { Pt } from "./page.ts";
/** What a drawing needs before it can run live. Add one here, and record its sentences with `npm run voices`. */
/** `find` is what the model points to in the photo. `area` is what we cut out around it: left, top, right and bottom, where 0 to 1 is the thing itself. */
export type Near = { part: number; find: string; area: [number, number, number, number]; look: string };
export type Live = {
  /** What is where, for each step, written by a person. It is the only place a model learns left and right from. */
  where: string[];
  /** What each step adds, part by part, written by a person. The vision model answers for each one, and our code decides what that means. */
  parts: string[][];
  /** A part too small to see in a photo of the whole page. The step it is in, counted from 0, and where to look closer before saying anything about it. */
  near?: Record<number, Near>;
  /** What a person would need to know to answer the usual questions: how big, how long, what if it goes wrong. Measured on the picture, or common to drawing lessons. */
  know?: string;
  /** Steps of shading and small marks, counted from 0. Lines cannot be compared there. */
  loose: number[];
  /** True once public/lines/<id>.json holds its lines, traced. Then the device can follow each line as it is drawn. */
  lines?: true;
};
const PEAR = "The pear stands upright. Its wide round bottom is low on the page, and its narrow neck and the stem are at the top. The light comes from the upper left, so the right side is dark and the shadow falls on the table to the right.";
const FEATHER = "The bare stem starts at the lower left. The feather curves up to its tip at the upper right. The middle line runs through it from end to end. One side of it is at the upper left, the other at the lower right.";
const EYE = "The inner corner, by the nose, is on the left and sits a little lower. The outer corner is on the right. The big circle is in the middle, with the small dark circle in its centre. The light comes from the upper left.";
const SHELL = "The pointed tip is at the upper left. The big round body is in the middle, a little to the left. The opening is at the lower right. The light comes from the upper left, so the shadow falls on the table at the lower right.";
export const LIVE: Record<string, Live> = {
  pear: {
    know: "Any size is fine, as long as there is room for a shadow on the right. The small circle is about half as wide as the big one. The whole pear is about a third taller than it is wide. The stem is short, less than half the height of the small circle, and leans a little to the right. The shadow on the table is about as long as half the pear. What makes it look round is going slowly from dark on the right to light on the left. The white spot is on the left side of the wide part, a little above its middle. A line that went wrong can stay: draw a new one beside it and rub the old one out later. Shading that got too dark can be dabbed lighter with an eraser. A pear never has to be even, because real ones never are.",
    where: [
      `${PEAR} The big circle is low, and the smaller circle sits on top of it, a little to the right, and overlaps it.`,
      `${PEAR} The outline goes around both circles and dips in on both sides, where the circles meet. The stem comes out of the top.`,
      `${PEAR} The grey goes down the whole right side and curves round under the pear. A second patch of grey goes on the table at the right. The left side stays white.`,
      `${PEAR} It is darkest on the right and gets lighter towards the left. The white spot is on the left side of the wide part.`,
      `${PEAR} The darkest places are the table right under the pear, the lower right side of the pear, and the stem.`,
    ],
    parts: [
      ["one big circle", "a smaller circle on top of the big one, overlapping it"],
      ["one outline around the pear, wide at the bottom and narrow at the top", "a short stem at the top"],
      ["pencil shading down the right side of the pear", "a pencil shadow on the table, to the right of the pear"],
      ["soft pencil shading across most of the pear, not only on its right side"],
      ["a very dark shadow right under the pear, where it touches the table", "a dark, filled-in stem"],
    ],
    loose: [2, 3, 4],
  },
  feather: {
    know: "Any size is fine. A long one is easier, because the strokes get more room. The leaf shape is about three times as long as it is wide, and a bit wider on the upper left side. About the bottom quarter of the line stays bare. Two or three gaps on each side are plenty. The strokes slant up towards the tip and never go straight out to the side. There are four dark bands and a dark tip. The stroke that presses at the start and lifts off at the end is the one that draws hair, fur, grass and lashes too. A stroke that went wrong disappears under the next ones. A line can be rubbed out later. No two feathers look the same, so yours doesn't have to match the picture.",
    where: [
      `${FEATHER} The leaf shape goes around the upper three quarters of the line. The lower quarter stays bare.`,
      `${FEATHER} The gaps start at the edge and slant down towards the middle line. There are three at the upper left and two at the lower right. The middle line is now a thin stem, two lines close together.`,
      `${FEATHER} Every stroke starts at the middle line and slants up and out to the edge.`,
      `${FEATHER} The second layer stays close to the middle line, on both sides of it. The edges stay lighter.`,
      `${FEATHER} The bands go across the feather, with lighter space between them. The dark tip is at the upper right. The fluff is at the bottom of the leaf shape, where the bare stem begins.`,
    ],
    parts: [
      ["one long curved line", "a long narrow leaf shape around the upper part of that line"],
      ["the outline of the feather", "a few thin gaps or notches cut into that outline"],
      ["the upper left half of the feather filled with thin strokes, not left empty", "the lower right half of the feather filled with thin strokes too, not left empty white"],
      ["darker pencil strokes close to the middle line of the feather"],
      ["dark bands across the feather", "a dark tip at the upper right end", "loose wispy lines at the bottom of the feather, around the stem"],
    ],
    loose: [2, 3, 4],
  },
  eye: {
    know: "Any size is fine, and bigger is easier. The eye is about two and a half times as wide as it is tall. The big circle is about two fifths as wide as the eye, and the small circle is a bit less than half as wide as the big one. The top of the big circle is always hidden by the upper lid. If the whole circle shows, the eye looks surprised. The fold runs just above the lid. The white window is a reflection, and it stays empty paper to the end. The white of the eye is never pure white, because it is a ball in the shade of the lid. Lashes are quick strokes that start at the lid, press and lift off. They come in little groups and never stand straight like a comb. A line that went wrong can be rubbed out later. Shading that got too dark can be dabbed lighter with an eraser.",
    where: [
      `${EYE} The two light lines cross in the middle. The lemon shape goes from the left end to the right end, and its top is higher than its bottom is low.`,
      `${EYE} The top of the big circle goes under the upper lid, and its bottom touches the lower lid. The tiny window sits at the upper left of the small circle and overlaps it a little.`,
      `${EYE} The fold is above the upper lid and follows its curve. The thin rim is just under the lower lid. The outline of the eye is drawn again, and a small curve closes the inner corner.`,
      `${EYE} The grey goes in the left and right corners of the eye and along the top, under the upper lid. The part next to the big circle stays nearly white.`,
      `${EYE} The darkest part is the small circle. The thin lines run from it out to the edge of the big circle. The window at the upper left stays white.`,
      `${EYE} The skin is darkest along the fold above the eye and near the inner corner on the left. The lid itself, between the fold and the lashes, stays lighter.`,
      `${EYE} The upper lashes start at the upper lid and curve up. Near the inner corner they lean left, in the middle they stand up, and near the outer corner they lean right. The lower lashes are short and start at the thin rim below.`,
    ],
    parts: [
      ["a light line across and a light line down, crossing in the middle", "a wide lemon or almond shape, pointed at both ends"],
      ["a big circle in the middle of the eye", "a small circle inside the big one", "a tiny window or square shape near the small circle"],
      ["an arched line over the whole eye, like a low eyebrow"] /* the rim below is too thin for the model to see, so we ask for it and never judge it */,
      ["light pencil shading in the corners of the white of the eye", "pencil shading along the top of the eye, just under the upper lid"],
      ["a very dark, filled-in small circle in the centre of the eye", "thin lines or shading in the ring around that dark circle"],
      ["pencil shading on the skin around the eye", "darker shading along the fold above the eye"],
      ["lashes along the upper lid", "short lashes under the eye"],
    ],
    near: { 6: { part: 1, find: "the opening of the eye, from its left corner to its right corner and from the upper lid to the lower lid, without the shading around it", area: [-0.08, 0.45, 1.08, 1.55],
      look: "This is a close photo of the lower lid of an eye, drawn in pencil. Look just below the pale rim of the lid. Lower lashes are a row of separate short dark ticks that start at the rim and point down. Shading there is soft and has no separate ticks. Say \"there\" if you can see several separate ticks, \"started\" if only one or two, \"not_there\" if there is only shading or bare paper." } },
    loose: [3, 4, 5, 6],
  },
  shell: {
    know: "Any size is fine, as long as there is room for a shadow at the lower right. The big oval is about as wide as it is tall. The small oval, which is the opening, is clearly smaller than the big one, about two thirds of its width. The tip is not far above the big oval, about a third of its height. There are about five rings between the tip and the body. What makes it look round is going slowly darker towards the lower right and leaving the upper left bright. A line that went wrong can stay: draw a new one beside it and rub the old one out later. Shading that got too dark can be dabbed lighter with an eraser. A shell never has to match the picture exactly, because no two real shells do.",
    where: [
      `${SHELL} The light line down the middle of the cone is only a guide.`,
      `${SHELL} The slanted lines cross the pointed top, between the tip and the body. The thin rim goes all around the opening.`,
      `${SHELL} The ribs run down the big round body, from the seam at the top to the bottom. They bend outward with the shape.`,
      `${SHELL} The grey goes on the lower right of the body, inside the opening, and on the table at the lower right. The upper left of the body stays white.`,
      `${SHELL} The brightest part is the upper left of the body. It gets darker towards the lower right.`,
      `${SHELL} The darkest places are deep inside the opening, the seams between the rings, and the table right under the shell.`,
    ],
    parts: [
      ["one big oval for the body of the shell", "a pointed cone shape going up to a tip at the upper left", "a second oval at the lower right, for the opening"],
      ["the outline of the shell, with a pointed tip at the upper left", "a pointed top made of rings stacked on each other, smaller towards the tip", "the opening at the lower right, with a thin rim"],
      ["curved lines running down the big round body"],
      ["pencil shading on the lower right side of the big round body", "pencil shading inside the opening", "a pencil shadow on the table, to the lower right of the shell"],
      ["shading on the big round body that goes softly from light to dark", "shading on the smaller rings near the tip"],
      ["the inside of the opening almost black", "dark lines between the rings", "an almost black shadow on the table, right where the shell touches it"],
    ],
    loose: [3, 4, 5],
  },
};
export type Lines = { all: Pt[][]; add: Pt[][] }[];
/** How many times the model is asked for one check of this step: once, or once more to find a small part and once more to look at it. */
export const looks = (lesson: unknown, step: unknown) => (typeof lesson === "string" && Object.hasOwn(LIVE, lesson) && LIVE[lesson].near?.[Number(step)] ? 3 : 1);
/** What a teacher would notice takes three more: one to see it, one to doubt it, and one to see whether the picture they follow has the same. Whether something has changed takes one. */
export const extra = (coach: boolean, open: boolean) => (coach ? 3 : 0) + (open ? 1 : 0);
