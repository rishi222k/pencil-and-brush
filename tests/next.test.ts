import { expect, test } from "vitest";
import { enough, Session } from "@/live/session";
import { DRAWINGS } from "@/lib/lessons";
import { QUESTIONS } from "@/server/talk";

// Numbers measured with the real Prism on 26 December 2026. See lab/voice/meaning.ts.
function hears(text: string, wants: string, sure: number, whole: number, goesOn = false) {
  let step = 0, later = () => {};
  const s = new Session({ now: () => 5000, later: (_, f) => { later = f; return () => { later = () => {}; }; }, show: (n) => { step = n; }, play: () => {}, live: () => {}, hush: () => {}, send: () => {}, over: () => {} }, DRAWINGS[0], []);
  s.voice(true); s.voice(false); s.down({ t: "heard", text }); s.down({ t: "judged", id: text, wants, sure, whole }); const atOnce = step;
  if (goesOn) s.voice(true); later(); return { atOnce, after: step };
}
test("a single word for next is enough, once they have clearly stopped", () => {
  for (const [word, sure, whole] of [["Next", 0.93, 0.28], ["അടുത്തത്.", 0.94, 0.25], ["அடுத்தது.", 0.95, 0.16], ["পরের।", 0.95, 0.08]] as const) expect(hears(word, "next", sure, whole), word).toEqual({ atOnce: 0, after: 1 });
});
test("half a sentence about the next part does not move the lesson on", () => {
  for (const [words, sure, whole] of [["So next I", 0.71, 0.03], ["अगला पंख", 0.63, 0.09], ["ପରବର୍ତ୍ତୀ ଡେଣା", 0.71, 0.27]] as const) expect(hears(words, "next", sure, whole).after, words).toBe(0);
  expect(hears("Next", "next", 0.93, 0.28, true).after).toBe(0); // they went on talking
});
test("Prism is told that saying next means next", () => { expect(QUESTIONS.wants.criteria.next).toMatch(/saying next/); });
test("asking for a look needs less certainty, because a look changes nothing", () => {
  expect(enough("check", 0.57, 0.61)).toBe(true); // Gujarati "is this right?", which Saaras writes down as "this is right."
  expect(enough("check", 0.45, 0.9)).toBe(false); expect(enough("check", 0.6, 0.2)).toBe(false);
  for (const other of ["next", "question", "repeat"]) expect(enough(other, 0.6, 0.9), other).toBe(false);
});
