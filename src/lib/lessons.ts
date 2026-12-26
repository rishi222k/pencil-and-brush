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
export type Level = 0 | 1 | 2;
export type Drawing = {
  id: string;
  title: string;
  /** Plain words for the models. */
  subject: string;
  level: Level;
  rating: number;
  stages: Stage[];
  done: string;
  /** "book" lessons have a picture for every step. "life" starts from something real in front of the learner. */
  from: "book" | "life";
};

const book = (id: string, title: string, subject: string, level: Level, rating: number, stages: [say: string, compare: string, tidy?: true, how?: Stage["how"]][]): Drawing => ({
  id, title, subject, level, rating, from: "book", done: `And that's your ${title.toLowerCase()}. Hold it up and look at it from a little further away.`,
  stages: stages.map(([say, compare, tidy, how]) => ({ say, compare, ...(tidy && { tidy }), ...(how && { how }) })),
});

/**
 * The steps and their pictures come from E. G. Lutz, "What to Draw and How to Draw It" (1913), which is in the public domain.
 * They are fixed, so everyone learns the same drawing the same way. Models only watch, compare and speak.
 * The pictures are cut by scripts/cut_lessons.py. The words are ours.
 * The Shell is our own drawing, made by scripts/draw_shell.py. Its steps follow the order drawing lessons share, such as Guptill's
 * "Sketching and Rendering in Pencil" (1922): light shapes, outline, one even grey for the shadow side, soft layers, darkest darks.
 */
