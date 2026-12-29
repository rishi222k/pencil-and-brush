import { expect, it } from "vitest";
import { LANGUAGES, type Lang } from "@/lib/languages";
import { answering, LANGUAGE, regarding, retell } from "@/live/words";

const langs = Object.keys(LANGUAGES) as Lang[], ask = (lang: Lang) => answering({ subject: "a ball", step: "Draw a circle.", done: 0.5, seen: "", language: LANGUAGE[lang], lang });
it("every language has its own examples of how a friend answers, so none of them falls back to reciting the step", () => {
  const seen = new Set<string>();
  for (const lang of langs) for (const said of [ask(lang), retell("Close the circle.", LANGUAGE[lang], lang), regarding({ subject: "a ball", asks: "?", language: LANGUAGE[lang], lang })]) {
    const own = said.split("This is how you sound.")[1]; expect(own, lang).toBeTruthy(); expect(own.match(/" → "/g), lang).toHaveLength(4); expect(own).toContain("never mention a cup"); seen.add(own.split(/\n| They speak /)[0]);
  }
  expect(seen.size).toBe(langs.length);
});
it("after a change of language, the answer is asked for in the language they speak now", () => {
  const look = regarding({ subject: "a ball", asks: "?", language: LANGUAGE["en-IN"], lang: "en-IN" });
  expect(ask("ta-IN").endsWith("They speak Tamil now. Whatever language was used before, answer in Tamil.")).toBe(true);
  expect(look.endsWith('They speak English now. Whatever language was used before, write "say" in English.')).toBe(true);
});
