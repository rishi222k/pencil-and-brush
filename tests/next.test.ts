import { expect, test } from "vitest";
import { certain, enough, Session } from "@/live/session";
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
test("done, what comes next? moves on in every language, and is this done? never does", () => {
  // What Prism really answered on 27 December, for whole sentences: next, question, check.
  const sure = (top: string, next: number, question: number, check: number, whole = 0.92) => enough(top, certain(top, { next, question, check, repeat: 0.01, nothing: 0.01 }, whole), whole);
  for (const [l, n, q, c] of [["Tamil", 0.7, 0.23, 0.05], ["Kannada", 0.65, 0.28, 0.05], ["Malayalam", 0.72, 0.22, 0.04], ["English", 0.9, 0.04, 0.04]] as const) expect(sure("next", n, q, c), l).toBe(true);
  for (const [l, n, q, c] of [["Is this done?", 0.59, 0.03, 0.36], ["Am I finished?", 0.6, 0.11, 0.28], ["Malayalam", 0.66, 0.05, 0.25], ["Tamil", 0.53, 0.09, 0.34], ["Okay okay", 0.5, 0.22, 0.24]] as const) expect(sure("next", n, q, c), l).toBe(false);
  expect(sure("next", 0.71, 0.25, 0.02, 0.03)).toBe(false); // "So next I", cut off in the middle
  expect(sure("question", 0.25, 0.69, 0.05)).toBe(true); // Tamil "what do I do now?" gets an answer, and does not move on
});
test("asking for a look needs less certainty, because a look changes nothing", () => {
  expect(enough("check", 0.57, 0.61)).toBe(true); // Gujarati "is this right?", which Saaras writes down as "this is right."
  expect(enough("check", 0.45, 0.9)).toBe(false); expect(enough("check", 0.6, 0.2)).toBe(false);
  for (const other of ["next", "question", "repeat"]) expect(enough(other, 0.6, 0.9), other).toBe(false);
});
test("one next is one step, also when the lesson went on by itself while we worked out what they said", () => {
  let step = 0, now = 0, later = () => {}; const looks: number[] = [], lines: number[] = [];
  const s = new Session({ now: () => now, later: (_, f) => { later = f; return () => { later = () => {}; }; }, show: (n) => { step = n; }, play: (id) => { lines.push(id); }, live: (id) => { lines.push(id); }, hush: () => {}, send: () => {}, look: (id) => { looks.push(id); }, over: () => {} }, DRAWINGS[0], [], false, true);
  s.wire(true); const run = (ms: number) => { for (const end = now + ms; now < end; ) { now += 50; lines.splice(0).forEach((id) => s.said(id)); s.tell({ t: "tick" }); for (const id of looks.splice(0)) s.tell({ t: "looked", id, view: "clear", there: true, done: 1, off: null, note: "" }); } };
  while (s.mind.agree < 1) run(50); s.voice(true); run(400); s.voice(false); expect(s.settled).toBe(false); s.down({ t: "heard", text: "Next" }); run(1200); s.down({ t: "judged", id: "Next", wants: "next", sure: 0.93, whole: 0.28 }); expect(step).toBe(0); while (step < 1 && now < 60_000) run(50); expect(step).toBe(1); later(); expect(step).toBe(1);
  now += 5000; s.voice(true); s.voice(false); s.down({ t: "heard", text: "Next" }); s.down({ t: "judged", id: "Next", wants: "next", sure: 0.93, whole: 0.9 }); expect(step).toBe(2); // the next one counts again
});
