import sharp from "sharp";
import { expect, test } from "vitest";
import { DRAWINGS, drawing } from "@/lib/lessons";
import { howTo } from "@/lib/lesson-text";
import { PENCILS, pencilsIn, type Pencil } from "@/lib/pencils";
import { LANGUAGES, type Lang } from "@/lib/languages";
import { TIPS_IN } from "@/server/tips";
import { TIPS, wrongTip } from "../lab/lines-rules";

const every = PENCILS.reduce<Pencil[][]>((all, p) => [...all, ...all.map((a) => [...a, p])], [[]]);
const PALE = "H stays pale here. An HB or a 2B gets darker", pale = (lang: Lang) => (lang === "en-IN" ? PALE : lang === "hi-IN" ? TIPS[PALE] : TIPS_IN[lang]![PALE]);
test("a tip only ever names a pencil they have", () => {
  const says: Record<Pencil, RegExp> = { h: /\bH\b/, hb: /\bHB\b/, "2b": /\b2B\b/, "4b": /\b4B\b/, clutch: /Mechanical/ };
  for (const have of every.slice(1)) for (const lang of Object.keys(LANGUAGES) as Lang[]) for (const d of DRAWINGS) d.stages.forEach((s, i) => {
    const tip = howTo(d, i, lang, have, TIPS_IN[lang])!.pencil, named = PENCILS.filter((p) => says[p].test(tip)); expect(named.length, tip).toBeGreaterThan(0);
    if (tip !== pale(lang)) for (const p of named) expect(have, `${d.id} ${i + 1}: ${tip}`).toContain(p); // the one exception: an H alone can't get dark, so it says what can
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
test("every tip is in all eleven languages, names the same pencils, and never falls back to English", () => {
  for (const lang of Object.keys(LANGUAGES) as Lang[]) if (lang !== "en-IN" && lang !== "hi-IN") {
    const tips = TIPS_IN[lang]!; expect(Object.keys(tips).sort(), lang).toEqual(Object.keys(TIPS).sort()); for (const [e, said] of Object.entries(tips)) expect(wrongTip(lang, e, said), `${lang}: ${e} → ${said}`).toBe("");
    for (const have of every) for (const d of DRAWINGS) d.stages.forEach((s, i) => { const how = howTo(d, i, lang, have, tips)!; expect(how.hand, `${lang} ${d.id} ${i + 1}`).toBe(tips[s.how!.hand]); if (!have.length) expect(how.pencil).toBe(tips[s.how!.pencil]); });
  }
  expect(howTo(drawing("eye")!, 4, "ta-IN", [], TIPS_IN["ta-IN"])).toEqual({ pencil: "Dark-க்கு 4B, lines-க்கு 2B", hand: "Start-ல dark-ஆ போட்டு, end-ல light-ஆ lift பண்ணி quick strokes வரைங்க." });
});
test("without the file for their language, a tip is still there in English", () => { for (const d of DRAWINGS) d.stages.forEach((s, i) => expect(howTo(d, i, "ta-IN")).toEqual({ pencil: s.how!.pencil, hand: s.how!.hand })); });
test("a page only loads the tips for its own language, and only when that isn't English or Hindi", async () => {
  const { readFileSync, readdirSync } = await import("node:fs"), code = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((f) => f.isDirectory() ? code(`${dir}/${f.name}`) : /\.tsx?$/.test(f.name) ? [`${dir}/${f.name}`] : []);
  for (const f of [...code("src/components"), ...code("src/lib"), ...code("src/live")]) { const s = readFileSync(f, "utf8"); expect(s, f).not.toMatch(/from "[^"]*(?:tips\/[a-z]{2}-IN\.json|server\/tips)/); }
});
