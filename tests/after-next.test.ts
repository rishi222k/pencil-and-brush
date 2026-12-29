import { expect, test } from "vitest";
import { LANGUAGES, type Lang } from "@/lib/languages";
import { DRAWINGS } from "@/lib/lessons";
import { afterwards, NEXT, nextUp } from "@/lib/path";
import { fresh, type Progress } from "@/lib/progress";
import { TIPS_IN } from "@/server/tips";

const drew = (...ids: string[]): Progress => ({ ...fresh(), done: Object.fromEntries(ids.map((id, i) => [id, { at: i + 1 }])) });

test("after a drawing, every language says what to draw next", () => {
  for (const lang of Object.keys(LANGUAGES) as Lang[]) {
    const seen = new Set<string>();
    for (const d of DRAWINGS) {
      const others = DRAWINGS.filter((x) => x.id !== d.id).map((x) => x.id), line = afterwards(drew(...others), lang, TIPS_IN[lang]);
      expect(line, `${lang}: ${d.id}`).toBeTruthy(); seen.add(line!); if (lang !== "en-IN" && lang !== "hi-IN") expect(line, lang).toContain(d.title);
    }
    expect(seen.size, lang).toBe(DRAWINGS.length); const all = afterwards(drew(...DRAWINGS.map((d) => d.id)), lang, TIPS_IN[lang]); expect(all, lang).toBeTruthy(); expect(seen.has(all!)).toBe(false);
  }
});
test("while a language is still on its way nothing is shown, and never an English line", () => { expect(afterwards(drew("pear"), "ta-IN")).toBeNull(); expect(afterwards(drew("pear"), "hi-IN")).toBe(Object.values(NEXT)[DRAWINGS.findIndex((d) => d.id === "feather") + 1]); });
test("the card for the next drawing says what it is for, without its name a second time, and starts that same drawing", () => {
  for (const lang of Object.keys(LANGUAGES) as Lang[]) for (const d of DRAWINGS) {
    const done = drew(...DRAWINGS.filter((x) => x.id !== d.id).map((x) => x.id)), line = afterwards(done, lang, TIPS_IN[lang])!, next = nextUp(done, lang, TIPS_IN[lang]);
    expect(next.drawing.id).toBe(d.id); expect(next.again).toBe(false); expect(next.about.length, `${lang}: ${line}`).toBeGreaterThan(12); expect(next.about.length, `${lang}: ${line}`).toBeLessThan(line.length); expect(line.endsWith(next.about)).toBe(true); if (lang === "en-IN") expect(next.about).toBe(d.learn);
  }
  const all = nextUp(drew(...DRAWINGS.map((d) => d.id)), "en-IN"); expect(all.again).toBe(true); expect(all.about).toContain("drawing again"); expect(nextUp(drew("pear"), "ta-IN").about).toBe("");
});