export const BOOK: Drawing[] = [
  book("fish", "Fish", "a fish seen from the side", 0, 420, [
    ["Two long curves that cross near the tail. Leave the front open, and put the eye up near the nose.", "how the two curves cross near the tail, how fat the body is, and where the eye sits"],
    ["Close the tail and the mouth. Then draw one curve behind the eye for the gill.", "the closed tail, the mouth, and the gill curve behind the eye"],
    ["Now the fins. A spiky row on top, small ones below, and one on its side.", "where the fins sit on the body"],
    ["Small curved marks for scales. Press harder on the top fin and around the mouth.", "the scales, and the darker top fin and mouth"],
  ]),
  book("mouse", "Mouse", "a mouse with its tail curled under it", 0, 470, [
    ["One line, like a long hairpin. Straight on top, round at the end, then wavy on the way back.", "the straight top, the round turn at the right, and the wavy return"],
    ["Put a big round hill on top. Let it come down to a point on the left, and add the eye.", "the height of the hill, the pointed nose on the left, and where the eye sits"],
    ["Two ears near the nose, and tiny feet under the body.", "the place and size of the ears and feet"],
    ["Whiskers from the nose. Then make the tail thicker and shade the ears a little.", "the whiskers and the thicker tail"],
  ]),
  book("shell", "Shell", "a spiral sea shell lying on a table, with its tip at the upper left and its opening at the lower right", 0, 490, [
    ["Start very lightly. Draw one big oval for the body, a cone going up to the tip, and a smaller oval for the opening.", "the big oval, the cone up to the tip, and the smaller oval at the lower right", undefined, { pencil: "HB, barely touching", hand: "Loose strokes from the whole arm. These lines will disappear later." }],
    ["Now draw the real outline over those shapes. Then add a few slanted lines across the top, for the rings.", "the outline with its pointed tip, the slanted lines between the rings, and the opening with its thin rim", undefined, { pencil: "HB, light", hand: "One slow line. Rub out the ovals as you go." }],
    ["Next, the ribs. Draw curved lines down the shell, and let them bend with its shape.", "curved ribs that run down the round body", undefined, { pencil: "HB, light", hand: "Bend each line with the shell. Leave more room in the middle." }],
    ["Time to shade. Use one even grey on the lower right of the body, inside the opening, and on the table.", "one flat grey on the lower right of the body, inside the opening and on the table", true, { pencil: "2B, light. Or your HB on its side", hand: "Tilt the pencil and use the side of the lead. Keep it all the same grey." }],
    ["Now let's make it look round. Go darker in soft layers towards the lower right, and leave the upper left bright.", "shading that goes softly from light at the upper left to dark at the lower right", true, { pencil: "2B, a little firmer each time", hand: "Many light layers, following the ribs. Never one hard one." }],
    ["Last step, the darkest parts. Go deep inside the opening, between the rings, and right under the shell.", "a very dark opening, dark seams, and a dark shadow where the shell touches the table", true, { pencil: "4B, firm. Or press harder", hand: "Short strokes, close together. Then lift out the brightest spots with an eraser." }],
  ]),
  book("chick", "Chick", "a small chick standing", 0, 520, [
    ["One circle, about the size of a coin. That is the head.", "how round the circle is"],
    ["A short curve from the lower left of the circle. It will become the back.", "where the short curve leaves the circle, and its direction"],
    ["Carry that curve down and around to make the body, like a deep bowl. Add the eye.", "the size of the body against the head, and where the eye sits"],
    ["A small open beak, a curved wing, and two slanted legs.", "the place of the beak, the wing and the two legs"],
    ["Give it toes. Then add dark marks on the wing and the tail.", "the feet, and the dark marks on the wing and tail"],
  ]),
  book("cat", "Cat", "a cat sitting up, seen from the side", 0, 590, [
    ["Very lightly, draw a square and cut it into four. You will rub this out later.", "whether the shape is square and cut into four equal parts"],
    ["A smaller square on top, hanging a little past the left side. That is the head.", "the size of the small square against the big one, and how far it hangs past the left"],
    ["Now the cat. Ears in the top corners, down the chest, then one long curve for the back.", "the ears, the line of the chest, and the long curve of the back"],
    ["Rub out the squares. Check that the outline still looks like a cat.", "whether the outline is clear and closed without the squares", true],
    ["Eyes, nose and whiskers. Then the curve of the back leg, and a few stripes.", "the face inside the head, and the curve of the back leg"],
  ]),
  book("frog", "Frog", "a frog facing you", 0, 650, [
    ["Two big round eyes joined by a small line, and a wide frown under them.", "whether the eyes are level and the same size, and how wide the frown is"],
    ["Draw the body around them. Narrow at the top, wide and heavy at the bottom.", "how much wider the bottom of the body is than the top"],
    ["A curve down each side for the legs, and feet with spread toes.", "whether the two legs match, and where the feet sit"],
    ["Two bent lines inside the belly for the front legs. Then two dots for the nose.", "the bend of the front legs inside the belly"],
    ["Shade under the belly and along its sides. Keep the middle light.", "where the shading is, and whether the middle stays light"],
  ]),
  book("rabbit", "Rabbit", "a rabbit sitting, seen from the side", 1, 720, [
    ["Two long ears, like narrow leaves that almost touch at the bottom.", "the length and lean of the two ears"],
    ["From the ears, one curve for the head. Stop at the chin.", "the size of the head against the ears"],
    ["A long back that rises and falls, and ends in a round tail.", "the arch of the back, and where the tail sits"],
    ["Close the chest, then one flat line under the body for the ground.", "the chest and the flat line under the body"],
    ["The eye and the nose. Then the curve of the back leg, and a small front paw.", "where the eye sits, and the curve of the back leg"],
    ["Whiskers, dark ears, and a few short strokes of fur.", "the whiskers and the darker ears"],
  ]),
  book("road", "The road home", "a house among trees with a winding road", 1, 770, [
    ["Two slopes meet. One falls to the right, the other climbs.", "the direction of the two slopes, and where they meet"],
    ["A light dotted line up to the top right corner. The trees will follow it.", "where the dotted line starts and ends"],
    ["A small house where the slopes meet, with its roof under the dotted line. One tall line beside it.", "the size and place of the house, and the tall line beside it"],
    ["Two winding lines for the road. It gets wider as it comes toward you. Then flat hills far behind.", "whether the road widens toward the bottom, and how it bends"],
    ["Follow the dotted line with a bumpy edge of trees. Add the tall tree by the house.", "the bumpy edge of the trees, and the tall tree"],
    ["Fill the trees in dark, and leave the house white. That is what makes it stand out.", "the dark trees against the white house"],
  ]),
  book("hen", "Hen", "a hen standing, seen from the side", 1, 820, [
    ["A small round head with an eye, and one line sweeping back for the neck.", "the size of the head, and the sweep of the neck"],
    ["One big bowl for the belly. Start under the head and swing up on the right.", "how deep and wide the belly is against the head"],
    ["Join the neck to the tail with a dip for the back. Then round off the tail.", "the dip of the back and the height of the tail"],
    ["The comb, the beak, a curve for the wing, and the start of two legs.", "where the legs begin under the body, and the wing curve"],
    ["Toes, tail feathers, and a few feathers on the wing.", "the feet, and the direction of the tail feathers"],
    ["Short strokes on the neck, the wing and under the tail. Leave the belly white.", "where the short strokes are, and whether the belly stays white"],
  ]),
  book("owl", "Owl", "an owl on a branch, facing you", 1, 870, [
    ["A dotted line straight down. Across the top, a wide V, with a small diamond where it crosses. That is the beak.", "whether the two sides of the V match around the dotted line, and where the diamond sits"],
    ["One curve down each side. They meet at the bottom, like the tip of a leaf.", "whether the two sides match, and how wide the body is against its height"],
    ["A shallow curve closes the top of the head. Then two lines across for the branch.", "the top of the head, and how low the branch is"],
    ["Rub out the dotted line. Two big loops beside the beak for the face, and a short tail under the branch.", "whether the two loops match, and the tail under the branch"],
    ["The eyes, big and round, with a dark middle. Then the feet on the branch.", "whether the eyes are level and the same size"],
    ["Strokes that spread out from the eyes, dark ear tufts, and small curved marks down the chest.", "the strokes around the eyes, and the marks on the chest"],
  ]),
  book("squirrel", "Squirrel", "a squirrel sitting up with a nut", 1, 930, [
    ["A small curl, almost a circle. That is the head.", "how round the curl is, and where it is open"],
    ["From the curl, the back swings down and around into a bigger curl. That is the leg.", "the swing of the back, and the size of the big curl against the small one"],
    ["One long wave on the left for the tail. It runs down, then along the ground.", "the height of the tail against the body, and its wave"],
    ["Ears, eye and nose. Then two small arms reaching forward.", "where the ears, the eye and the arms sit"],
    ["A nut in its paws, the line of the belly, and a back foot. Then short curved hairs on the tail.", "the nut at the mouth, the belly, and the hairs on the tail"],
    ["Whiskers, and darker fur on the tail and the belly.", "the whiskers and the darker fur"],
  ]),
  book("swan", "Swan", "a swan swimming", 1, 980, [
    ["One line like a question mark, with a small hook at the bottom.", "the curl at the top, and the long sweep down to the hook"],
    ["A second line beside it makes the neck. Add the eye, and a short slanted line for the beak.", "whether the neck stays an even width, and the slant of the beak"],
    ["A long arch for the wing, and an almost flat line under the body.", "the arch of the wing, and the length of the body"],
    ["Feathers step down the end of the wing. Then a small pointed tail.", "the steps of the wing feathers, and the pointed tail"],
    ["Build the beak around its line. One foot trails behind, below the body.", "the shape of the beak, and where the foot trails"],
    ["A dark beak, rows of feathers, and ripples in the water.", "the dark beak, the rows of feathers, and the ripples"],
  ]),
  book("crane", "Crested crane", "a tall crane standing, seen from the side", 2, 1040, [
    ["One line, almost an S. A small curl for the head, a long neck, then a sweep out to the right.", "the curl of the head, and how the long line bends"],
    ["An arched line from the neck to the tail. The body is a leaf that leans.", "the lean of the body and how narrow it is"],
    ["A long straight beak, the edge of the wing, and two straight legs.", "the length of the beak against the head, and where the legs stand"],
    ["A second line gives the neck its width. Join the legs to the body, and start the feet.", "whether the neck stays thin and even, and how the legs join the body"],
    ["Spread the toes. Then three straight lines on the head for the crest.", "the toes, and the direction of the three crest lines"],
    ["Short feathers where the neck meets the chest.", "where the short feathers sit on the chest"],
    ["A fan of fine lines for the crown, a dark patch on the head, and dark tail feathers.", "the fan of the crown, and the dark tail"],
  ]),
  book("elephant", "Elephant", "an elephant standing, seen from the side", 2, 1100, [
    ["One long line. It makes the ear, goes over the head, and runs down the trunk to a small curl.", "the size of the ear, and the long curve of the trunk"],
    ["A big egg behind the ear for the body. It is wider than you expect.", "the size of the body against the head"],
    ["Four legs, each made of two straight lines.", "where the legs stand under the body, and their length"],
    ["A pointed tusk, and a curved foot under each leg.", "the direction of the tusk, and the feet"],
    ["The eye, the inside edge of the trunk, the belly, and a thin tail.", "where the eye sits, and the width of the trunk"],
    ["Wrinkles on the trunk, a dark edge on the ear, and shadows on the legs.", "where the shadows fall"],
  ]),
  book("pelican", "Pelican", "a pelican made of straight lines", 2, 1170, [
    ["Lightly, a box that leans to the right. Add a flat line near the top, one near the bottom, and one upright.", "how far the box leans, and where the inside lines cross it"],
    ["Inside it, a square head, a straight back, and a foot under the upright line.", "the square head at the top, and the slant of the back"],
    ["A long beak that breaks out of the box, and a pointed tail.", "the length of the beak, and the points of the tail"],
    ["Rub out the box. Draw the folded wing and two flat feet.", "the straight edges of the folded wing, and the feet"],
    ["Dark strokes along the wing, a pouch under the beak, and a tuft behind the head.", "the direction of the wing strokes, and the pouch"],
  ]),
  book("horse", "Horse", "the head of a horse", 2, 1250, [
    ["Lightly, a triangle with three equal sides.", "whether the three sides are equal"],
    ["Make both long sides firm. One slanted line inside for the jaw. Then light lines at the top for the neck and ear.", "the slant of the jaw line, and where it meets the left side"],
    ["Two pointed ears at the top. Then cut off the bottom right corner for the nose.", "the height and lean of the ears, and the cut corner"],
    ["Round the forehead and place the eye. Then shape the mouth and the top of the mane.", "where the eye sits between the ears and the nose, and the shape of the mouth"],
    ["Rub out the triangle. Draw the nostril, the eyelid, and a dark shadow behind the jaw.", "the nostril, and the dark shadow behind the jaw"],
    ["Long strokes for the mane, and soft shading down the cheek.", "the direction of the mane, and the soft shading"],
  ]),
  book("bulldog", "Bulldog", "the face of a bulldog", 2, 1340, [
    ["A dotted line down the middle. Two round eyes the same distance from it, and a small nose lower down.", "whether the eyes are level and evenly spaced from the middle line"],
    ["A big arch over the nose, like a horseshoe.", "whether the arch is even on both sides"],
    ["Heavy brows over the eyes. They dip in the middle.", "whether the two brows match"],
    ["Two hanging cheeks that meet under the nose.", "whether the cheeks hang to the same height"],
    ["Now the head around it. Flat on top, wide at the sides.", "the flat top, and whether both sides are equally wide"],
    ["A folded ear on each corner, and a small chin.", "whether the ears match in size and height"],
    ["Folds on the forehead and beside the mouth. Add two small teeth.", "the folds beside the mouth, and whether they match"],
    ["Shade the folds and the ears. Finish with dots on the cheeks.", "where the darkest folds are"],
  ]),
];

