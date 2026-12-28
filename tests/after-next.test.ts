import { expect, test } from "vitest";
import { LANGUAGES, type Lang } from "@/lib/languages";
import { DRAWINGS } from "@/lib/lessons";
import { afterwards, NEXT } from "@/lib/path";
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
