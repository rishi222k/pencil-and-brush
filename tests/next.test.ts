import { expect, test } from "vitest";
import { certain, enough, meaning, otherwise, Session } from "@/live/session";
import { DRAWINGS } from "@/lib/lessons";
import { QUESTIONS } from "@/server/talk";

// Numbers measured with the real Prism on 26 December 2026. See lab/voice/meaning.ts.
function hears(text: string, wants: string, sure: number, whole: number, goesOn = false) {
  let step = 0, later = () => {};
  const s = new Session({ now: () => 5000, later: (_, f) => { later = f; return () => { later = () => {}; }; }, show: (n) => { step = n; }, play: () => {}, live: () => {}, hush: () => {}, send: () => {}, over: () => {} }, DRAWINGS[0], []);
  s.voice(true); s.voice(false); s.down({ t: "heard", text }); s.down({ t: "judged", id: text, wants, sure, whole }); const atOnce = step;
  if (goesOn) s.voice(true); later(); return { atOnce, after: step };
}
test("an explicit completion cannot become a wait, and a question or a negation cannot skip a step", () => {
  for (const words of ["Yes. I have done it really really dark", "I've done it.", "I have done that already.", "ho gaya"]) {
    expect(meaning(words, "wait", { wait: 0.9 }, 0.9).wants, words).toBe("next");
  }
  for (const words of ["I have done it?", "I haven't done it", "I have done it but wait", "I have done it before"]) {
    expect(meaning(words, "wait", { wait: 0.9 }, 0.9).wants, words).not.toBe("next");
  }
});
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
test("one next is one step, also when they press the button while we work out what they said", () => {
  let step = 0, now = 0, later = () => {}; const lines: number[] = [];
  const s = new Session({ now: () => now, later: (_, f) => { later = f; return () => { later = () => {}; }; }, show: (n) => { step = n; }, play: (id) => { lines.push(id); }, live: (id) => { lines.push(id); }, hush: () => {}, send: () => {}, look: () => {}, over: () => {} }, DRAWINGS[0], [], true);
  s.wire(true); for (const [press, word, to] of [["next", "Next", 1], ["back", "Go back", 0], ["next", "Next", 1]] as const) {
    now += 5000; s.voice(true); s.voice(false); s.down({ t: "heard", text: word }); s.tell({ t: press }); expect(step).toBe(to); s.down({ t: "judged", id: word, wants: press, sure: 0.93, whole: 0.28 }); later(); s.down({ t: "judged", id: word, wants: press, sure: 0.93, whole: 0.9 }); expect(step).toBe(to);
  }
  now += 5000; s.voice(true); s.voice(false); s.down({ t: "heard", text: "Next" }); s.down({ t: "judged", id: "Next", wants: "next", sure: 0.93, whole: 0.9 }); expect(step).toBe(2); // the next one counts again
});
test("the words for going back win over a guess, and a story that has them does not", () => {
  // Prism took "Previous step." for next with 0.44, and the Hindi one with 0.89, on 27 December.
  for (const [words, wants, next] of [["Previous step.", "next", 0.44], ["पिछले step पर चलो।", "next", 0.89], ["Pichle step par chalo.", "next", 0.6], ["Ek step peeche chaliye.", "next", 0.6], ["Wapas chalo.", "repeat", 0.3], ["Sorry, can we go a step back?", "back", 0.6], ["I'm not done with the last step yet.", "question", 0.2]] as const) expect(meaning(words, wants, { [wants]: next }, 0.9).wants, words).toBe("back");
  expect(meaning("Where does the back of it go?", "question", { question: 0.9 }, 0.9).wants).toBe("question"); expect(meaning("I will come back at six.", "nothing", { nothing: 0.6 }, 0.9).wants).toBe("nothing");
  expect(meaning("Is this the last step?", "question", { question: 0.4 }, 0.9, true).wants).toBe("question"); // on the last step it is not the one before
});
test("a step they are through with is not a step to go back to", () => {
  for (const words of ["Okay, done with the last step, what's next?", "I finished the previous step, next one please."]) expect(meaning(words, "next", { next: 0.95 }, 0.9).wants, words).toBe("next");
  for (const words of ["I'm not done with the last step", "Can we see the last step", "the previous step"]) expect(meaning(words, "next", { next: 0.6 }, 0.9).wants, words).toBe("back");
});
test("a short question is still a question, and asking to hear it again is never dropped", () => {
  expect(otherwise("कैसे बनाऊँ?", "question", 0.9)).toBe("question"); expect(otherwise("How dark?", "question", 0.8)).toBe("question"); expect(otherwise("Say again", "repeat", 0.8)).toBe("repeat");
});
test("calling out to it is always answered", () => {
  for (const words of ["Hey.", "Hello?", "Can you see now? Hey. Hey.", "Are you there?", "हेलो"]) expect(meaning(words, "nothing", { nothing: 0.5 }, 0.3), words).toEqual({ wants: "there", sure: 1 });
  expect(meaning("Hey, which side is it on?", "question", { question: 0.8 }, 0.9).wants).toBe("question");
});
test("not sure what they want: it looks or answers, and never moves the lesson or keeps quiet about a whole sentence", () => {
  expect(otherwise("I think that is it", "next", 0.9)).toBe("check"); expect(otherwise("I made my circles too thick", "check", 0.9)).toBe("check"); expect(otherwise("I made my circles too thick", "back", 0.9)).toBe("question"); expect(otherwise("I made my circles too thick", "question", 0.9)).toBe("question");
  expect(otherwise("Mom, I am coming", "nothing", 0.9)).toBe("nothing"); expect(otherwise("So next I", "next", 0.03)).toBe("nothing"); expect(otherwise("Oh well", "question", 0.9)).toBe("nothing");
  expect(hears("I think I am okay now", "next", 0.55, 0.9)).toEqual({ atOnce: 0, after: 0 });
});
