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
  /** Where it sits on the path, counted from 0. See LEVELS. */
  level: number;
  /** Plain words for the models. */
  subject: string;
  stages: Stage[];
  done: string;
  /** Set when the drawing fills the top right corner, so on a phone the small finished picture sits at the top left. */
  left?: true;
};

/**
 * The path. Each level adds one thing to the ones before it, and a drawing belongs to the level whose new thing it needs most.
 * It is an order to learn in, not a mark: nothing is locked, and finishing a drawing is all it takes to move on.
 * Why this order, and where it comes from: docs/path.md.
 */
export const LEVELS: { name: string; learn: string }[] = [
  { name: "Light and shadow", learn: "One light, one dark side, and a flat shape turns solid." },
  { name: "Quick strokes", learn: "A stroke that presses, sweeps and lifts off." },
  { name: "Round forms", learn: "Lines that bend around a shape, and soft layers." },
  { name: "All of it together", learn: "Soft skin, sharp light and the darkest darks." },
];

const sketch = (level: number, id: string, title: string, subject: string, stages: [say: string, compare: string, tidy?: true, how?: Stage["how"]][], finished = `And that's your ${title.toLowerCase()}`): Drawing => ({
  id, title, level, subject, done: `${finished}. Hold it up and look at it from a little further away.`,
  stages: stages.map(([say, compare, tidy, how]) => ({ say, compare, ...(tidy && { tidy }), ...(how && { how }) })),
});

/**
 * Every drawing in the app, in the order of the path. The steps are fixed, so everyone learns the same drawing the same way. Models only
 * watch, compare and speak. The pictures are our own, made by scripts/draw_*.py. The order of the steps is the one drawing lessons share,
 * such as Guptill's "Sketching and Rendering in Pencil" (1922): light shapes, outline, one even grey for the shadow side, soft layers,
 * darkest darks.
 */
