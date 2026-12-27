import { expect, test } from "vitest";
import { LINES } from "@/live/words";
import { act, covered, more, NOTE, type Photo } from "./act";

// Someone asks about their drawing and something goes wrong. Whatever it is, they hear an answer, and never the same excuse over and over.
const ask = (at: number) => ({ at, words: "how does it look?", wants: "check" }), ok = () => true;
const told = (r: ReturnType<typeof act>) => r.spoken.find((l) => l.text === NOTE && l.at >= 12_000)?.at ?? Infinity, excuses = (r: ReturnType<typeof act>) => r.spoken.filter((l) => ["no-look", "tilt", "glare", "dark", "hand", "lost"].includes(l.what)).map((l) => l.what);

test("asked on a good day: one short sentence, then what it saw", () => {
  const r = act({ voice: ok, says: [ask(12)] }); expect(told(r)).toBeLessThan(18_000); expect(r.count("looking")).toBe(1); expect(excuses(r)).toEqual([]);
});
test("the speaker is loud and it hears itself: it does not start over each time", () => {
  const r = act({ voice: ok, echo: true, says: [ask(12)] }); expect(told(r)).toBeLessThan(20_000); expect(r.count("looking")).toBeLessThanOrEqual(2);
});
test("a noise right after the question does not lose the question", () => {
  const r = act({ voice: ok, says: [ask(12), { at: 13.3 }] }); expect(told(r)).toBeLessThan(20_000);
});
test("a slow connection: it says so once at most, and then tells them without being asked again", () => {
  const r = act({ voice: ok, takes: () => 9000, says: [ask(12)] }); expect(told(r)).toBeLessThan(35_000); expect(excuses(r).length).toBeLessThanOrEqual(1);
});
test("one photo gets lost: it takes another without a word", () => {
  const r = act({ voice: ok, fails: (n) => n % 3 === 0, says: [ask(12)] }); expect(told(r)).toBeLessThan(20_000); expect(excuses(r)).toEqual([]);
});
test("asking again and again while it looks does not start the look again", () => {
  const r = act({ voice: ok, takes: () => 5000, says: [12, 15, 18, 21].map(ask) }); expect(told(r)).toBeLessThan(26_000);
});
test("the live voice makes no sound: what it saw is said with the other voice, and a lost answer is owned up to", () => {
  const r = act({ voice: () => false, says: [ask(12), { at: 35, words: "how big should it be?", wants: "question" }], seconds: 60 });
  expect(told(r)).toBeLessThan(24_000); expect(r.since(35).map((l) => l.text)).toContain(LINES.lost);
});
test("something is in the way: something new each time, and as soon as the page is clear it tells them by itself", () => {
  const r = act({ voice: ok, shows: (_, t) => (t < 40_000 ? covered : more), says: [12, 20, 28].map(ask), seconds: 70 });
  expect(excuses(r)).toEqual(["hand", "tilt", "no-look"]); expect(told(r)).toBeGreaterThan(40_000); expect(told(r)).toBeLessThan(55_000);
});
const lit = (light: "glare" | "dark"): Photo => ({ ...more, light, note: "Fill the upper left side." });
test("a lamp shines back from the page: it says so, corrects nothing it can't see, and tells them once the light is better", () => {
  const r = act({ voice: ok, shows: (_, t) => (t < 30_000 ? lit("glare") : more), says: [ask(12)], seconds: 70 });
  expect(excuses(r)).toEqual(["glare", "tilt"]); expect(r.spoken.map((l) => l.text)).not.toContain("Fill the upper left side."); expect(told(r)).toBeGreaterThan(30_000); expect(told(r)).toBeLessThan(45_000);
});
test("poor light that stays: said once, and asking again gets an answer all the same", () => {
  const r = act({ voice: ok, shows: () => lit("dark"), says: [12, 25].map(ask), seconds: 110 }); expect(excuses(r)).toEqual(["dark", "tilt"]); expect(r.since(25).map((l) => l.text)).toContain("Fill the upper left side.");
  expect(excuses(act({ voice: ok, shows: () => lit("glare"), seconds: 180 }))).toEqual(["glare"]); // nobody asked: once in a lesson
});
test("light on the pencil looks like a hand that never rests: they still hear what is missing", () => {
  const r = act({ voice: ok, moving: true, seconds: 60 }); expect(r.spoken.map((l) => l.text)).toContain(NOTE); expect(r.count("tell")).toBe(1);
});
