import { expect, it } from "vitest";
import { LANGUAGES, type Lang } from "@/lib/languages";
import { answering, changed, LANGUAGE, regarding, retell } from "@/live/words";

const langs = Object.keys(LANGUAGES) as Lang[], ask = (lang: Lang) => answering({ subject: "a ball", step: "Draw a circle.", done: 0.5, seen: "", language: LANGUAGE[lang], lang });
it("every language has its own examples of how a friend answers, so none of them falls back to reciting the step", () => {
  const seen = new Set<string>();
  for (const lang of langs) for (const said of [ask(lang), retell("Close the circle.", LANGUAGE[lang], lang), regarding({ subject: "a ball", asks: "?", language: LANGUAGE[lang], lang })]) {
    const own = said.split("This is how you sound.")[1]; expect(own, lang).toBeTruthy(); expect(own.match(/" → "/g), lang).toHaveLength(4); expect(own).toContain("never mention a cup"); seen.add(own.split("\n")[0]);
  }
  expect(seen.size).toBe(langs.length);
});
it("after a change of language, the answer is asked for in the language they speak now, and any other talk keeps its prompt", () => {
  const talk = (...said: string[]) => ({ turns: said.map((text) => ({ you: false, text })), facts: [], earlier: [] });
  expect(changed(talk("Close the circle.", "Circle-ஐ close பண்ணுங்க."), "en-IN")).toBe(true); expect(changed(talk("Close the circle."), "en-IN")).toBe(false); expect(changed(talk(), "en-IN")).toBe(false);
  expect(changed(talk("Circle-ஐ close பண்ணுங்க."), "ta-IN")).toBe(false); expect(changed(talk("Close the circle."), "ta-IN")).toBe(true); expect(changed(talk("Circle को बंद करो।"), "ta-IN")).toBe(true); expect(changed(talk("Circle को बंद करो।"), "hi-IN")).toBe(false);
  for (const lang of langs) { const a = { subject: "a ball", asks: "?", language: LANGUAGE[lang], lang }; expect(regarding({ ...a, changed: false })).toBe(regarding(a)); expect(regarding({ ...a, changed: true })).toMatch(/They speak (\w+) now\. Whatever language was used before, write "say" in \1\.$/); }
});
