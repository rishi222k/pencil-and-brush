export type Stage = {
  /** What the app says to begin this step. */
  say: string;
  /** What the careful look compares. */
  compare: string;
  /** Shown whole, in its own ink, because it tidies up or shades and no single line is new. */
  tidy?: true;
  /** Which pencil, how hard to press, and how to move it. Said to someone who has never shaded before. */
  how?: { pencil: string; hand: string; /** How dark, from 1, barely grey, to 4, nearly black. See public/tones.webp. */ tone?: Tone; /** Drawn with quick single strokes from a sharp pencil, not filled in layers. */ quick?: true };
};
export type Tone = [from: number, to: number];
/** What a drawing helps with. Everything is on one page under these, and a new category only needs a line here. */
export const CATEGORIES = [
  { id: "shading", title: "Shading 101", about: "Short warm-ups. Everything else is built from these." },
  { id: "figures", title: "Figures", about: "Real things, drawn with the same light and shadow." },
] as const;
export type Category = (typeof CATEGORIES)[number]["id"];
/** A mark on the drawing, so people know what they are picking. Nobody has to choose one first, and nothing is locked. */
export const DIFFICULTIES = ["easy", "medium", "hard"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];
export type Drawing = {
  id: string;
  title: string;
  category: Category;
  difficulty: Difficulty;
  /** The one new thing it is for, and what that means. Why this order: docs/path.md. */
  skill: string;
  learn: string;
  /** Plain words for the models. */
  subject: string;
  stages: Stage[];
  done: string;
  /** Which way to turn the paper. */
  page?: "upright" | "sideways";
  /** Where the small finished picture sits when the drawing fills the top right corner. */
  corner?: "left" | "low";
};

/** Drawings that are wider than they are tall, or have a shadow at the side. */
const WIDE = new Set(["shapes", "perspective", "shades", "box", "ball", "shell", "eye"]);
const sketch = (category: Category, difficulty: Difficulty, id: string, title: string, skill: string, learn: string, subject: string, stages: [say: string, compare: string, tidy?: true, how?: Stage["how"]][], done = `And that's your ${title.toLowerCase()}. Hold it up and look at it from a little further away.`): Drawing => ({
  id, title, category, difficulty, skill, learn, subject, done, page: WIDE.has(id) ? "sideways" : "upright",
  stages: stages.map(([say, compare, tidy, how]) => ({ say, compare, ...(tidy && { tidy }), ...(how && { how }) })),
});

/**
 * Every drawing in the app, in the order they are best learnt: Shading 101 first, then the figures, each from easy to hard. The steps are fixed, so everyone learns the same drawing the same way. Models only
 * watch, compare and speak. The pictures are our own, made by scripts/draw_*.py. The order of the steps is the one drawing lessons share,
 * such as Guptill's "Sketching and Rendering in Pencil" (1922): light shapes, outline, one even grey for the shadow side, soft layers,
 * darkest darks. Shading 101 is what comes before any of that: lines, solid shapes and perspective with lines only, then shades, a shape with flat sides, and a round one.
 */
