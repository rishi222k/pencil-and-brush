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
  { id: "people", title: "People", about: "Heads, hands and bodies, built from the same simple shapes." },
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
    ["Let's warm up your hand. Draw a row of slanted lines at the top. One quick stroke for each.", "a row of slanted lines across the top of the page", undefined, { pencil: "HB, light", hand: "Move from the elbow, not the fingers. Quick works better than careful." }],
    ["Under that, draw a row of S curves. Press at the start, then lift off.", "a row of S-shaped curves under the slanted lines", undefined, { pencil: "HB, light", hand: "One smooth stroke for each. Look at where it ends, not at the tip." }],
    ["Now a row of circles. Draw each one in one go. Keep them about the same size.", "a row of circles under the curves", undefined, { pencil: "HB, light", hand: "Circle in the air first, then let the pencil down while you're still moving." }],
    ["Last step. Draw a row of ovals. Lean them all the same way.", "a row of tilted ovals at the bottom", undefined, { pencil: "HB, light", hand: "The same round movement, only flatter. Wobbly ones are fine." }],
  ], "That's your hand warmed up. Every sketch you make is built from these four."), corner: "low" },
  sketch("shading", "easy", "shapes", "Shapes", "Solid shapes", "Box, cylinder, cone and pyramid. Almost anything you draw starts from these.", "a page of four solid shapes, drawn with lines only: a box, a cylinder, a cone and a pyramid", [
    ["Let's draw a box, at the upper left. Start with a flat diamond. Add three lines down, and join them.", "a box at the upper left, with a flat diamond on top and two sides under it", undefined, { pencil: "HB, light", hand: "The diamond is flatter than you think. Lines go straight down." }],
    ["Next to it, draw a cylinder, like a can. An oval on top, two lines down, and a curve below.", "a cylinder to the right of the box, with an oval on top and a curved bottom", undefined, { pencil: "HB, light", hand: "Draw the oval in one go. The bottom curve bends just like the front of it." }],
    ["Under the box, draw a cone. Draw two lines down from one point. Join them with a curve.", "a cone under the box, with its point at the top and a curved bottom", undefined, { pencil: "HB, light", hand: "Round off the two bottom corners. Sharp ones make it look flat." }],
    ["Last step. Draw a pyramid next to the cone. Three lines down from one point, then join their ends.", "a pyramid to the right of the cone, with its point at the top and two sides", undefined, { pencil: "HB, light", hand: "Keep the middle line a bit off centre, so one side is wider than the other." }],
  ], "Four solid shapes, and only lines. Look around the room, and you'll see them everywhere."),
  sketch("shading", "easy", "perspective", "Perspective", "Near and far", "One line and one dot, and flat squares turn into boxes.", "a page about perspective, drawn with lines only: one long line with a dot on it, and three boxes whose edges all run to that dot", [
    ["Draw one long line across the page, a little above the middle. Put a dot in the middle of the line.", "one long level line across the page, with a dot in the middle of it", undefined, { pencil: "HB, light", hand: "Swing your whole arm for the long line. A ruler is fine too." }],
    ["Now draw three squares. Two go under the line, one left and one right. One goes above the dot.", "three squares: two under the line, on the left and on the right, and one above the line in the middle", undefined, { pencil: "HB, light", hand: "Sides straight up and down. About the same size is close enough." }],
    ["Take the two lower squares. Draw light lines from their corners to the dot. Then close each box.", "light lines from the two lower squares to the dot, closed at the back so that both look like boxes", undefined, { pencil: "HB, barely touching", hand: "Skip any line that would cross its own square. Watch the dot." }],
    ["Last step. Do the same with the top square. Start from its bottom corners.", "two light lines from the top square to the dot, closed by a short level line", undefined, { pencil: "HB, a little firmer", hand: "Level lines stay level. Then go over the edges you can see." }],
  ], "One dot, and three flat squares turned into boxes. That's how perspective works."),
  { ...sketch("shading", "easy", "shades", "Shades", "Light to dark", "Four greys and a slow change. All shading is made of these.", "four small boxes in a row that go from white to very dark, with a long shaded strip under them", [
    ["Draw a long box across the page. Split it into four parts.", "a long box, split into four", undefined, { pencil: "HB, light", hand: "No ruler needed. A little crooked is fine." }],
    ["Leave the first box white. Fill the last box, on the right. Make it really dark.", "the box on the right filled in very dark", true, { pencil: "4B, firm. Or press harder", hand: "Short strokes, close together, in two or three layers. One hard layer looks scratchy.", tone: [4, 4] }],
    ["Now fill the two in the middle. First a light grey, then a darker one.", "a light grey in the second box and a darker grey in the third", true, { pencil: "2B. Or your HB on its side", hand: "Same pencil, same speed. Only how hard you press changes.", tone: [2, 3] }],
    ["Last step. Shade one long strip under the boxes. Start white, and slowly go dark.", "a long strip under the boxes that goes slowly from white to dark", true, { pencil: "2B, light to firm", hand: "Start with almost no weight on the pencil, and press a tiny bit more as you go.", tone: [1, 4] }],
  ], "Those are all the shades you need. Shading is only putting them in the right places."), corner: "low" },
  sketch("shading", "easy", "box", "Box", "Three clear shades", "White, grey and dark, and a flat shape turns solid.", "a box standing on a table, seen from a corner and a little from above, with its shadow falling to the right", [
    ["Draw a light plus, wide and low. Join its ends into a diamond. Add three lines down, and join those too.", "a flat diamond on top, drawn over a light plus, and two sides under it", undefined, { pencil: "HB, light", hand: "The plus sets the size, and it disappears later. The three lines down are about the same length." }],
    ["Rub out the plus. The light comes from the upper left. Leave the top white. Shade the left side light grey.", "a light, even grey on the left side, and a white top", true, { pencil: "2B, light. Or your HB on its side", hand: "Rub out the plus first. Then one even grey, with all your strokes going the same way.", tone: [1, 2] }],
    ["Now shade the right side, much darker. Keep the edge between the two sides sharp.", "a much darker right side, with a sharp edge between the two sides", true, { pencil: "2B, a little firmer", hand: "Go over it two or three times. It's better than pressing hard once.", tone: [3, 3] }],
    ["Last step. Draw the shadow on the table, on the right. Make it darkest next to the box.", "a shadow on the table to the right of the box, darkest where it touches", true, { pencil: "2B, then 4B at the edge", hand: "Flat strokes, along the table. Let it fade as it moves away.", tone: [2, 4] }],
  ], "That's your box done. Hold it up and look at it from a little further away."),
  sketch("shading", "medium", "ball", "Ball", "Making it round", "The same light, on something round. Every sketch after this uses it.", "a ball on a table, with light from the upper left and its shadow falling to the right", [
    ["Draw a light plus. Now draw a big circle that touches all four ends. Leave room on the right for a shadow.", "one big circle, drawn over a light plus", undefined, { pencil: "HB, barely touching", hand: "The plus keeps the circle round, and it disappears later. Go loosely, from the whole arm." }],
    ["Rub out the plus. The light comes from the upper left. Shade the lower right with a light grey, like a thick moon.", "one flat grey along the lower right of the ball, shaped like a moon", true, { pencil: "2B, light. Or your HB on its side", hand: "Rub out the plus first. Then let your strokes bend with the ball, all one grey.", tone: [2, 2] }],
    ["Now make it round. Add soft layers, lighter each time. Leave one spot white.", "shading that goes softly from dark at the lower right to light at the upper left, with one small white spot", true, { pencil: "2B, very light", hand: "Many light layers. Each one starts at the dark side and reaches a little further.", tone: [1, 3] }],
    ["Last step. Draw the shadow on the table, on the right. Make it darkest under the ball.", "a shadow on the table to the right, very dark right under the ball", true, { pencil: "4B, firm. Or press harder", hand: "Flat strokes for the table. Keep the darkest line thin.", tone: [2, 4] }],
  ]),
  // People: the shapes from Shading 101, put together. Quick to draw, and only a little shading at the end.
  sketch("people", "medium", "heads", "Heads", "One head, three angles", "A ball, a flat side and a jaw. Turn the ball, and the whole head turns with it.", "a page of three simple heads built from flat planes, like helmets: one from the front, one from the side and one turned a little", [
    ["Start with three light circles. Two at the top, one below. Each one becomes a head.", "three circles on the page, two beside each other at the top and one below them", undefined, { pencil: "HB, barely touching", hand: "Go round twice if it helps. Leave room under each one for a jaw." }],
    ["Now show where each face looks. Draw a curved line across, for the brows. Draw another one down the middle.", "a curved line across and a curved line down on each circle", undefined, { pencil: "HB, light", hand: "From the front they're nearly straight. The more a head turns, the more they bend." }],
    ["Draw a jaw under each circle. Use straight strokes, down to the chin. Add two lines for the neck.", "a jaw and a chin under each circle, and two lines for each neck", undefined, { pencil: "HB, light", hand: "The chin sits on the line down the middle. From the side, the jaw runs back up to the ear." }],
    ["Make the side of each head flat, and add a small ear. Draw a wedge for the nose, and a line for the mouth.", "a flat side with an ear on the heads, and a simple wedge for the nose with a short line for the mouth", undefined, { pencil: "HB, light", hand: "Think of a helmet. The front and the side meet in one hard edge." }],
    ["Last step. Go around each head with short straight strokes. Then shade the side, and under the jaw.", "a dark outline around all three heads, and grey strokes on the side and under the jaw", true, { pencil: "2B, light. Or your HB on its side", hand: "Press at the corners: the brow, the cheek, the jaw and the chin. The light lines can stay.", tone: [1, 2] }],
  ], "One head, from three angles. Now you can turn a face any way you like."),
  sketch("people", "medium", "hand", "Hand", "The famous hard one", "A box, four tubes and a wedge. That's all a hand is, before the outline.", "an open left hand held upright with the palm facing the viewer, the thumb pointing out to the left", [
    ["Look at your left palm. Draw it as a box, wider at the top. Add two lines below, for the wrist.", "a box-like palm, a bit wider at the top, with two short lines under it for the wrist", undefined, { pencil: "HB, barely touching", hand: "The top edge is a curve, not a straight line. It's highest under the middle finger." }],
    ["Draw four light tubes on top, for the fingers. Add two short lines across each one, for the joints.", "four finger tubes standing on top of the palm, each with two short lines across it", undefined, { pencil: "HB, light", hand: "The middle one is the longest. The little one is short, and stands a bit apart." }],
    ["Now the thumb. Start low, on the left side. Draw a wedge, then two short parts going up and out.", "a thumb on the left side of the palm: a wedge and two short parts", undefined, { pencil: "HB, light", hand: "It leaves the palm near the wrist, not near the fingers." }],
    ["Now the real outline, a bit darker. Use short straight strokes. Turn a corner at every joint.", "one dark outline around the fingers, the thumb, the palm and the wrist", undefined, { pencil: "HB, a little firmer", hand: "Quick strokes, finger by finger. The light lines under it can stay, they look good." }],
    ["Last step. Rub out the box and the tubes. Draw the creases and the big palm lines. Then shade the right side with quick strokes.", "creases on the fingers, the big lines in the palm, and grey strokes on the right side", true, { pencil: "2B, light. Or your HB on its side", hand: "Keep the creases short and thin. For the grey, loose strokes that all go one way.", tone: [1, 2] }],
  ], "And that's a hand, the thing everyone finds hard. Next time, draw your own."),
  sketch("people", "hard", "body", "Body", "One line of movement", "One long curve first, and the whole body dances along it.", "a full figure of a dancer standing on one leg, one arm swept up and the other out to the side, in simple fitted clothes", [
    ["Draw a small oval near the top, for the head. Next to it, draw one long curve down to the foot.", "a small oval near the top, and one long curve beside it, from the top down to the bottom of the page", undefined, { pencil: "HB, barely touching", hand: "Swing it from the shoulder, in one go. This curve is the whole dance." }],
    ["Draw a block on the curve, for the ribs. Below it, a smaller one for the hips. Tilt it the other way.", "a block for the ribs on the curve, and a smaller tilted block for the hips under it", undefined, { pencil: "HB, light", hand: "Tilt them opposite ways. The gap between them is the waist." }],
    ["Now the arms and legs. Draw them as thin tubes. Put a small circle at every joint.", "two arms and two legs as thin tubes, with small circles at the joints", undefined, { pencil: "HB, light", hand: "Upper and lower leg are nearly the same length. So are the two halves of an arm." }],
    ["Now the real outline, a bit darker. Use long straight strokes. Turn a corner at the hips and the knees.", "a dark outline around the whole body, the arms and the legs", undefined, { pencil: "HB, a little firmer", hand: "Where one side of a leg bends, keep the other side straight. The light lines can stay." }],
    ["Last step. Rub out the tubes and circles. Shade the right side with quick strokes. Add a few folds, and a shadow under the foot.", "grey strokes along one side of the body, a few folds in the clothes, and a small shadow under the foot", true, { pencil: "2B, light. Or your HB on its side", hand: "Loose strokes, all going one way. Leave the side facing the light white.", tone: [1, 3] }],
  ], "A whole body, and it moves. Hold it up and look at it from a little further away."),
  sketch("figures", "medium", "pear", "Pear", "Light and shadow", "One light, one dark side, and a flat shape turns solid.", "a pear standing on a table, with a short stem on top and its shadow falling to the right", [
    ["Start very lightly. Draw a big circle near the bottom. Add a smaller one on top, so they overlap.", "a big circle, and a smaller circle above it that overlaps it", undefined, { pencil: "HB, barely touching", hand: "Loose strokes from the whole arm. Go round twice if it helps." }],
    ["Now draw one outline around both circles. Curve it in at the neck. Add a short stem on top.", "one smooth outline around both circles, narrow at the top and wide at the bottom, and a short stem", undefined, { pencil: "HB, light", hand: "One slow line. Rub out the circles as you go." }],
    ["Rub out the two circles. Time to shade. The light comes from the upper left. Put a light grey on the right side, and on the table.", "one flat grey down the right side of the pear, and a grey shadow on the table to the right", true, { pencil: "2B, light. Or your HB on its side", hand: "Use the side of the lead, all one grey. The shadow on the table is a flat, thin shape.", tone: [2, 2] }],
    ["Now make it round. Bring the grey across in soft layers, lighter each time. Leave one spot white.", "shading that goes softly from dark on the right to light on the left, with one small white spot", true, { pencil: "2B, very light", hand: "Many light layers. Each one starts at the dark side and reaches a little further.", tone: [1, 3] }],
    ["Last step, the darkest parts. Press harder under the pear, low on the right side, and on the stem.", "a very dark shadow where the pear touches the table, a darker lower right side, and a dark stem", true, { pencil: "4B, firm. Or press harder", hand: "Short strokes, close together. Then dab the bright spot clean with an eraser.", tone: [4, 4] }],
  ]),
  { ...sketch("figures", "medium", "feather", "Feather", "Quick strokes", "A stroke that presses, sweeps and lifts off.", "a single feather, with its bare stem at the lower left and its tip at the upper right", [
    ["Start very lightly. Draw a long curve up to the right. Add a long leaf shape around it. Leave the bottom bare.", "one long curved line rising to the upper right, and a long leaf shape around its upper part", undefined, { pencil: "HB, barely touching", hand: "One sweep from the shoulder. Try it in the air first." }],
    ["Now the real edge. Follow the leaf shape. Cut in a few thin gaps, like a real feather.", "the edge of the feather with a few thin gaps cut into it, and the middle line now a thin stem", undefined, { pencil: "HB, light", hand: "Each gap slants back down towards the middle line." }],
    ["Rub out the leaf shape. Fill the feather with quick strokes. Start at the middle line, sweep out to the edge, and lift off.", "many thin strokes from the middle line out to the edge, on both sides", true, { pencil: "HB, sharp", hand: "Press at the start and lift at the end. Quick works better than careful.", tone: [2, 2], quick: true }],
    ["Add a second layer. Use short strokes, close to the middle line. It should get darker there.", "a second layer of shorter strokes, darker close to the middle line", true, { pencil: "2B, light", hand: "The same quick strokes, about half as long.", tone: [3, 3], quick: true }],
    ["Last step. Add a few dark bands. Darken the tip. Put some loose fluff at the bottom.", "dark bands across the feather, a dark tip, and loose wispy lines at the bottom", true, { pencil: "4B. Or press harder", hand: "Build each band from the same quick strokes. The fluff can curl any way it likes.", tone: [4, 4], quick: true }],
  ]), corner: "left" },
  sketch("figures", "hard", "shell", "Shell", "Round forms", "Lines that bend around a shape, and soft layers.", "a spiral sea shell lying on a table, with its tip at the upper left and its opening at the lower right", [
    ["Start very lightly. Draw a big oval for the body. Add a cone up to the tip, and a small oval for the opening.", "the big oval, the cone up to the tip, and the smaller oval at the lower right", undefined, { pencil: "HB, barely touching", hand: "Loose strokes from the whole arm. These lines will disappear later." }],
    ["Now draw the real outline over those shapes. Add a few slanted lines near the tip, for the rings.", "the outline with its pointed tip, the slanted lines between the rings, and the opening with its thin rim", undefined, { pencil: "HB, light", hand: "One slow line. Rub out the ovals as you go." }],
    ["Rub out the first shapes. Next, the ribs. Draw curved lines down the shell. Bend them with its shape.", "curved ribs that run down the round body", undefined, { pencil: "HB, light", hand: "Bend each line with the shell. Leave more room in the middle." }],
    ["Time to shade. Put a light grey on the lower right, inside the opening, and on the table.", "one flat grey on the lower right of the body, inside the opening and on the table", true, { pencil: "2B, light. Or your HB on its side", hand: "Use the side of the lead, all one grey. The shadow on the table is a flat, thin shape.", tone: [2, 2] }],
    ["Now make it look round. Go darker towards the lower right. Leave the upper left bright.", "shading that goes softly from light at the upper left to dark at the lower right", true, { pencil: "2B, a little firmer each time", hand: "Many light layers, following the ribs. Never one hard one.", tone: [1, 3] }],
    ["Last step, the darkest parts. Press harder inside the opening, between the rings, and under the shell.", "a very dark opening, dark seams, and a dark shadow where the shell touches the table", true, { pencil: "4B, firm. Or press harder", hand: "Short strokes, close together. Then lift out the brightest spots with an eraser.", tone: [4, 4] }],
  ]),
  sketch("figures", "hard", "eye", "Eye", "All of it together", "Soft skin, sharp light and the darkest darks.", "a close-up of one open eye, with the inner corner on the left", [
    ["Start very lightly. Draw a line across, and a line down. Draw a wide lemon shape over them.", "a light line across, a light line down the middle, and a wide lemon shape with a point at each side", undefined, { pencil: "HB, barely touching", hand: "The top curves up more than the bottom. The two lines will disappear later." }],
    ["Draw a big circle in the middle. Hide its top under the lid. Add a small circle inside, and a tiny window for the light.", "a big circle in the middle of the eye, a small circle in its centre, and a tiny window shape at the upper left", undefined, { pencil: "HB, light", hand: "Turn the page as you go. A curve is easier to pull than to push." }],
    ["Now the lids. Draw a long fold above the eye, and a thin rim below it. Rub out the two straight lines.", "a long curved fold above the eye, and a thin second line just under the lower lid", undefined, { pencil: "HB, light", hand: "One slow line each. Both follow the shape of the eye." }],
    ["Shade both corners of the eye, very lightly. Then add a soft shadow under the top lid.", "light shading in both corners of the eye, and a soft shadow just under the upper lid", true, { pencil: "2B, very light", hand: "Small circles with the side of the lead. Leave the middle nearly white.", tone: [1, 1] }],
    ["Fill the small circle dark. Leave the window white. Draw thin lines out to the big circle, then darken its edge.", "a very dark small circle with a white window, thin lines running out from it, and a dark edge around the big circle", true, { pencil: "4B for the dark, 2B for the lines", hand: "Quick strokes that start dark and lift off, like spokes on a wheel.", tone: [2, 4], quick: true }],
    ["Shade the skin around the eye. Go darker along the fold, and near the inner corner. Let the rest fade out.", "soft shading on the skin around the eye, darker along the fold and near the inner corner", true, { pencil: "2B, light", hand: "Soft layers that follow the lids. Leave the lid itself lighter.", tone: [1, 3] }],
    ["Last step, the lashes. Start at the lid, curve up and out, then lift off. Add short ones below.", "curved lashes along the upper lid, and short lashes under the eye", true, { pencil: "4B, sharp", hand: "Quick flicks, in little groups. The longest are at the outer side.", tone: [4, 4], quick: true }],
  ], "And the eye is done. Hold it up and look at it from a little further away."),
];
/** A step without the words about rubbing out, for whoever checks the page. Lines that are gone leave nothing to look for, and one that is still there holds nobody up. */
export const toDraw = (say: string) => say.replace(/Rub out [^.]*\.\s*/, "").trim();
export const drawing = (id: unknown) => DRAWINGS.find((d) => d.id === id);
