/**
 * What the app can say about a finished drawing. The vision model only answers yes, partly or no to a few plain questions about the page.
 * Our code then says what works and what needs work, from sentences written by a person: honest about the page, and never a verdict on the person.
 * The questions are in the order that helps a drawing most.
 */
import { SHAPE, SHAPE_LINES } from "./shape.ts";
export type Point = { /** What the model looks for on the page. */ ask: string; /** It is there. Empty when only a missing part is worth a word. */ good: string; /** It isn't there, or only weakly: what we see, and then what to do about it. */ next: string };
export const ABSENT = "Some parts aren't drawn yet. You can go back a step and add them.";
/** `more` is for a page where everything is already there. */
export const AFTER: Record<string, { points: Point[]; more: string }> = {
  lines: { more: "Next time, try the same page a little faster.", points: [
    { ask: "the slanted lines in the top row all lean about the same way", good: "Your slanted lines all lean the same way.", next: "The slanted lines lean different ways. Look at the last one before you draw the next." },
    { ask: "each line is one long stroke, not many short scratchy pieces", good: "Your lines are smooth, each one in a single stroke.", next: "Some lines are made of short pieces. Go a little faster, in one stroke." },
    { ask: "most of the circles close up and look roughly round", good: "Your circles close up, and they look round.", next: "Some circles are still open. Go a little past the start, so the ends meet." },
    { ask: "the ovals in the bottom row are tilted the same way and about the same size", good: "Your ovals belong together. Same lean, same size.", next: "The ovals lean different ways. Draw two faint lines first, and fit the ovals between them." },
    { ask: "there is a row of S-shaped curves under the slanted lines", good: "", next: ABSENT },
  ] },
  shapes: { more: "Next time, try one of them lying on its side.", points: [
    { ask: "the box at the upper left shows a flat top and two sides", good: "Your box shows its top and two sides, so it looks solid.", next: "The box looks a bit flat. Make its diamond wide and low, so the top shows." },
    { ask: "the bottom of the cylinder is a curve, not a straight line", good: "The bottom of your cylinder is curved, and that makes it round.", next: "The bottom of the cylinder is too straight. Bend it like the front of its oval." },
    { ask: "the two sides of the cone meet in one point at the top", good: "Your cone comes up to one clear point.", next: "The sides of the cone don't meet in one point. Draw both down from the tip." },
    { ask: "the pyramid shows two sides, with an edge between them that comes down from its point", good: "The pyramid shows two sides, so it looks solid.", next: "The pyramid looks flat. Start all three lines at the same point, so both sides show." },
    { ask: "a line closes the bottom of the cone, curved or straight", good: "", next: ABSENT },
  ] },
  perspective: { more: "Next time, move the dot to one side, and watch the boxes turn.", points: [
    { ask: "the light lines from the squares all come together at the dot", good: "Your lines all come together at the dot, so the page looks deep.", next: "Some light lines miss the dot. Start at the dot, and go out to the corner." },
    { ask: "each of the two lower boxes shows a front, a top and a side", good: "The two lower boxes show a front, a top and a side.", next: "The lower boxes don't show all three sides yet. Draw the back lines straight, like the front ones." },
    { ask: "there are three squares, two under the long line and one above it", good: "Two squares below the line and one above it, so each box looks different.", next: "One of the three squares isn't there yet. Two go below the line, and one above it." },
    { ask: "one long line runs across the page and is roughly level", good: "Your long line runs level, and that keeps the whole page steady.", next: "The long line is tilted. Draw it in one go, and look at where it ends." },
  ] },
  shades: { more: "Next time, try six boxes in place of four.", points: [
    { ask: "the last box in the row is very dark, nearly black", good: "The last box is really dark.", next: "The last box could be darker. Add layers until it's nearly black." },
    { ask: "the four boxes are clearly four different shades: white, light grey, darker grey and nearly black", good: "You can tell all four boxes apart straight away.", next: "Two of the shades look almost the same. Leave a bigger jump between the middle boxes." },
    { ask: "there is a long shaded strip under the boxes that changes slowly from light to dark, with no sudden jump", good: "The strip goes from light to dark with no hard step.", next: "The strip jumps from light to dark. Overlap your strokes more, so it changes slowly." },
    { ask: "the second and the third box are both filled with an even grey, with no big gaps of bare paper in them", good: "The grey inside each box is even.", next: "There are gaps in the grey. Keep your strokes closer together, so less paper shows." },
  ] },
  box: { more: "Next time, try a tall box, with the same light.", points: [
    { ask: "it looks like a box seen from a corner, with a top and two sides", good: "The box shows its top and two sides.", next: "The box looks a bit flat. Draw a wide, low diamond, and three lines straight down from it." },
    { ask: "the right side of the box is clearly much darker than the left side, and the top is white", good: "Three clear shades, so it's easy to see where the light is.", next: "The two sides are almost the same grey. Make the right side a lot darker." },
    { ask: "there is a shadow on the table that touches the bottom of the box", good: "The shadow touches the box, so it sits on the table.", next: "The shadow doesn't touch the box. Start it right at the bottom edge." },
    { ask: "the two sides are both filled with pencil shading, and it stops at their edges", good: "Your shading stops neatly at the edges.", next: "The shading runs over the edges. Turn the page, and shade along the edge." },
  ] },
  ball: { more: "Next time, put an orange on the table, and draw that.", points: [
    { ask: "the lower right of the ball is dark, and the grey gets lighter little by little towards the upper left", good: "The shading changes slowly, and that's what makes it round.", next: "The shading jumps from dark to light. Add a middle layer, so it changes slowly." },
    { ask: "there is a dark shadow on the table right under the ball", good: "That dark line under the ball puts it on the table.", next: "The shadow is too light under the ball. Go darker right where it touches the table." },
    { ask: "one small spot at the upper left of the ball is bright white, with grey around it", good: "You kept the bright spot white.", next: "The bright spot is gone. Lift the grey out with an eraser." },
    { ask: "the ball is roughly round", good: "The ball is nicely round.", next: "The ball isn't quite round yet. Turn the page upside down, and the flat bits show up." },
    { ask: "the grey is smooth and even, without scratchy lines or gaps of bare paper in it", good: "The grey is smooth, with hardly any gaps.", next: "The shading looks scratchy. Use light strokes close together, in two or three layers." },
  ] },
  heads: { more: "Next time, try a head that looks up.", points: [
    { ask: "there are three heads, and each one has a jaw and a neck", good: "All three heads have a jaw and a neck, so they feel real.", next: "One of the heads has no jaw yet. Hang it from the circle, down to a chin." },
    { ask: "the three heads clearly look in different directions", good: "Each head looks a different way, and that's the hard part.", next: "The heads all look the same way. Bend the line down the face further to the side." },
    { ask: "at least one head shows a flat side next to the front of the face", good: "The front and the side meet in a clear edge, so the heads look solid.", next: "The heads look like flat circles. Slice the side off, and put the ear on it." },
    { ask: "the outline of the jaw has corners and is not one round curve", good: "The jaw has real corners, and that makes it sharp.", next: "The jaw is a bit round. Use short straight strokes, and turn at the corner." },
    { ask: "there are grey strokes on the side of a head or under a jaw", good: "The grey on the side turns the head away from the light.", next: "The side is still white. A few quick strokes there make the head turn." },
  ] },
  hand: { more: "Next time, draw your own hand holding a cup.", points: [
    { ask: "the hand has four fingers and a thumb", good: "Four fingers and a thumb, all in place.", next: "A finger or the thumb isn't there yet. Look at your own hand, then add it." },
    { ask: "the middle finger is the longest and the little finger is the shortest", good: "The middle finger is the longest, so the hand has a natural shape.", next: "The fingers are all about the same length. Take the middle one higher, and keep the little one low." },
    { ask: "the thumb starts low on the side of the palm, near the wrist, not next to the fingers", good: "The thumb starts low, the way a real one does.", next: "The thumb starts a bit high. Begin it close to the wrist." },
    { ask: "there are lines across the palm or creases on the fingers", good: "The lines in the palm make it look real.", next: "The palm is still empty. Add the big curve around the thumb first." },
  ] },
  body: { more: "Next time, try the same body in a jump.", points: [
    { ask: "one long curve runs through the whole body, and it does not look stiff", good: "One long curve runs through the body, so it really moves.", next: "The body stands a bit stiff. Draw the long curve first, and hang everything on it." },
    { ask: "the figure has two arms and two legs", good: "Both arms and both legs are there.", next: "An arm or a leg isn't there yet. Start it at the joint, with a small circle." },
    { ask: "the head is small compared to the body", good: "The head is small enough, so the body looks tall.", next: "The head is a bit big. Make it smaller, or the legs longer." },
    { ask: "the arms and legs get narrower towards the wrists and ankles", good: "The arms and legs get narrower at the ends, like real ones.", next: "The arms and legs are the same width all along. Narrow them at the wrists and the ankles." },
    { ask: "there is a shadow on the floor under the standing foot", good: "The shadow holds the foot to the floor.", next: "There's no shadow under the foot yet. A few flat strokes will do." },
  ] },
  pear: { more: "Next time, put a real one on the table, and draw that.", points: [
    { ask: "the pear is narrow at the top and wide at the bottom, and dips in at the neck", good: "The shape is there. Narrow at the top, wide at the bottom.", next: "The neck is too wide. Make it a lot narrower." },
    { ask: "the right side of the pear is darker than its left side, and the grey gets lighter little by little in between", good: "The grey fades slowly from right to left, so it looks round.", next: "The shading jumps from dark to light. Add a middle layer, so it changes slowly." },
    { ask: "the table is very dark, nearly black, right under the pear where it touches", good: "The darkest part is right under the pear, so it sits on the table.", next: "The shadow is too light under the pear. Go darker right where it touches the table." },
    { ask: "one small spot on the left side of the pear is bright white, with grey around it", good: "You kept the bright spot white.", next: "The bright spot is gone. Lift the grey out with an eraser." },
    { ask: "the grey is smooth and even, without scratchy lines or gaps of bare paper in it", good: "The grey is smooth, with hardly any gaps.", next: "The shading looks scratchy. Use light strokes close together, in two or three layers." },
  ] },
  feather: { more: "Next time, try one that bends the other way.", points: [
    { ask: "the middle line is one smooth curve", good: "The middle line is one smooth curve, and it carries the whole drawing.", next: "The middle line looks shaky. Draw it in one sweep, and try it in the air first." },
    { ask: "the strokes start at the middle line and slant towards the tip", good: "Your strokes run out from the middle line, like on a real one.", next: "The strokes go straight out. Slant them more towards the tip." },
    { ask: "wide dark stripes cross the feather, with lighter parts between them", good: "The dark bands stand out, and give it a pattern.", next: "The dark bands hardly show. Press harder there, so they stand out." },
    { ask: "the strokes are clearly darker near the middle line than at the outer edge", good: "It's darker near the middle line, so it has some depth.", next: "The middle is too light. Add a second layer close to the middle line." },
    { ask: "the outer edge has a few thin gaps where the feather has split", good: "A few thin gaps in the edge make it look like a real feather.", next: "The edge is very smooth. Cut in two or three thin gaps, where a real feather splits." },
  ] },
  shell: { more: "Next time, try it bigger. There's more room for the small rings.", points: [
    { ask: "the shell has a pointed tip and a wide, round body", good: "It has a clear tip and a big round body.", next: "The body is small next to the tip. Start with a bigger oval." },
    { ask: "the inside of the opening is nearly black, the darkest area of the drawing", good: "The opening is dark, so it looks deep.", next: "The opening is too light. Go nearly black deep inside it." },
    { ask: "the upper left of the body is clearly lighter than its lower right", good: "The upper left stays bright, so it's easy to see where the light is.", next: "Both sides are almost the same grey. Leave more of the upper left white." },
    { ask: "curved lines run down the round body and bend with its shape", good: "Your ribs bend with the body, and that makes it look round.", next: "The ribs are too straight. Bend them more near the sides." },
    { ask: "a few slanted lines cross the pointed top, for the rings, and they sit closer together towards the tip", good: "The rings get closer together towards the tip.", next: "The rings at the top are hard to see. Add three or four, closer together near the tip." },
  ] },
  eye: { more: "Next time, draw the other one beside it.", points: [
    { ask: "the top of the big circle is hidden under the upper lid", good: "The lid covers the top of the big circle, so it looks calm.", next: "The whole big circle shows, so the eye looks surprised. Tuck its top under the lid." },
    { ask: "the pupil, the small circle in the centre, is nearly black", good: "The centre is really dark, so it stands out.", next: "The centre is too light. Add two more layers, until it's nearly black." },
    { ask: "a small patch of clean white paper is left beside the pupil, with grey around it", good: "The little window is clean and white, so the eye shines.", next: "The little window isn't white. Lift the grey out with an eraser." },
    { ask: "the skin around the eye is softly shaded and fades out into the paper", good: "The skin fades out softly into the paper.", next: "The shading on the skin ends suddenly. Fade it out with lighter and lighter strokes." },
    { ask: "there are curved lashes along the upper lid that get thinner at the tip", good: "Your lashes curve, and get thin at the tip.", next: "The lashes are thick at the ends. Flick each one quickly, and lift off." },
  ] },
};
/** How a page looks when a point is not so, in the same order as the points. A second model only says which of the two fits the page better. That catches what the first one got wrong, such as calling a shaded palm empty. */
export const SLIPS: Record<string, string[]> = {
  lines: ["the slanted lines in the top row lean in many different directions", "the lines are made of many short scratchy pieces", "most of the circles are open or far from round", "the ovals in the bottom row lean different ways or have very different sizes", "there is no row of S-shaped curves"],
  shapes: ["the box at the upper left looks flat, without a top", "the bottom of the cylinder is a straight, flat line", "the two sides of the cone miss each other at the top", "the pyramid is one flat triangle, without an edge down its front", "the bottom of the cone is open"],
  perspective: ["many of the light lines from the squares miss the dot or run side by side", "the lower boxes show only a flat front", "one or more of the three squares is missing", "the long line clearly slopes"],
  shades: ["the last box in the row is only grey", "two or more of the four boxes have about the same shade", "there is no shaded strip under the boxes, or it jumps suddenly from light to dark", "the second or the third box has big gaps of bare paper in it, or is empty"],
  box: ["it looks like a flat square, without a top and two sides", "the left and the right side are about the same grey, or both are white", "there is no shadow on the table, or it does not touch the box", "the sides are bare paper, or the shading runs far over the edges"],
  ball: ["the ball is one even grey, or bare paper", "there is no dark shadow on the table under the ball", "there is no bright white spot on the ball, or the whole ball is white", "the ball is clearly squashed or lopsided", "the grey is scratchy, with gaps of bare paper in it"],
  heads: ["one or more of the heads has no jaw or no neck", "the three heads all look the same way", "the heads are flat circles, without a side", "the outline of the jaw is one round curve, or there is no jaw", "the heads are only outlines, without any grey"],
  hand: ["a finger or the thumb is missing", "the fingers all reach about the same height", "the thumb grows out of the upper part of the palm, next to the fingers, or there is no thumb", "the palm is bare paper and the fingers have no lines across them"],
  body: ["the body is stiff and straight", "an arm or a leg is missing", "the head is large compared to the body", "the arms and legs are the same width all along, or only single lines", "there is no shadow on the floor"],
  pear: ["the pear is about as wide at the top as at the bottom, without a neck", "the pear is one even grey, or bare paper", "there is no dark shadow under the pear", "there is no bright white spot on the pear, or the whole pear is white", "the grey is scratchy, with gaps of bare paper in it"],
  feather: ["the middle line is shaky or bent in several places", "the strokes go straight out from the middle line, or there are none", "the feather has no dark stripes across it", "the feather is just as light near the middle line as at the outer edge", "the outer edge is smooth all the way round, without gaps"],
  shell: ["the body is small compared to the tip, or there is no pointed tip", "the inside of the opening is light", "both sides of the body are about the same grey, or bare paper", "there are no curved lines on the round body, or they are straight", "there are no lines across the pointed top"],
  eye: ["the whole big circle can be seen, with its top below the upper lid", "the small circle in the centre is light or empty", "there is no patch of white paper beside the pupil", "the skin around the eye is bare paper, or its shading stops at a hard edge", "there are no lashes, or they are thick at the ends"],
};
/**
 * Two models looked at the finished page. The first says yes, partly, no or absent, and often misses pencil on paper. The second says how sure it is that a point is not so, from 0 to 1.
 * A fault is only named when both see it. When they disagree it says nothing about that point, neither good nor bad.
 */