export const DRAWINGS: Drawing[] = [
  { ...sketch("shading", "easy", "lines", "Lines", "Loose lines", "Slants, curves, circles and ovals. They loosen up your hand.", "a warm-up page of pencil lines in four rows: slanted lines, S curves, circles and ovals", [
    ["Let's warm up your hand. Draw a row of slanted lines across the top, each one a single quick stroke.", "a row of slanted lines across the top of the page", undefined, { pencil: "HB, light", hand: "Move from the elbow, not the fingers. Quick works better than careful." }],
    ["Under that, a row of S curves. Press a little at the start, and lift off at the end.", "a row of S-shaped curves under the slanted lines", undefined, { pencil: "HB, light", hand: "One smooth stroke for each. Look at where it ends, not at the tip." }],
    ["Now a row of circles. Draw each one in one go, all about the same size.", "a row of circles under the curves", undefined, { pencil: "HB, light", hand: "Circle in the air first, then let the pencil down while you're still moving." }],
    ["Last row, ovals. Lean them all the same way.", "a row of tilted ovals at the bottom", undefined, { pencil: "HB, light", hand: "The same round movement, only flatter. Wobbly ones are fine." }],
  ], "That's your hand warmed up. Every sketch you make is built from these four."), corner: "low" },
  sketch("shading", "easy", "shapes", "Shapes", "Solid shapes", "Box, cylinder, cone and pyramid. Almost anything you draw starts from these.", "a page of four solid shapes, drawn with lines only: a box, a cylinder, a cone and a pyramid", [
    ["First a box, at the upper left. A flat diamond, three lines down, and join them below.", "a box at the upper left, with a flat diamond on top and two sides under it", undefined, { pencil: "HB, light", hand: "The diamond is flatter than you think. Lines go straight down." }],
    ["Beside it, a cylinder, like a can. An oval on top, two lines down, and a curve at the bottom.", "a cylinder to the right of the box, with an oval on top and a curved bottom", undefined, { pencil: "HB, light", hand: "Draw the oval in one go. The bottom curve bends just like the front of it." }],
    ["Under the box, a cone. Draw two lines down from one point, like a tent, and join them with a curve.", "a cone under the box, with its point at the top and a curved bottom", undefined, { pencil: "HB, light", hand: "Round off the two bottom corners. Sharp ones make it look flat." }],
    ["Last, a pyramid beside the cone. Three lines down from one point, and two to join them.", "a pyramid to the right of the cone, with its point at the top and two sides", undefined, { pencil: "HB, light", hand: "Keep the middle line a bit off centre, so one side is wider than the other." }],
  ], "Four solid shapes, and only lines. Look around the room, and you'll see them everywhere."),
  sketch("shading", "easy", "perspective", "Perspective", "Near and far", "One line and one dot, and flat squares turn into boxes.", "a page about perspective, drawn with lines only: one long line with a dot on it, and three boxes whose edges all run to that dot", [
    ["One long line across the page, a little above the middle. Then a clear dot halfway along it.", "one long level line across the page, with a dot in the middle of it", undefined, { pencil: "HB, light", hand: "Swing your whole arm for the long line. A ruler is fine too." }],
    ["Now three squares. Two under the line, left and right. The third above it, over the dot.", "three squares: two under the line, on the left and on the right, and one above the line in the middle", undefined, { pencil: "HB, light", hand: "Sides straight up and down. About the same size is close enough." }],
    ["Light lines from the two lower squares to the dot. Then close each box, a little way along.", "light lines from the two lower squares to the dot, closed at the back so that both look like boxes", undefined, { pencil: "HB, barely touching", hand: "Skip any line that would cross its own square. Watch the dot." }],
    ["Last step. The same for the top square, from its bottom corners. You see this box from below.", "two light lines from the top square to the dot, closed by a short level line", undefined, { pencil: "HB, a little firmer", hand: "Level lines stay level. Then go over the edges you can see." }],
  ], "One dot, and three flat squares turned into boxes. That's how perspective works."),
  { ...sketch("shading", "easy", "shades", "Shades", "Light to dark", "Four greys and a slow change. All shading is made of these.", "four small boxes in a row that go from white to very dark, with a long shaded strip under them", [
    ["Draw a long box across the page, and split it into four with three lines.", "a long box, split into four", undefined, { pencil: "HB, light", hand: "No ruler needed. A little crooked is fine." }],
    ["Fill the last box, on the right, as dark as your pencil goes. The first one stays white.", "the box on the right filled in very dark", true, { pencil: "4B, firm. Or press harder", hand: "Short strokes, close together, in two or three layers. One hard layer looks scratchy.", tone: [4, 4] }],
    ["Now the two in between. A light grey, then a darker one.", "a light grey in the second box and a darker grey in the third", true, { pencil: "2B. Or your HB on its side", hand: "Same pencil, same speed. Only how hard you press changes.", tone: [2, 3] }],
    ["Last step. Under the boxes, shade one long strip that slowly goes from white to dark.", "a long strip under the boxes that goes slowly from white to dark", true, { pencil: "2B, light to firm", hand: "Start with almost no weight on the pencil, and press a tiny bit more as you go.", tone: [1, 4] }],
  ], "Those are all the shades you need. Shading is only putting them in the right places."), corner: "low" },
  sketch("shading", "easy", "box", "Box", "Three clear shades", "White, grey and dark, and a flat shape turns solid.", "a box standing on a table, seen from a corner and a little from above, with its shadow falling to the right", [
    ["Draw a light plus, half as tall as it is wide. Join its ends into a flat diamond, then three lines down, joined at the bottom.", "a flat diamond on top, drawn over a light plus, and two sides under it", undefined, { pencil: "HB, light", hand: "The plus sets the size, and it disappears later. The three lines down are about the same length." }],
    ["The light comes from the upper left, so the top stays white. Put a light grey on the left side.", "a light, even grey on the left side, and a white top", true, { pencil: "2B, light. Or your HB on its side", hand: "Rub out the plus first. Then one even grey, with all your strokes going the same way.", tone: [1, 2] }],
    ["Now the right side, much darker. Keep the edge between the two sides sharp.", "a much darker right side, with a sharp edge between the two sides", true, { pencil: "2B, a little firmer", hand: "Go over it two or three times. It's better than pressing hard once.", tone: [3, 3] }],
    ["Last step, the shadow on the table. It falls to the right, and it's darkest where it touches the box.", "a shadow on the table to the right of the box, darkest where it touches", true, { pencil: "2B, then 4B at the edge", hand: "Flat strokes, along the table. Let it fade as it moves away.", tone: [2, 4] }],
  ], "That's your box done. Hold it up and look at it from a little further away."),
  sketch("shading", "medium", "ball", "Ball", "Making it round", "The same light, on something round. Every sketch after this uses it.", "a ball on a table, with light from the upper left and its shadow falling to the right", [
    ["Draw a light plus, as tall as it is wide. Then one big circle through its four ends, with room on the right for a shadow.", "one big circle, drawn over a light plus", undefined, { pencil: "HB, barely touching", hand: "The plus keeps the circle round, and it disappears later. Go loosely, from the whole arm." }],
    ["The light comes from the upper left. Put one even grey on the lower right, shaped like a thick moon.", "one flat grey along the lower right of the ball, shaped like a moon", true, { pencil: "2B, light. Or your HB on its side", hand: "Rub out the plus first. Then let your strokes bend with the ball, all one grey.", tone: [2, 2] }],
    ["Now make it round. Go across in soft layers, lighter and lighter, and leave one spot white.", "shading that goes softly from dark at the lower right to light at the upper left, with one small white spot", true, { pencil: "2B, very light", hand: "Many light layers. Each one starts at the dark side and reaches a little further.", tone: [1, 3] }],
    ["Last step. Put a shadow on the table, to the right, and go darkest right under the ball.", "a shadow on the table to the right, very dark right under the ball", true, { pencil: "4B, firm. Or press harder", hand: "Flat strokes for the table. Keep the darkest line thin.", tone: [2, 4] }],
  ]),
  sketch("figures", "medium", "pear", "Pear", "Light and shadow", "One light, one dark side, and a flat shape turns solid.", "a pear standing on a table, with a short stem on top and its shadow falling to the right", [
    ["Start very lightly. Draw a big circle near the bottom, and a smaller one on top that overlaps it.", "a big circle, and a smaller circle above it that overlaps it", undefined, { pencil: "HB, barely touching", hand: "Loose strokes from the whole arm. Go round twice if it helps." }],
    ["Now draw one outline around both circles. Let it curve in at the neck, and give it a short stem.", "one smooth outline around both circles, narrow at the top and wide at the bottom, and a short stem", undefined, { pencil: "HB, light", hand: "One slow line. Rub out the circles as you go." }],
    ["Time to shade. The light is at the upper left, so put one even grey down the right side, and on the table.", "one flat grey down the right side of the pear, and a grey shadow on the table to the right", true, { pencil: "2B, light. Or your HB on its side", hand: "Use the side of the lead, all one grey. The shadow on the table is a flat, thin shape.", tone: [2, 2] }],
    ["Now make it round. Carry the grey across in soft layers, lighter and lighter, and leave one spot white.", "shading that goes softly from dark on the right to light on the left, with one small white spot", true, { pencil: "2B, very light", hand: "Many light layers. Each one starts at the dark side and reaches a little further.", tone: [1, 3] }],
    ["Last step, the darkest parts. Press harder right under the pear, low on its right side, and on the stem.", "a very dark shadow where the pear touches the table, a darker lower right side, and a dark stem", true, { pencil: "4B, firm. Or press harder", hand: "Short strokes, close together. Then dab the bright spot clean with an eraser.", tone: [4, 4] }],
  ]),
  { ...sketch("figures", "medium", "feather", "Feather", "Quick strokes", "A stroke that presses, sweeps and lifts off.", "a single feather, with its bare stem at the lower left and its tip at the upper right", [
    ["Start very lightly. Draw one long curve up to the right, then a long leaf shape around most of it.", "one long curved line rising to the upper right, and a long leaf shape around its upper part", undefined, { pencil: "HB, barely touching", hand: "One sweep from the shoulder. Try it in the air first." }],
    ["Now the real edge. Follow the leaf shape, and cut in a few thin gaps where the feather has split.", "the edge of the feather with a few thin gaps cut into it, and the middle line now a thin stem", undefined, { pencil: "HB, light", hand: "Each gap slants back down towards the middle line." }],
    ["Fill it with quick strokes. Start each one at the middle line, sweep out to the edge, and lift off.", "many thin strokes from the middle line out to the edge, on both sides", true, { pencil: "HB, sharp", hand: "Press at the start and lift at the end. Quick works better than careful.", tone: [2, 2], quick: true }],
    ["Add a second layer. Shorter strokes this time, close to the middle line, so it gets darker there.", "a second layer of shorter strokes, darker close to the middle line", true, { pencil: "2B, light", hand: "The same quick strokes, about half as long.", tone: [3, 3], quick: true }],
    ["Last step. Add a few dark bands across it, darken the tip, and put some loose fluff at the bottom.", "dark bands across the feather, a dark tip, and loose wispy lines at the bottom", true, { pencil: "4B. Or press harder", hand: "Build each band from the same quick strokes. The fluff can curl any way it likes.", tone: [4, 4], quick: true }],
  ]), corner: "left" },
  sketch("figures", "hard", "shell", "Shell", "Round forms", "Lines that bend around a shape, and soft layers.", "a spiral sea shell lying on a table, with its tip at the upper left and its opening at the lower right", [
    ["Start very lightly. Draw one big oval for the body, a cone going up to the tip, and a smaller oval for the opening.", "the big oval, the cone up to the tip, and the smaller oval at the lower right", undefined, { pencil: "HB, barely touching", hand: "Loose strokes from the whole arm. These lines will disappear later." }],
    ["Now draw the real outline over those shapes. Then add a few slanted lines across the top, for the rings.", "the outline with its pointed tip, the slanted lines between the rings, and the opening with its thin rim", undefined, { pencil: "HB, light", hand: "One slow line. Rub out the ovals as you go." }],
    ["Next, the ribs. Draw curved lines down the shell, and let them bend with its shape.", "curved ribs that run down the round body", undefined, { pencil: "HB, light", hand: "Bend each line with the shell. Leave more room in the middle." }],
    ["Time to shade. Use one even grey on the lower right of the body, inside the opening, and on the table.", "one flat grey on the lower right of the body, inside the opening and on the table", true, { pencil: "2B, light. Or your HB on its side", hand: "Use the side of the lead, all one grey. The shadow on the table is a flat, thin shape.", tone: [2, 2] }],
    ["Now let's make it look round. Go darker in soft layers towards the lower right, and leave the upper left bright.", "shading that goes softly from light at the upper left to dark at the lower right", true, { pencil: "2B, a little firmer each time", hand: "Many light layers, following the ribs. Never one hard one.", tone: [1, 3] }],
    ["Last step, the darkest parts. Go deep inside the opening, between the rings, and right under the shell.", "a very dark opening, dark seams, and a dark shadow where the shell touches the table", true, { pencil: "4B, firm. Or press harder", hand: "Short strokes, close together. Then lift out the brightest spots with an eraser.", tone: [4, 4] }],
  ]),
  sketch("figures", "hard", "eye", "Eye", "All of it together", "Soft skin, sharp light and the darkest darks.", "a close-up of one open eye, with the inner corner on the left", [
    ["Start very lightly. Draw a line across and a line down the middle, then a wide lemon shape over them.", "a light line across, a light line down the middle, and a wide lemon shape with a point at each side", undefined, { pencil: "HB, barely touching", hand: "The top curves up more than the bottom. The two lines will disappear later." }],
    ["Draw a big circle in the middle, its top tucked under the lid. Then a small one inside, and a tiny window for the light.", "a big circle in the middle of the eye, a small circle in its centre, and a tiny window shape at the upper left", undefined, { pencil: "HB, light", hand: "Turn the page as you go. A curve is easier to pull than to push." }],
    ["Now the lids. Draw a long fold above the eye, and a thin rim just below the eye. Then rub out the two straight lines.", "a long curved fold above the eye, and a thin second line just under the lower lid", undefined, { pencil: "HB, light", hand: "One slow line each. Both follow the shape of the eye." }],
    ["The white of the eye isn't really white. Shade both corners lightly, then a soft shadow under the top lid.", "light shading in both corners of the eye, and a soft shadow just under the upper lid", true, { pencil: "2B, very light", hand: "Small circles with the side of the lead. Leave the middle nearly white.", tone: [1, 1] }],
    ["Fill the small circle dark, but not the window. Then draw thin lines from the dark circle to the big one, and darken its edge.", "a very dark small circle with a white window, thin lines running out from it, and a dark edge around the big circle", true, { pencil: "4B for the dark, 2B for the lines", hand: "Quick strokes that start dark and lift off, like spokes on a wheel.", tone: [2, 4], quick: true }],
    ["Shade the skin. Go darker along the fold and near the inner corner, and let the rest fade into the paper.", "soft shading on the skin around the eye, darker along the fold and near the inner corner", true, { pencil: "2B, light", hand: "Soft layers that follow the lids. Leave the lid itself lighter.", tone: [1, 3] }],
    ["Last step, the lashes. Start each one at the lid, curve it up and out, and lift off. Then short ones below.", "curved lashes along the upper lid, and short lashes under the eye", true, { pencil: "4B, sharp", hand: "Quick flicks, in little groups. The longest are at the outer side.", tone: [4, 4], quick: true }],
  ], "And the eye is done. Hold it up and look at it from a little further away."),
];
export const drawing = (id: unknown) => DRAWINGS.find((d) => d.id === id);
