import { CALL } from "../lib/prices.ts";
import type { Pt } from "./page.ts";
/** What a drawing needs before it can run live. Add one here, and record its sentences with `npm run voices`. */
/** `find` is what the model points to in the photo. `area` is what we cut out around it: left, top, right and bottom, where 0 to 1 is the thing itself. */
export type Near = { part: number; find: string; area: [number, number, number, number]; look: string };
export type Live = {
  /** What is where, for each step, written by a person. It is the only place a model learns left and right from. */
  where: string[];
  /** What each step adds, part by part, written by a person. The vision model answers for each one, and our code decides what that means. */
  parts: string[][];
  /** Steps whose last part is in the picture but not in the spoken words, counted from 0. The page is never checked for it, or it would hold back someone who did all they were told. */
  unasked?: number[];
  /** The previous drawing can already pass both models. Never infer these steps from elapsed time. */
  requireChange?: number[];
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
const LINES = "The page has four rows, one under the other. The slanted lines are at the top, then the S curves, then the circles, and the ovals are at the bottom.";
const SHAPES = "The page has four shapes in two rows. The box is at the upper left, and the cylinder is beside it. The cone is under the box, and the pyramid is beside the cone.";
const HORIZON = "One long line runs across the page, a little above the middle, with a dot halfway along it. Two squares sit under the line, one on the left and one on the right. The third sits above the line, right over the dot.";
const SHADES = "There is one row of four boxes across the page. The first box, on the left, stays white, and the last one, on the right, is the darkest.";
const BOX = "The box is seen from a corner. The flat diamond at the top is its lid. Under it are two sides, one on the left and one on the right, and they meet in the middle. A light plus under the lid is only a helper line. The light comes from the upper left.";
const BALL = "The ball is one big circle, a little to the left of the middle of the page. A light plus inside it is only a helper line. The light comes from the upper left, so the lower right is dark and the shadow falls on the table to the right.";
export const LIVE: Record<string, Live> = {
  lines: {
    know: "This is a warm-up, so nothing has to look exact. Any size is fine, and any number in a row. The picture has ten slanted lines, six S curves, five circles and five ovals. Each line is one quick stroke, and you never go back over it. A smooth line comes from moving the whole arm from the elbow, not only the fingers. Wobbly lines are normal at first, and they get smoother after a row or two. Going faster helps. A line that went wrong can stay, so just draw the next one. You'll meet all four again: the slanted lines in shading, the curves in hair and grass, the circles and ovals in anything round. A row of each before a sketch is a good habit.",
    where: [`${LINES} Leave room under the first row for the other three.`, `${LINES} The S curves sit right under the slanted lines.`, `${LINES} The circles sit under the S curves, with a small gap between them.`, `${LINES} The ovals are the last row, and they all lean to the right.`],
    parts: [["a row of slanted lines, side by side"], ["a row of S-shaped curves"], ["a row of round circles"], ["a row of tilted ovals, which are flatter than the circles above them"]],
    loose: [],
  },
  shapes: {
    know: "Any size is fine, and all four are about the same height. There is no shading here, only lines. The diamond on top of the box is a bit less than half as tall as it is wide, and the three lines down are about the same length. The oval on the cylinder is about a third as tall as it is wide. A rounder oval looks as if you see it from higher up, and that's fine too. The curve at the bottom bends the same way as the front of the oval, and that's what makes it look round. The cone has the same kind of curve. The middle line of the pyramid is a little off centre, so one side looks wider than the other. The edges at the back are hidden, so you don't draw them. If something looks bent, check that the lines that go down go straight down. A line that went wrong can stay: draw a new one beside it and rub the old one out later. A cup is a cylinder, a party hat is a cone and a book is a flat box, so looking for these shapes first makes anything easier to start.",
    where: [`${SHAPES} Keep the box in that corner, so there is room for the other three.`, `${SHAPES} The cylinder stands to the right of the box and is about as tall.`, `${SHAPES} The cone's point is at the top, and its curved bottom is about as wide as the box.`, `${SHAPES} The pyramid's point is at the top. Its middle line comes down lowest, a little to the left of the centre.`],
    parts: [["a flat diamond shape at the upper left, the lid of a box", "the sides of the box under the lid, closed at the bottom"], ["an oval to the right of the box, the top of a cylinder", "the two straight sides of the cylinder under the oval, closed by a curve at the bottom"], ["two slanted lines under the box that meet in one point at the top, the sides of a cone", "a curved line that closes the bottom of the cone"], ["straight lines to the right of the cone that come down from one point at the top, the edges of a pyramid", "straight lines that close the bottom of the pyramid"]],
    loose: [],
  },
  perspective: {
    know: "The long line is called the horizon, and it is as high as your eyes. The dot is called the vanishing point. Edges that go away from you all head for that dot. Edges that run across or straight up stay just as they are. This is called one-point perspective. Boxes under the line show their top, because you look down on them, and the one above it shows its underside, because you look up at it. The left box shows its right side, and the right box shows its left side. Each lower square gets three lines to the dot, and the top one gets two. A line that would run across the square is hidden behind it, so you leave it out. The squares are about a fifth as wide as the page, and any size is fine. How deep the boxes get is up to you. In the picture, the back edges are a bit less than halfway to the dot. A ruler is fine. If a box looks bent, check that its lines really point at the dot. The light lines can be rubbed out at the end. Roads, train tracks and rooms work the same way.",
    where: [`${HORIZON} For now, only draw the line and the dot, and leave room above and below.`, `${HORIZON} The two lower squares sit well under the line, near the edges of the page.`, `${HORIZON} Each lower square gets three light lines to the dot: from its two top corners, and from the bottom corner nearest the middle of the page. A little way along, one level line and one upright line close the box.`, `${HORIZON} The top square gets two light lines to the dot, from its bottom corners. One level line between them, under the square, closes the box.`],
    parts: [["one long straight line across the page, from side to side", "a dark dot on that line, about halfway along it"], ["a square under the long line, on the left", "a square under the long line, on the right", "a square above the long line, in the middle"], ["straight lines from the corners of the lower square on the left to the dot, which make it a box", "straight lines from the corners of the lower square on the right to the dot, which make it a box"], ["straight lines from the bottom corners of the top square to the dot, which make it a box"]],
    loose: [],
  },
  shades: {
    know: "Any size is fine, and boxes as big as a matchbox are easy to fill. The boxes don't have to be the same size. The darkest box comes first, because then you know how far your pencil can go. Two or three layers get darker than one hard push, and they don't scratch the paper. A soft pencil such as a 4B gets nearly black. An HB stops at a dark grey, and that's fine. An H pencil stays pale however hard you press. A mechanical pencil works too, with many thin lines close together. The two middle boxes should look clearly different from each other. In the long strip, the trick is to change how hard you press very slowly. Shading that got too dark can be dabbed lighter with an eraser.",
    where: [`${SHADES} Leave some room under it for a long strip.`, `${SHADES} Only the box on the right gets filled now.`, `${SHADES} The second box gets the light grey, and the third one the darker grey.`, `${SHADES} The long strip goes under the boxes and is as wide as all four. It's white at the left end and darkest at the right end.`],
    parts: [["a long box or rectangle", "lines that split the long box into smaller boxes"], ["the box at the right end, filled in very dark with pencil"], ["pencil shading in the second box from the left", "pencil shading in the third box from the left"], ["a long shaded strip under the row of boxes"]],
    loose: [1, 2, 3],
  },
  box: {
    know: "Any size is fine, as long as there is room for a shadow on the right. The light plus sets the size: its four ends become the corners of the top. Drawing the top without it is fine too. The diamond on top is about half as tall as it is wide. The three lines down are about the same length, and the middle one starts lowest. If it looks bent, check that those three lines go straight down. Each side gets one even shade: the top is white, the left side is light grey, and the right side is dark. Nothing gets blended here, because a box has flat sides. It's the jump between the shades that makes it look solid. The shadow is about as long as half the box. A line that went wrong can stay: draw a new one beside it and rub the old one out later. Shading that got too dark can be dabbed lighter with an eraser.",
    where: [`${BOX} The three lines go down from the left corner, the front corner and the right corner of the diamond.`, `${BOX} The light grey goes on the left side only. The top stays white.`, `${BOX} The dark shade goes on the right side only.`, `${BOX} The shadow lies on the table at the right, and starts at the bottom edge of the right side.`],
    parts: [["a flat diamond shape at the top, the lid of the box", "the sides of the box under the lid, closed at the bottom"], ["light pencil shading on the left side of the box"], ["pencil shading on the right side of the box, darker than the left side"], ["a pencil shadow on the table, to the right of the box"]],
    loose: [1, 2, 3],
  },
  ball: {
    know: "Any size is fine, as long as there is room for a shadow on the right. The light plus sets the size: it is as tall as it is wide, and the circle goes through its four ends. Drawing the circle without it is fine too. The first grey is shaped like a thick moon and covers about a third of the ball. What makes it look round is going slowly from dark at the lower right to light at the upper left. The bright spot is at the upper left, about halfway between the middle and the edge, and it stays empty paper. The very edge at the lower right can be a little lighter, because the table throws some light back. The shadow on the table is flat and wide, darkest right under the ball, and it fades to the right. A circle that came out bumpy is fine, because the shading hides it. Shading that got too dark can be dabbed lighter with an eraser. Apples, oranges and faces are shaded the same way.",
    where: [`${BALL} Leave empty paper at the right for the shadow.`, `${BALL} The grey follows the edge of the ball at the lower right, like a moon. The upper left stays white.`, `${BALL} It's darkest at the lower right and gets lighter towards the upper left. The white spot is at the upper left.`, `${BALL} The shadow lies flat on the table. It starts right under the ball and runs to the right.`],
    parts: [["one big circle"], ["pencil shading along the lower right of the ball"], ["soft pencil shading across most of the ball, not only at its lower right"], ["a pencil shadow on the table, to the right of the ball", "a very dark line right under the ball, where it touches the table"]],
    loose: [1, 2, 3],
  },
  heads: {
    know: "Any size is fine, as long as there is room under each circle for a jaw. The big circle is about one and a half times as wide as the small ones. The bottom of the nose is halfway between the brow and the chin. The mouth sits closer to the nose than to the chin. The chin is short and flat, about a third as wide as the jaw. The front head is narrower than its circle, because the sides are sliced flat. The ear starts near the brow and ends near the bottom of the nose. The light comes from the upper right, so the front of each face stays white and the side is grey. It is darkest under the jaw and under the brow. These heads have no hair and no real eyes on purpose, so it is easier to see how a head turns. Hair and eyes can be added later. The light lines from the first steps can stay, they look good in a sketch.",
    where: ["There are three heads on the page. The one at the upper left looks straight at you. The one at the upper right is seen from the side, and looks to the right. The biggest one, low in the middle, is turned a little. For now there are only three light circles.", "There are three heads on the page. The one at the upper left looks straight at you. The one at the upper right is seen from the side, and looks to the right. The biggest one, low in the middle, is turned a little. The line across sits where the brows will be. The line down shows where the nose will be.", "There are three heads on the page. The one at the upper left looks straight at you. The one at the upper right is seen from the side, and looks to the right. The biggest one, low in the middle, is turned a little. Each jaw hangs under its circle and ends in a chin.", "There are three heads on the page. The one at the upper left looks straight at you. The one at the upper right is seen from the side, and looks to the right. The biggest one, low in the middle, is turned a little. The side of each head is flat, with the ear low on it. The nose is a wedge under the brow line, and the mouth is a short line under the nose.", "There are three heads on the page. The one at the upper left looks straight at you. The one at the upper right is seen from the side, and looks to the right. The biggest one, low in the middle, is turned a little. The light comes from the upper right, so the grey is on the flat sides. It is nearly black under the jaws and under the brows."],
    parts: [["three round circles: two at the top of the page and one below them"], ["a curved line across each circle, where the brows will be", "at least one circle has a line going down its face, from top to bottom"], ["a jaw under each circle that comes down to a chin", "two lines under each jaw for the neck"], ["a flat oval or straight-edged side on the heads, with a small ear", "a wedge for the nose and a short line for the mouth on each face"], ["a firm outline around the heads, darker than the light lines inside them", "grey strokes on the side of the heads and under the jaws"]],
    loose: [4],
  },
  hand: {
    requireChange: [3],
    know: "Any size is fine, but leave room above the palm: the middle finger is almost as long as the palm is tall. The middle finger is the longest. The index finger ends higher than the ring finger, because the ring finger bends towards you and stands a bit in front of the middle one. The little finger is about two thirds as long as the middle one, and leans out to the right. Each finger has three parts, with two folds between them. The thumb starts low, near the wrist, and its tip ends just above the top edge of the palm. The wrist is about two thirds as wide as the palm. The light comes from the upper left, so the dark sits on the right side of each finger. It is darkest between the ring finger and its neighbours. Most of the palm stays white. Looking at your own hand helps: hold it up in the same pose. If a finger went wrong, draw the new line beside it. The light lines from the first steps can stay.",
    where: ["It is a left hand with the palm facing you. The fingers point up, the thumb is on the left and the wrist is at the bottom. The light comes from the upper left, so the right side is darker.", "It is a left hand with the palm facing you. The fingers point up, the thumb is on the left and the wrist is at the bottom. The light comes from the upper left, so the right side is darker.", "It is a left hand with the palm facing you. The fingers point up, the thumb is on the left and the wrist is at the bottom. The light comes from the upper left, so the right side is darker.", "It is a left hand with the palm facing you. The fingers point up, the thumb is on the left and the wrist is at the bottom. The light comes from the upper left, so the right side is darker.", "It is a left hand with the palm facing you. The fingers point up, the thumb is on the left and the wrist is at the bottom. The light comes from the upper left, so the right side is darker."],
    parts: [["a box-like shape for the palm, a bit wider at the top", "two short lines under the palm for the wrist"], ["four long tubes on top of the palm, for the fingers", "two short lines across each finger, for the joints"], ["the whole thumb on the left side of the palm, starting low: a closed shape with both of its sides and a rounded tip"], ["a dark outline around the four fingers", "an outline around the thumb and down both sides of the palm to the wrist"], ["short creases at the finger joints and big curved lines in the palm", "grey strokes on the right side of the hand"]],
    loose: [4],
  },
  body: {
    know: "Keep the head small, about a tenth as tall as the page, so there is room for the body. Start near the top of the page and leave room at the bottom for the foot. From the raised hand down to the toes, the dancer is about nine heads tall. The base of the neck sits right above the standing foot, and that keeps the balance. The ribs and the hips tilt opposite ways: the ribs go up to the right, the hips go down to the right. The lifted knee is almost as high as the hips. The upper and the lower leg are nearly the same length, and so are the two halves of an arm. A hand is a bit shorter than the forearm. The figure is a little less wide than it is tall. The light comes from the upper left, so the right side is darker. Hands, feet and face can stay very simple. If the dancer looks stiff, bend the long curve more. The light lines from the first steps can stay, they look good in a sketch.",
    where: ["The dancer stands on one leg in the middle of the page. The head is near the top, and the standing foot is at the bottom. The light comes from the upper left, so the right side is darker.", "The dancer stands on one leg in the middle of the page. The head is near the top, and the standing foot is at the bottom. The light comes from the upper left, so the right side is darker.", "The dancer stands on one leg in the middle of the page. The head is near the top, and the standing foot is at the bottom. The light comes from the upper left, so the right side is darker.", "The dancer stands on one leg in the middle of the page. The head is near the top, and the standing foot is at the bottom. The light comes from the upper left, so the right side is darker.", "The dancer stands on one leg in the middle of the page. The head is near the top, and the standing foot is at the bottom. The light comes from the upper left, so the right side is darker."],
    parts: [["a small oval near the top for the head", "one long curve from the top of the page down to the foot"], ["a block shape for the ribs, under the head", "a smaller tilted block for the hips, below the ribs"], ["two arms as thin tubes with small circles at the shoulders and elbows", "two legs as thin tubes with small circles at the knees"], ["an outline around the upper body and both arms", "an outline around both legs and the feet"], ["grey strokes along one side of the body", "a small shadow on the floor under the standing foot"]],
    loose: [4],
  },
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
    requireChange: [3],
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
    requireChange: [4, 5],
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
    unasked: [4],
    loose: [3, 4, 5],
  },
};
export type Lines = { all: Pt[][]; add: Pt[][] }[];
/** How many times the model is asked for one check of this step: once, or once more to find a small part and once more to look at it. */
export const looks = (lesson: unknown, step: unknown) => (typeof lesson === "string" && Object.hasOwn(LIVE, lesson) && LIVE[lesson].near?.[Number(step)] ? 3 : 1);
/** The parts of a step that have to be on the page before it is finished. */
export const needed = (lesson: string, step: number) => { const { parts, unasked } = LIVE[lesson]; return unasked?.includes(step) ? parts[step].slice(0, -1) : parts[step]; };
/** How many questions one photo asks the vision model, and what they cost. Noticing something takes one more. Making sure of it takes two: is it so on their page, and is it so in the picture they follow. Whether something has changed takes one. */
export const asking = (lesson: unknown, step: unknown, more: { notice?: unknown; sure?: unknown; open?: unknown; before?: unknown } = {}) => {
  const n = looks(lesson, step), notice = more.notice !== true ? 0 : lesson === "box" && Number(step) === 0 ? /* and one more, to measure its lines */ 2 : 1, sure = (notice && more.sure === true ? 2 : 0) + (more.open ? 1 : 0);
  // Reserve another image's worth of tokens for a before/after comparison in the same call.
  const images = more.open && more.before ? 1 : 0;
  return { calls: n + notice + sure, extra: notice + sure, rupees: n * CALL.step + notice * CALL.notice + (sure + images) * CALL.sure };
};