/** Drawing something real. The learner shows it to the camera first, so there is no picture to copy. */
export const MUG: Drawing = {
  id: "mug", title: "A mug on your table", subject: "a mug", level: 0, rating: 700, from: "life",
  done: "Hold your drawing next to the mug. You drew what you saw, not what you know.",
  stages: [
    { say: "Before you draw, look. Is it taller than it is wide? Mark the height and width with four small dots.", compare: "the height compared with the width, marked by dots or light lines" },
    { say: "Join your dots into the body. Keep the line light, and watch how the sides lean.", compare: "the proportions of the body and the angle of its two sides" },
    { say: "Now the rim. You know it is round, but how flat does it look from here?", compare: "how flat or round the oval of the rim is" },
    { say: "Find where the handle begins and ends. Compare it with the rim before you draw it.", compare: "where the handle joins the body at the top and bottom, and how far it sticks out" },
    { say: "Half close your eyes. Find the darkest part, and shade only that.", compare: "where the darkest area is" },
  ],
};
/** Opt-in practice until a beginner has tried the first technique lesson. Keep the book and unlock order unchanged. */
export const PRACTICE: Drawing[] = [
  book("feather", "Feather", "a curved feather with gaps between its barbs", 1, 770, [
    ["Sweep a thin shaft up to the right. Leave a little bare stem at its foot.", "a gently curving shaft with its tip at the upper right"],
    ["Curve a narrow edge up the right side. Let it taper into the tip.", "the slim vane on the right, meeting the tip"],
    ["Give the other side more room. Break the edge with two narrow notches.", "a wider left vane, with small gaps towards the shaft"],
    ["Flick short lines out from the shaft towards the tip. Leave slivers of paper between groups.", "the direction of the slanting barbs on both sides"],
  ]),
  book("sprig", "Leafy sprig", "a brush-painted sprig with pairs of leaves", 0, 530, [
    ["Use the very tip of a damp round brush. Pull a thin stem up in one easy curve.", "one thin bent stem"],
    ["Press the side of the brush above the stem. Lift to leave the tip of one leaf.", "one tapering leaf at the very top of the stem"],
    ["Turn the paper if it helps. Press and lift to make a pair of leaves just below the first.", "two leaves pointing out and up from the stem"],
    ["Press a little farther down the brush for two larger leaves below.", "a wider pair of leaves lower down, with gaps between the pairs"],
  ]),
  book("blossom", "Five petals", "a brush flower with five petal impressions and a leaf", 1, 830, [
    ["With a round brush, touch down once for the centre. Press and lift above it for the first petal.", "a small centre and one upright petal"],
    ["Turn the page and press twice more. Keep the narrow ends close to the centre.", "two petals spreading to either side of the first"],
    ["Fill the space below with the last two petals. Leave a little light between them.", "five petals around the centre with gaps between them"],
    ["Stand the brush on its point for a fine stem. Press the side once for a leaf.", "a narrow curved stem and a single leaf"],
  ]),
  { ...book("kana", "Kana · カナ", "the name Kana in Japanese katakana, カ then ナ, in dark marker", 0, 580, [
    ["Use a felt-tip marker. Start カ on the left. Go right, bend down, then hook back to the left in one stroke.", "the bent first stroke on the left, ending in a small hook"],
    ["Start above that bar. Cross it and sweep down to the left. That makes ka, カ.", "the second stroke crossing the bar and curving down to the left"],
    ["Leave a gap. Begin ナ on the right with a level stroke from left to right.", "a separate horizontal bar on the right, level with the first bar"],
    ["Start above the new bar, cross it, then curve down and left. Read them together, カナ.", "a descending curve crossing the second bar, and two distinct characters カナ"],
  ]), done: "You wrote カナ. Look at the two bars and the way each curve crosses one." },
];
export const drawing = (id: unknown) => [...BOOK, MUG, ...PRACTICE].find((d) => d.id === id);
