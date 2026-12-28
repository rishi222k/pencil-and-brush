/** The words Saaras should expect while someone draws. It takes up to 50, each up to 64 letters, so every drawing sends its own.
 * They go up with the connection, so they are there before the first word, and again after every reconnect. */
const PENCILS = ["HB", "2B", "4B", "mechanical pencil", "eraser", "shading", "press harder"];
/** What people say in English while they draw. With these, Saaras no longer writes "Gmail like this" for "Do you mean like this?".
 * Nothing in here may move the lesson. Someone murmured while drawing, and it was written down as "Go back". */
const PHRASES = ["you mean like this", "do you mean like this", "like this", "is this right", "how is this", "take a look", "what do you mean", "where does it go"];
/** The parts of each drawing, by the names people use for them. */
export const PARTS: Record<string, string[]> = {
  lines: ["slanted lines", "S curve", "circles", "ovals", "row", "stroke", "slant", "wobbly"],
  shapes: ["box", "cylinder", "cone", "pyramid", "diamond", "oval", "curve", "lid"],
  perspective: ["horizon", "vanishing point", "dot", "square", "corner", "edges", "box", "perspective"],
  shades: ["strip", "boxes", "light grey", "darker grey", "layers", "smudge", "gradient"],
  box: ["box", "lid", "diamond", "plus", "corner", "edge", "left side", "right side", "shadow"],
  ball: ["ball", "sphere", "plus", "circle", "highlight", "white spot", "layers", "shadow"],
  heads: ["brow", "jaw", "chin", "neck", "ear", "nose", "wedge", "mouth", "cheek", "forehead"],
  hand: ["palm", "wrist", "thumb", "finger", "knuckle", "joint", "tube", "wedge", "crease", "little finger"],
  body: ["ribs", "hips", "knee", "elbow", "shoulder", "joint", "torso", "foot", "fold", "curve", "block"],
  pear: ["pear", "stem", "neck", "outline", "overlap", "white spot", "layers", "shadow"],
  feather: ["feather", "stem", "tip", "leaf shape", "gaps", "bands", "fluff", "middle line"],
  shell: ["shell", "cone", "tip", "ribs", "rings", "opening", "oval", "outline"],
  eye: ["iris", "pupil", "eyelid", "lashes", "tear duct", "inner corner", "fold", "rim", "lemon shape", "window"],
};
/** What to listen for in this drawing. The phrases are English, so they only go along in an English lesson. In room noise, English went from 11 to 15 of 16 key words. Hindi stayed the same, with two sentences closer. The other languages have not been tried, so they send nothing. */
export const termsFor = (lesson: string, lang: string) => { const parts = Object.hasOwn(PARTS, lesson) ? PARTS[lesson] : []; return lang === "en-IN" ? [...new Set([...PHRASES, ...parts, ...PENCILS])] : lang === "hi-IN" ? [...new Set([...parts, ...PENCILS])] : []; };
