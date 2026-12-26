// Original diagrams. Match the book's two-row layout: cumulative drawing above, new strokes below.
// Run from the project root with node scripts/practice.mjs. Sources are in docs/lesson-trials.md.
import sharp from "sharp";

const line = (path, width = 1.25) => `<path d="${path}" stroke-width="${width}"/>`;
const leaf = (x, y, angle, scale = 1) =>
  `<path transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})" stroke="none" fill="#28231f" d="M0 0 C-3 -6 -9 -13 -5 -19 Q-3 -22 0 -26 C2 -21 8 -17 6 -11 Q4 -6 0 0"/>`;
const petal = (angle) =>
  `<path transform="translate(50 35) rotate(${angle})" stroke="none" fill="#28231f" d="M0 -5 C-2 -8 -9 -12 -8 -18 C-7 -27 6 -27 8 -19 C10 -13 4 -10 0 -5"/>`;
const feather = [
  line("M18 89 Q53 63 75 10", 1.7),
  line("M28 81 Q68 86 75 10"),
  line("M28 81 Q18 71 23 57 L33 65 L24 54 Q28 42 40 32 L43 39 L42 30 Q58 17 75 10"),
  [
    "M31 78 Q25 68 25 63 M34 74 Q29 66 28 64 M37 70 Q34 58 29 51 M40 66 Q37 52 32 46",
    "M43 62 Q41 48 36 42 M46 58 Q45 49 40 39 M49 53 Q49 44 45 32 M52 49 Q51 38 50 29",
    "M55 44 Q55 37 54 26 M58 39 L59 23 M61 34 L63 21 M64 29 L67 19 M67 23 L70 16",
    "M33 77 Q45 77 50 71 M37 73 Q48 71 55 65 M41 68 L59 59 M45 62 L59 56 M48 57 Q59 52 65 44",
    "M52 51 L66 40 M55 47 L67 36 M59 40 L69 30 M62 35 L71 25 M66 28 L72 20",
  ].map((d) => line(d, 0.8)).join(""),
];
const lessons = {
  feather,
  sprig: [
    line("M37 91 Q53 68 53 32", 1.4), leaf(53, 33, 12, 0.93),
    leaf(52, 49, -51) + leaf(52, 49, 53),
    leaf(47, 70, -52, 1.35) + leaf(47, 70, 57, 1.39),
  ],
  blossom: [
    '<circle fill="#28231f" cx="50" cy="35" r="3"/>' + petal(0), petal(-72) + petal(72),
    petal(-144) + petal(144), line("M50 42 Q57 62 43 91", 1.6) + leaf(50, 73, 54),
  ],
  kana: [
    line("M10 39 Q26 38 43 38 Q42 56 37 67 Q36 69 30 65", 2.9),
    line("M29 26 Q27 54 10 68", 2.9),
    line("M54 40 Q71 39 90 39", 2.9),
    line("M75 26 C75 47 74 58 60 68", 2.9),
  ],
};

for (const [name, stages] of Object.entries(lessons)) {
  const cells = stages.map((part, i) => `<g transform="translate(${100 * i} 0)">${stages.slice(0, i + 1).join("")}<g transform="translate(0 100)">${part}</g></g>`);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${512 * cells.length}" height="1024" viewBox="0 0 ${100 * cells.length} 200" fill="none" stroke="#28231f" stroke-linecap="round" stroke-linejoin="round">${cells.join("")}</svg>`;
  await sharp(Buffer.from(svg)).webp({ lossless: true }).toFile(`public/lessons/${name}.webp`);
}