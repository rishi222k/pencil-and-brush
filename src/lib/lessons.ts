export type Stage = {
  /** What the app says to begin this step. */
  say: string;
  /** What the careful look compares. */
  compare: string;
  /** Shown whole, in its own ink, because it tidies up or shades and no single line is new. */
  tidy?: true;
  /** Which pencil, how hard to press, and how to move it. Said to someone who has never shaded before. */
  how?: { pencil: string; hand: string };
};
export type Drawing = {
  id: string;
  title: string;
  /** Plain words for the models. */
  subject: string;
  stages: Stage[];
  done: string;
};

const sketch = (id: string, title: string, subject: string, stages: [say: string, compare: string, tidy?: true, how?: Stage["how"]][]): Drawing => ({
  id, title, subject, done: `And that's your ${title.toLowerCase()}. Hold it up and look at it from a little further away.`,
  stages: stages.map(([say, compare, tidy, how]) => ({ say, compare, ...(tidy && { tidy }), ...(how && { how }) })),
});

/**
 * Every drawing in the app. The steps are fixed, so everyone learns the same drawing the same way. Models only watch, compare and speak.
 * The Shell is our own drawing, made by scripts/draw_shell.py. Its steps follow the order drawing lessons share, such as Guptill's
 * "Sketching and Rendering in Pencil" (1922): light shapes, outline, one even grey for the shadow side, soft layers, darkest darks.
 */
export const DRAWINGS: Drawing[] = [
  sketch("shell", "Shell", "a spiral sea shell lying on a table, with its tip at the upper left and its opening at the lower right", [
    ["Start very lightly. Draw one big oval for the body, a cone going up to the tip, and a smaller oval for the opening.", "the big oval, the cone up to the tip, and the smaller oval at the lower right", undefined, { pencil: "HB, barely touching", hand: "Loose strokes from the whole arm. These lines will disappear later." }],
    ["Now draw the real outline over those shapes. Then add a few slanted lines across the top, for the rings.", "the outline with its pointed tip, the slanted lines between the rings, and the opening with its thin rim", undefined, { pencil: "HB, light", hand: "One slow line. Rub out the ovals as you go." }],
    ["Next, the ribs. Draw curved lines down the shell, and let them bend with its shape.", "curved ribs that run down the round body", undefined, { pencil: "HB, light", hand: "Bend each line with the shell. Leave more room in the middle." }],
    ["Time to shade. Use one even grey on the lower right of the body, inside the opening, and on the table.", "one flat grey on the lower right of the body, inside the opening and on the table", true, { pencil: "2B, light. Or your HB on its side", hand: "Tilt the pencil and use the side of the lead. Keep it all the same grey." }],
    ["Now let's make it look round. Go darker in soft layers towards the lower right, and leave the upper left bright.", "shading that goes softly from light at the upper left to dark at the lower right", true, { pencil: "2B, a little firmer each time", hand: "Many light layers, following the ribs. Never one hard one." }],
    ["Last step, the darkest parts. Go deep inside the opening, between the rings, and right under the shell.", "a very dark opening, dark seams, and a dark shadow where the shell touches the table", true, { pencil: "4B, firm. Or press harder", hand: "Short strokes, close together. Then lift out the brightest spots with an eraser." }],
  ]),
];
export const drawing = (id: unknown) => DRAWINGS.find((d) => d.id === id);
