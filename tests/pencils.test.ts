import sharp from "sharp";
import { expect, test } from "vitest";
import { DRAWINGS, drawing } from "@/lib/lessons";
import { howTo } from "@/lib/lesson-text";
import { PENCILS, pencilsIn, type Pencil } from "@/lib/pencils";

const every = PENCILS.reduce<Pencil[][]>((all, p) => [...all, ...all.map((a) => [...a, p])], [[]]);
test("a tip only ever names a pencil they have", () => {
  const says: Record<Pencil, RegExp> = { h: /\bH\b/, hb: /\bHB\b/, "2b": /\b2B\b/, "4b": /\b4B\b/, clutch: /Mechanical/ };
  for (const have of every.slice(1)) for (const lang of ["en-IN", "hi-IN"] as const) for (const d of DRAWINGS) d.stages.forEach((s, i) => {
    const tip = howTo(d, i, lang, have)!.pencil, named = PENCILS.filter((p) => says[p].test(tip)); expect(named.length, tip).toBeGreaterThan(0);
    if (!/^H (stays|यहाँ)/.test(tip)) for (const p of named) expect(have, `${d.id} ${i + 1}: ${tip}`).toContain(p); // the one exception: an H alone can't get dark, so it says what can
  });
});
test("without a list the usual tip stays", () => { for (const d of DRAWINGS) d.stages.forEach((s, i) => expect(howTo(d, i, "en-IN")!.pencil).toBe(s.how!.pencil)); });
test("the softest pencil goes to the darkest step, and a light one to the lines", () => {
  const pear = drawing("pear")!, all: Pencil[] = ["h", "hb", "2b", "4b", "clutch"]; expect(howTo(pear, 0, "en-IN", all)!.pencil).toMatch(/^HB/); expect(howTo(pear, 2, "en-IN", all)!.pencil).toMatch(/^2B/); expect(howTo(pear, 4, "en-IN", all)!.pencil).toMatch(/^4B/);
  expect(howTo(pear, 4, "en-IN", ["clutch"])!.pencil).toContain("snaps the lead"); expect(howTo(pear, 4, "en-IN", ["h"])!.pencil).toContain("stays pale"); expect(howTo(pear, 0, "en-IN", ["clutch"])!.pencil).toMatch(/^Mechanical pencil, /);
});
test("quick strokes and the long strip keep their own way of drawing, whatever pencil they have", () => {
  for (const have of every.slice(1)) { const at = (id: string, step: number) => howTo(drawing(id)!, step - 1, "en-IN", have)!.pencil; for (const [id, step] of [["feather", 3], ["feather", 4], ["feather", 5], ["eye", 5], ["eye", 7]] as const) expect(at(id, step), id).toMatch(/sharp|quick/); expect(at("shades", 4)).toMatch(/light to firm|more layers towards the dark/); }
  expect(howTo(drawing("feather")!, 2, "en-IN", ["hb", "2b", "4b"])!.pencil).toBe("HB, sharp"); expect(howTo(drawing("feather")!, 3, "en-IN", ["hb", "2b", "4b"])!.pencil).toBe("2B, sharp"); expect(howTo(drawing("eye")!, 6, "hi-IN", ["hb"])!.pencil).toBe("HB, अच्छे से sharp की हुई");
});
test("a list from outside is cleaned before it is used", () => { expect(pencilsIn(["4b", "crayon", "hb", 7])).toEqual(["hb", "4b"]); for (const bad of [null, "hb", { 0: "hb" }, undefined]) expect(pencilsIn(bad)).toEqual([]); });
test("there is a swatch for every pencil and every grey", async () => { expect((await sharp("public/pencils.webp").metadata()).width).toBe(240 * PENCILS.length); expect((await sharp("public/tones.webp").metadata()).width).toBe(240 * 4); });
