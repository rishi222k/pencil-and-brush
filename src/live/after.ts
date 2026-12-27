/**
 * What the app can say about a finished drawing. A point can be unclear even with the rest of the drawing in view.
 * Our code then picks what is working and one thing to try next time, from sentences written by a person. No score, no grade, and never a verdict on the person.
 * Each point leads back to the step where the learner can practise it.
 */
export type Point = { step: number; /** What the model looks for on the page. */ ask: string; /** It is there. */ good: string; /** It could be stronger. Always something to do, never something they did badly. */ next: string };
/** `more` is for a page where everything is already there. */
export const AFTER: Record<string, { points: Point[]; more: string }> = {
  pear: { more: "Next time, put a real one on the table, and draw that.", points: [
    { step: 1, ask: "the pear is narrow at the top and wide at the bottom, and dips in at the neck", good: "The shape is there. Narrow at the top, wide at the bottom.", next: "Next time, make the neck a bit narrower than feels right. That's what gives it away." },
    { step: 3, ask: "the right side of the pear is darker than its left side, and the grey gets lighter little by little in between", good: "The grey fades slowly from right to left, so it looks round.", next: "Next time, add a middle layer between the dark side and the light side, so the change is softer." },
    { step: 4, ask: "the table is very dark, nearly black, right under the pear where it touches", good: "Your darkest dark is right under it, and that's what makes it sit.", next: "Next time, go darker right under it, where it touches the table. One thin, dark line is enough." },
    { step: 3, ask: "one small spot on the left side of the pear is bright white, with grey around it", good: "You kept the bright spot white.", next: "Next time, keep a small spot white on the left. Or lift it out with an eraser." },
  ] },
  feather: { more: "Next time, try one that bends the other way.", points: [
    { step: 0, ask: "the middle line is one smooth curve", good: "The middle line is one smooth curve, and it carries the whole drawing.", next: "Next time, draw the middle line in one sweep. Try it in the air first." },
    { step: 1, ask: "a few thin gaps break up the outer edge of the feather on both sides", good: "Those gaps make it look like a real feather.", next: "Cut a few thin gaps into the edge, two or three on each side." },
    { step: 4, ask: "wide dark stripes cross the feather, with lighter parts between them", good: "The dark bands stand out, and give it a pattern.", next: "Next time, press harder in the bands, so they stand out from the rest." },
    { step: 3, ask: "the strokes are clearly darker near the middle line than at the outer edge", good: "It's darker near the middle line, so it has some depth.", next: "Next time, add a second layer close to the middle line. The edges can stay light." },
  ] },
  shell: { more: "Next time, try it bigger. There's more room for the small rings.", points: [
    { step: 0, ask: "the shell has a pointed tip and a wide, round body", good: "It has a clear tip and a big round body.", next: "Next time, start with a bigger oval. The rest gets easier with more room." },
    { step: 5, ask: "the inside of the opening is nearly black, the darkest area of the drawing", good: "The opening is dark, so it looks deep.", next: "Next time, go nearly black deep inside the opening. It pulls the whole drawing together." },
    { step: 4, ask: "the upper left of the body is clearly lighter than its lower right", good: "The upper left stays bright, so it's easy to see where the light is.", next: "Next time, leave more of the upper left white. Light needs some empty paper." },
    { step: 2, ask: "curved lines run down the round body and bend with its shape", good: "Your ribs bend with the body, and that makes it look round.", next: "Next time, bend the ribs more near the sides. Straight ones make it look flat." },
  ] },
  eye: { more: "Next time, draw the other one beside it.", points: [
    { step: 1, ask: "the top of the big circle is hidden under the upper lid", good: "The lid covers the top of the big circle, so it looks calm.", next: "Next time, tuck the top of the big circle under the lid. It looks surprised when it all shows." },
    { step: 4, ask: "the pupil, the small circle in the centre, is nearly black", good: "The centre is really dark, and that's where people look first.", next: "Next time, go darker in the centre. Three layers work better than one hard one." },
    { step: 4, ask: "a small patch of clean white paper is left beside the pupil, with grey around it", good: "That little white spot brings it to life.", next: "Next time, keep the little window completely white. It's the brightest spot on the page." },
    { step: 5, ask: "the skin around the eye is softly shaded and fades out into the paper", good: "The skin fades out softly into the paper.", next: "Next time, let the shading on the skin fade out slowly, with lighter and lighter strokes." },
    { step: 6, ask: "there are curved lashes along the upper lid that get thinner at the tip", good: "Your lashes curve, and get thin at the tip.", next: "Next time, flick each lash quickly and lift off. Slow ones come out thick." },
  ] },
};

export const FINDINGS = ["yes", "partly", "no", "unclear"];
export type After = { good: string[]; next: string | null; step: number | null };

/** Start with what we can see. Never turn uncertainty into praise or a correction. */
export function after(lesson: string, found: string[]): After | null {
  const rubric = AFTER[lesson];
  if (!rubric || found.length !== rubric.points.length || found.some(f => !FINDINGS.includes(f))) return null;
  const { points, more } = rubric;
  const good = points.filter((_, i) => found[i] === "yes").slice(0, 2).map(p => p.good);
  const focus = points[found.indexOf("no")] ?? points[found.indexOf("partly")];
  if (!good.length && !focus) return null;
  const next = focus?.next ?? (found.every(f => f === "yes") ? more : null);
  return { good, next, step: focus?.step ?? null };
}