export const DRAWINGS: Drawing[] = [
  sketch(0, "pear", "Pear", "a pear standing on a table, with a short stem on top and its shadow falling to the right", [
    ["Start very lightly. Draw a big circle near the bottom, and a smaller one on top that overlaps it.", "a big circle, and a smaller circle above it that overlaps it", undefined, { pencil: "HB, barely touching", hand: "Loose strokes from the whole arm. Go round twice if it helps." }],
    ["Now draw one outline around both circles. Let it curve in at the neck, and give it a short stem.", "one smooth outline around both circles, narrow at the top and wide at the bottom, and a short stem", undefined, { pencil: "HB, light", hand: "One slow line. Rub out the circles as you go." }],
    ["Time to shade. The light is at the upper left, so put one even grey down the right side, and on the table.", "one flat grey down the right side of the pear, and a grey shadow on the table to the right", true, { pencil: "2B, light. Or your HB on its side", hand: "Tilt the pencil and use the side of the lead. Keep it all the same grey." }],
    ["Now make it round. Carry the grey across in soft layers, lighter and lighter, and leave one spot white.", "shading that goes softly from dark on the right to light on the left, with one small white spot", true, { pencil: "2B, very light", hand: "Many light layers. Each one starts at the dark side and reaches a little further." }],
    ["Last step, the darkest parts. Press harder right under the pear, low on its right side, and on the stem.", "a very dark shadow where the pear touches the table, a darker lower right side, and a dark stem", true, { pencil: "4B, firm. Or press harder", hand: "Short strokes, close together. Then dab the bright spot clean with an eraser." }],
  ]),
  { ...sketch(1, "feather", "Feather", "a single feather, with its bare stem at the lower left and its tip at the upper right", [
    ["Start very lightly. Draw one long curve up to the right, then a long leaf shape around most of it.", "one long curved line rising to the upper right, and a long leaf shape around its upper part", undefined, { pencil: "HB, barely touching", hand: "One sweep from the shoulder. Try it in the air first." }],
    ["Now the real edge. Follow the leaf shape, and cut in a few thin gaps where the feather has split.", "the edge of the feather with a few thin gaps cut into it, and the middle line now a thin stem", undefined, { pencil: "HB, light", hand: "Each gap slants back down towards the middle line." }],
    ["Fill it with quick strokes. Start each one at the middle line, sweep out to the edge, and lift off.", "many thin strokes from the middle line out to the edge, on both sides", true, { pencil: "HB, sharp", hand: "Press at the start and lift at the end. Quick works better than careful." }],
    ["Add a second layer. Shorter strokes this time, close to the middle line, so it gets darker there.", "a second layer of shorter strokes, darker close to the middle line", true, { pencil: "2B, light", hand: "The same quick strokes, about half as long." }],
    ["Last step. Add a few dark bands across it, darken the tip, and put some loose fluff at the bottom.", "dark bands across the feather, a dark tip, and loose wispy lines at the bottom", true, { pencil: "4B. Or press harder", hand: "Build each band from the same quick strokes. The fluff can curl any way it likes." }],
  ]), left: true },
  sketch(2, "shell", "Shell", "a spiral sea shell lying on a table, with its tip at the upper left and its opening at the lower right", [
    ["Start very lightly. Draw one big oval for the body, a cone going up to the tip, and a smaller oval for the opening.", "the big oval, the cone up to the tip, and the smaller oval at the lower right", undefined, { pencil: "HB, barely touching", hand: "Loose strokes from the whole arm. These lines will disappear later." }],
    ["Now draw the real outline over those shapes. Then add a few slanted lines across the top, for the rings.", "the outline with its pointed tip, the slanted lines between the rings, and the opening with its thin rim", undefined, { pencil: "HB, light", hand: "One slow line. Rub out the ovals as you go." }],
    ["Next, the ribs. Draw curved lines down the shell, and let them bend with its shape.", "curved ribs that run down the round body", undefined, { pencil: "HB, light", hand: "Bend each line with the shell. Leave more room in the middle." }],
    ["Time to shade. Use one even grey on the lower right of the body, inside the opening, and on the table.", "one flat grey on the lower right of the body, inside the opening and on the table", true, { pencil: "2B, light. Or your HB on its side", hand: "Tilt the pencil and use the side of the lead. Keep it all the same grey." }],
    ["Now let's make it look round. Go darker in soft layers towards the lower right, and leave the upper left bright.", "shading that goes softly from light at the upper left to dark at the lower right", true, { pencil: "2B, a little firmer each time", hand: "Many light layers, following the ribs. Never one hard one." }],
    ["Last step, the darkest parts. Go deep inside the opening, between the rings, and right under the shell.", "a very dark opening, dark seams, and a dark shadow where the shell touches the table", true, { pencil: "4B, firm. Or press harder", hand: "Short strokes, close together. Then lift out the brightest spots with an eraser." }],
  ]),
  sketch(3, "eye", "Eye", "a close-up of one open eye, with the inner corner on the left", [
    ["Start very lightly. Draw a line across and a line down the middle, then a wide lemon shape over them.", "a light line across, a light line down the middle, and a wide lemon shape with a point at each side", undefined, { pencil: "HB, barely touching", hand: "The top curves up more than the bottom. The two lines will disappear later." }],
    ["Draw a big circle in the middle, its top tucked under the lid. Then a small one inside, and a tiny window for the light.", "a big circle in the middle of the eye, a small circle in its centre, and a tiny window shape at the upper left", undefined, { pencil: "HB, light", hand: "Turn the page as you go. A curve is easier to pull than to push." }],
    ["Now the lids. Draw a long fold above the eye, and a thin rim just below the eye. Then rub out the two straight lines.", "a long curved fold above the eye, and a thin second line just under the lower lid", undefined, { pencil: "HB, light", hand: "One slow line each. Both follow the shape of the eye." }],
    ["The white of the eye isn't really white. Shade both corners lightly, then a soft shadow under the top lid.", "light shading in both corners of the eye, and a soft shadow just under the upper lid", true, { pencil: "2B, very light", hand: "Small circles with the side of the lead. Leave the middle nearly white." }],
    ["Fill the small circle dark, but not the window. Then draw thin lines from the dark circle to the big one, and darken its edge.", "a very dark small circle with a white window, thin lines running out from it, and a dark edge around the big circle", true, { pencil: "4B for the dark, 2B for the lines", hand: "Quick strokes that start dark and lift off, like spokes on a wheel." }],
    ["Shade the skin. Go darker along the fold and near the inner corner, and let the rest fade into the paper.", "soft shading on the skin around the eye, darker along the fold and near the inner corner", true, { pencil: "2B, light", hand: "Soft layers that follow the lids. Leave the lid itself lighter." }],
    ["Last step, the lashes. Start each one at the lid, curve it up and out, and lift off. Then short ones below.", "curved lashes along the upper lid, and short lashes under the eye", true, { pencil: "4B, sharp", hand: "Quick flicks, in little groups. The longest are at the outer side." }],
  ], "And the eye is done"),
];
export const drawing = (id: unknown) => DRAWINGS.find((d) => d.id === id);
