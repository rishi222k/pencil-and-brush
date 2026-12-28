import { createHash } from "node:crypto";
import { expect, test } from "vitest";
import { DRAWINGS } from "@/lib/lessons";
import { ABOUT, aboutOf, byWords, closest } from "@/lib/wishes";
import made from "@/server/wishes.json";
import { unpack } from "@/server/wish";

const ids = DRAWINGS.map((d) => d.id);

test("every drawing has words to be found by, and nothing else has", () => {
  expect(Object.keys(ABOUT).sort()).toEqual([...ids].sort());
  for (const d of DRAWINGS) expect(byWords(d.title).drawings[0], d.title).toBe(d.id);
});

/** Written after the word list, and not used to change it. */
test.each<[string, string]>([
  ["I'd like to draw an eye", "eye"], ["Hands!", "hand"], ["a gift for my friend", "box"], ["the moon at night", "ball"], ["a mango", "pear"], ["a man's face", "heads"], ["shade a pear", "pear"], ["something easy", "lines"],
  ["mujhe aankh banani hai", "eye"], ["ek chehra banana hai", "heads"], ["haath kaise banate hain", "hand"], ["mor ka pankh", "feather"],
  ["मुझे आँख बनानी है", "eye"], ["सड़क", "perspective"], ["हाथ बनाना है", "hand"], ["চোখ আঁকব", "eye"], ["ফলের ছবি", "pear"], ["ચહેરો દોરવો છે", "heads"], ["ಮುಖ ಬಿಡಿಸಬೇಕು", "heads"], ["ಚೆಂಡು", "ball"],
  ["മുഖം വരയ്ക്കണം", "heads"], ["ശംഖ്", "shell"], ["डोळे काढायचे आहेत", "eye"], ["ଶଙ୍ଖ", "shell"], ["ਚਿਹਰਾ ਬਣਾਉਣਾ ਹੈ", "heads"], ["கண் வரையணும்", "eye"], ["ஒரு பந்து", "ball"], ["పక్షి ఈక", "feather"], ["ముఖం గీయాలి", "heads"],
])("finds the plain words in: %s", (wish, id) => { const f = byWords(wish); expect(f.drawings[0]).toBe(id); expect(f.fits).toBe(true); });

test.each(["a car", "mujhe gaadi banani hai", "हाथी बनाना है", "একটা হাতি", "હાથી", "ஒரு நாய்", "ఒక పిల్లి", "!!!", "🙂", ""])("says it isn't here for: %s", (wish) => { expect(byWords(wish)).toEqual({ fits: false, drawings: [] }); });

test("the two ways of writing the same letter are the same word", () => { expect(byWords("सड\u093cक").drawings[0]).toBe("perspective"); expect(byWords("ALLE, EYES?").drawings[0]).toBe("eye"); });
test("shows three at the most, even when a wish names everything", () => { expect(byWords("a face, a hand, an eye, a pear and a shell").drawings).toHaveLength(3); });

test("the best one comes first, and others only when they are close", () => {
  expect(closest([["a", 0.4], ["b", 0.62], ["c", 0.6], ["d", 0.59], ["e", 0.58]], 0.5, 0.45)).toEqual({ fits: true, drawings: ["b", "c", "d"] });
  expect(closest([["a", 0.6], ["b", 0.5], ["c", 0.44]], 0.5, 0.45)).toEqual({ fits: true, drawings: ["a"] });
  expect(closest([["a", 0.3], ["b", 0.29]], 0.5, 0.45)).toEqual({ fits: false, drawings: ["a"] });
  expect(closest([["a", 0.5]], 0.5, 0.45).fits).toBe(true);
});

/** Until lab/wishes.ts has run there are no numbers, and the plain words do the work. After it has, they have to belong to the words we have now. */
test("the kept numbers belong to these words", () => {
  if (!Object.keys(made.vectors).length) return expect(made.of).toBe("");
  expect(made.of, "The words changed. Run npm run lab:wishes").toBe(createHash("sha256").update(DRAWINGS.map((d) => aboutOf(d.id)).join("\n")).digest("hex"));
  expect(Object.keys(made.vectors)).toEqual(ids); expect(made.fits).toBeGreaterThan(made.close); expect(made.fits).toBeLessThan(1);
  for (const v of Object.values<string>(made.vectors)) { const n = unpack(v); expect(n).toHaveLength(768); expect(Math.hypot(...n)).toBeCloseTo(1, 2); }
});
