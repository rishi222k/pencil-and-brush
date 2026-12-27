/**
 * What the app can say about a finished drawing. The vision model only answers yes, partly or no to a few plain questions about the page.
 * Our code then picks what is working and one thing to try next time, from sentences written by a person. No score, no grade, and never a verdict on the person.
 * The questions are in the order that helps a drawing most, so the first one that isn't there yet is the one we bring up.
 */
export type Point = { /** What the model looks for on the page. */ ask: string; /** It is there. */ good: string; /** It could be stronger. Always something to do, never something they did badly. */ next: string };
/** `more` is for a page where everything is already there. */
export const AFTER: Record<string, { points: Point[]; more: string }> = {
  lines: { more: "Next time, try the same page a little faster.", points: [
    { ask: "the slanted lines in the top row all lean about the same way", good: "Your slanted lines all lean the same way.", next: "Next time, look at the last line before you draw the next one. They'll start to lean together." },
    { ask: "each line is one long stroke, not many short scratchy pieces", good: "Your lines are smooth, each one in a single stroke.", next: "Next time, go a little faster. A quick line comes out smoother than a slow one." },
    { ask: "most of the circles close up and look roughly round", good: "Your circles close up, and they look round.", next: "Next time, keep your hand moving past the start of the circle, so the ends meet." },
    { ask: "the ovals in the bottom row are tilted the same way and about the same size", good: "Your ovals belong together. Same lean, same size.", next: "Next time, draw two faint lines first, and let the ovals sit between them." },
  ] },
  shapes: { more: "Next time, try one of them lying on its side.", points: [
    { ask: "the box at the upper left shows a flat top and two sides", good: "Your box shows its top and two sides, so it looks solid.", next: "Next time, make the diamond on the box flatter. The box will sit down better." },
    { ask: "the bottom of the cylinder is a curve, not a straight line", good: "The bottom of your cylinder is curved, and that makes it round.", next: "Next time, bend the bottom of the cylinder like the front of its oval." },
    { ask: "the two sides of the cone meet in one point at the top", good: "Your cone comes up to one clear point.", next: "Next time, begin at the tip of the cone, and draw both sides down from there." },
    { ask: "the pyramid shows two sides, with an edge between them that comes down from its point", good: "Two sides and one edge between them. Your pyramid stands up nicely.", next: "Next time, start all three lines of the pyramid at the same point." },
  ] },
  perspective: { more: "Next time, move the dot to one side, and watch the boxes turn.", points: [
    { ask: "the light lines from the squares all come together at the dot", good: "Your lines all come together at the dot, so the page looks deep.", next: "Next time, start each line on the dot, and pull it out to the corner." },
    { ask: "each of the two lower boxes shows a front, a top and a side", good: "The two lower boxes show a front, a top and a side.", next: "Next time, keep the back lines level and upright, just like the front ones." },
    { ask: "there are three squares, two under the long line and one above it", good: "Two squares below the line and one above it, so each box looks different.", next: "Next time, give the squares more room, so the lines to the dot get longer." },
    { ask: "one long line runs across the page and is roughly level", good: "Your long line runs level, and that keeps the whole page steady.", next: "Next time, draw the long line in one go, and look at where it ends." },
  ] },
  shades: { more: "Next time, try six boxes in place of four.", points: [
    { ask: "the last box in the row is very dark, nearly black", good: "Your dark box is really dark. Most people stop too early there.", next: "Next time, add one more layer in the last box. It makes the others look lighter." },
    { ask: "the four boxes are clearly four different shades: white, light grey, darker grey and nearly black", good: "You can tell all four boxes apart straight away.", next: "Next time, leave a bigger jump between the two middle boxes." },
    { ask: "there is a long shaded strip under the boxes that changes slowly from light to dark, with no sudden jump", good: "The strip goes from light to dark with no hard step.", next: "Next time, overlap your strokes more in the strip, so the change is slower." },
    { ask: "the second and the third box are both filled with an even grey, with no big gaps of bare paper in them", good: "The grey inside each box is even.", next: "Next time, keep your strokes closer together, so less paper shows between them." },
  ] },
  box: { more: "Next time, try a tall box, with the same light.", points: [
    { ask: "it looks like a box seen from a corner, with a top and two sides", good: "It looks like a box straight away, with a top and two sides.", next: "Next time, keep the three lines down about the same length. That makes it stand straight." },
    { ask: "the right side of the box is clearly much darker than the left side, and the top is white", good: "Three clear shades, so it's easy to see where the light is.", next: "Next time, make the right side a lot darker than the left. That jump makes it look solid." },
    { ask: "there is a shadow on the table that touches the bottom of the box", good: "The shadow touches the box, so it sits on the table.", next: "Next time, start the shadow right at the bottom edge of the box. That puts it on the table." },
    { ask: "the two sides are both filled with pencil shading, and it stops at their edges", good: "Your shading stops neatly at the edges.", next: "Next time, turn the page and shade along the edge, not across it." },
  ] },
  ball: { more: "Next time, put an orange on the table, and draw that.", points: [
    { ask: "the lower right of the ball is dark, and the grey gets lighter little by little towards the upper left", good: "The shading changes slowly, and that's what makes it round.", next: "Next time, add a middle layer between the dark side and the light side, so the change is softer." },
    { ask: "there is a dark shadow on the table right under the ball", good: "That dark line under the ball puts it on the table.", next: "Next time, go darker right where the ball touches the table. One thin, dark line is enough." },
    { ask: "one small spot at the upper left of the ball is bright white, with grey around it", good: "You kept the bright spot white.", next: "Next time, keep a small spot white at the upper left. Or lift it out with an eraser." },
    { ask: "the ball is roughly round", good: "That's a nice round shape to build on.", next: "Next time, turn the page and look at the circle upside down. The flat bits show up straight away." },
  ] },
  pear: { more: "Next time, put a real one on the table, and draw that.", points: [
    { ask: "the pear is narrow at the top and wide at the bottom, and dips in at the neck", good: "The shape is there. Narrow at the top, wide at the bottom.", next: "Next time, make the neck a bit narrower than feels right. That's what gives it away." },
    { ask: "the right side of the pear is darker than its left side, and the grey gets lighter little by little in between", good: "The grey fades slowly from right to left, so it looks round.", next: "Next time, add a middle layer between the dark side and the light side, so the change is softer." },
    { ask: "the table is very dark, nearly black, right under the pear where it touches", good: "Your darkest dark is right under it, and that's what makes it sit.", next: "Next time, go darker right under it, where it touches the table. One thin, dark line is enough." },
    { ask: "one small spot on the left side of the pear is bright white, with grey around it", good: "You kept the bright spot white.", next: "Next time, keep a small spot white on the left. Or lift it out with an eraser." },
  ] },
  feather: { more: "Next time, try one that bends the other way.", points: [
    { ask: "the middle line is one smooth curve", good: "The middle line is one smooth curve, and it carries the whole drawing.", next: "Next time, draw the middle line in one sweep. Try it in the air first." },
    { ask: "the strokes start at the middle line and slant towards the tip", good: "Your strokes run out from the middle line, the way a real one grows.", next: "Next time, slant the strokes more towards the tip, and never straight out." },
    { ask: "wide dark stripes cross the feather, with lighter parts between them", good: "The dark bands stand out, and give it a pattern.", next: "Next time, press harder in the bands, so they stand out from the rest." },
    { ask: "the strokes are clearly darker near the middle line than at the outer edge", good: "It's darker near the middle line, so it has some depth.", next: "Next time, add a second layer close to the middle line. The edges can stay light." },
  ] },
  shell: { more: "Next time, try it bigger. There's more room for the small rings.", points: [
    { ask: "the shell has a pointed tip and a wide, round body", good: "It has a clear tip and a big round body.", next: "Next time, start with a bigger oval. The rest gets easier with more room." },
    { ask: "the inside of the opening is nearly black, the darkest area of the drawing", good: "The opening is dark, so it looks deep.", next: "Next time, go nearly black deep inside the opening. It pulls the whole drawing together." },
    { ask: "the upper left of the body is clearly lighter than its lower right", good: "The upper left stays bright, so it's easy to see where the light is.", next: "Next time, leave more of the upper left white. Light needs some empty paper." },
    { ask: "curved lines run down the round body and bend with its shape", good: "Your ribs bend with the body, and that makes it look round.", next: "Next time, bend the ribs more near the sides. Straight ones make it look flat." },
  ] },
  eye: { more: "Next time, draw the other one beside it.", points: [
    { ask: "the top of the big circle is hidden under the upper lid", good: "The lid covers the top of the big circle, so it looks calm.", next: "Next time, tuck the top of the big circle under the lid. It looks surprised when it all shows." },
    { ask: "the pupil, the small circle in the centre, is nearly black", good: "The centre is really dark, and that's where people look first.", next: "Next time, go darker in the centre. Three layers work better than one hard one." },
    { ask: "a small patch of clean white paper is left beside the pupil, with grey around it", good: "That little white spot brings it to life.", next: "Next time, keep the little window completely white. It's the brightest spot on the page." },
    { ask: "the skin around the eye is softly shaded and fades out into the paper", good: "The skin fades out softly into the paper.", next: "Next time, let the shading on the skin fade out slowly, with lighter and lighter strokes." },
    { ask: "there are curved lashes along the upper lid that get thinner at the tip", good: "Your lashes curve, and get thin at the tip.", next: "Next time, flick each lash quickly and lift off. Slow ones come out thick." },
  ] },
};
/** Said first when none of it is there yet. It is still true, and still a beginning. */
export const BEGUN = "You got a drawing onto paper. That's how everyone starts.";
export type After = { good: string[]; next: string };
/** Up to three things that work, and only one to try. A beginner can use one. "Partly" counts as the thing to try, never as something that isn't there. */
export function after(lesson: string, found: string[]): After | null {
  const a = AFTER[lesson]; if (!a || found.length !== a.points.length) return null;
  const good = a.points.filter((_, i) => found[i] === "yes").map((p) => p.good), next = a.points.find((_, i) => found[i] === "no") ?? a.points.find((_, i) => found[i] === "partly");
  return { good: good.length ? good.slice(0, 3) : [BEGUN], next: next?.next ?? a.more };
}
/** Everything it can say, so that each line can be checked, translated and spoken. */
export const AFTER_LINES = [...new Set([...Object.values(AFTER).flatMap((a) => [...a.points.flatMap((p) => [p.good, p.next]), a.more]), BEGUN])];
