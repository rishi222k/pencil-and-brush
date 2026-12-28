import { createHash } from "node:crypto";
import { expect, test } from "vitest";
import { DRAWINGS } from "@/lib/lessons";
import { byWords, closest, compare, HAVE, PHRASES } from "@/lib/wishes";
import made from "@/server/wishes.json";
import { unpack } from "@/server/wish";

const ids = DRAWINGS.map((d) => d.id);

test("every drawing has words to be found by, and nothing else has", () => {
  expect(Object.keys(HAVE).sort()).toEqual([...ids].sort());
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

test("a drawing fits when the wish is nearer to it than to anything we don't have", () => {
  const like = (other: number) => ({ other, drawings: [["a", 0.4], ["b", 0.62], ["c", 0.6], ["d", 0.59], ["e", 0.58]] as [string, number][] });
  expect(closest(like(0.5), [], 0.04)).toEqual({ fits: true, drawings: ["b", "c", "d"] }); expect(closest(like(0.59), [], 0.04)).toEqual({ fits: false, drawings: ["b", "c", "d"] });
  expect(closest({ other: 0.5, drawings: [["a", 0.62], ["b", 0.5]] }, [], 0.04)).toEqual({ fits: true, drawings: ["a"] });
  expect(closest(like(0.6), ["c"], 0.04)).toEqual({ fits: true, drawings: ["c", "b"] }); // its plain word was said
});
test("the nearest phrase decides, for a drawing and for what we don't have", () => {
  const l = compare([1, 0], [{ id: "eye", v: [0.2, 0] }, { id: "eye", v: [0.9, 0] }, { id: "pear", v: [0.5, 0] }, { id: "", v: [0.3, 0] }, { id: "", v: [0.7, 0] }]);
  expect(Object.fromEntries(l.drawings)).toEqual({ eye: 0.9, pear: 0.5 }); expect(l.other).toBe(0.7);
});

/** Until lab/wishes.ts has run there are no numbers, and the plain words do the work. After it has, they have to belong to the phrases we have now. */
test("the kept numbers belong to these phrases", () => {
  if (!made.vectors.length) return expect(made.of).toBe("");
  expect(made.of, "The phrases changed. Run npm run lab:wishes").toBe(createHash("sha256").update(PHRASES.map((p) => p.join(" ")).join("\n")).digest("hex"));
  expect(made.vectors).toHaveLength(PHRASES.length); expect(new Set(PHRASES.map(([id]) => id).filter(Boolean))).toEqual(new Set(ids));
  for (const v of made.vectors as string[]) { const n = unpack(v); expect(n).toHaveLength(768); expect(Math.hypot(...n)).toBeCloseTo(1, 2); }
});