export function agreed(found: string[], slips: number[] | null): string[] {
  return found.map((f, i) => {
    const risk = slips?.[i];
    if (risk === undefined || !Number.isFinite(risk)) return f === "yes" ? "yes" : "unsure";
    return (f === "yes" ? risk < 0.6 : risk >= 0.6) ? f : "unsure";
  });
}
/** Said first when none of it is there yet. It is still true, and still a beginning. */
export const BEGUN = "Your drawing is on paper now, and that's a real start.";
/** `match`: a rough guess at how close it is to the picture, from 0 to 100 in tens. Null when there is too little to go by, and then nobody hears a number. */
/** For a part that is not on the page at all, where a tip about how it looks would make no sense. */
export type After = { good: string[]; next: string[]; match: number | null };
/** Below this a number would only sting. There the words do the work. */
export const SAID = 40;
/** One photo never shows that a drawing is just like the picture, so it never says more than this. */
export const MOST = 90;
const WORTH: Record<string, number> = { yes: 1, partly: 0.5 };
/**
 * Everything that is there, and everything that needs work: what isn't so comes first, then what is only weak. Nothing is praised that nobody saw.
 * `lines` is what was measured on the Box, and comes before everything else. It counts double in the guess, because the lines are the drawing.
 */
export function after(lesson: string, found: string[], lines?: (keyof typeof SHAPE)[] | null): After | null {
  const a = AFTER[lesson]; if (!a || found.length !== a.points.length) return null;
  const of = (...which: string[]) => a.points.filter((_, i) => which.includes(found[i])), measured = lines ?? [], off = measured.length ? a.points[0] : null; // lines that measure wrong are never praised, whatever the model makes of them. Lines that measure fine prove little, since a tilted camera hides some slips
  const good = of("yes").filter((p) => p !== off && p.good).map((p) => p.good), next = [...new Set([...measured.map((k) => SHAPE[k].tip), ...(found.includes("absent") ? [ABSENT] : []), ...[...of("no"), ...of("partly").filter((p) => p.good)].filter((p) => p !== off).map((p) => p.next)])];
  // An inconclusive point is neither half a mistake nor a success. With fewer than half the points, omit the estimate.
  const worth = found.map((f, i) => (off && !i ? { of: 2, got: Math.max(0, 2 - measured.length) } : { of: f === "unsure" ? 0 : 1, got: WORTH[f] ?? 0 }));
  const total = worth.reduce((s, w) => s + w.of, 0);
  const match = worth.filter(w => w.of).length * 2 < found.length ? 0 : Math.round(worth.reduce((s, w) => s + w.got, 0) / total * 10) * 10;
  // With nothing of it on the page yet, such as after tapping through to see the end, a list of faults helps nobody. One thing to begin with does.
  return { good: good.length ? good : [BEGUN], next: !next.length ? [a.more] : good.length ? next : next.slice(0, 1), match: match >= SAID ? Math.min(match, MOST) : null };
}
/** Everything it can say, so that each line can be checked, translated and spoken. */
export const AFTER_LINES = [...new Set([...Object.values(AFTER).flatMap((a) => [...a.points.flatMap((p) => [p.good, p.next].filter(Boolean)), a.more]), BEGUN, ABSENT, ...SHAPE_LINES])];
