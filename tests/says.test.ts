import { expect, test } from "vitest";
import { DRAWINGS } from "@/lib/lessons";
import { LIVE } from "@/live/books";
import { FACTS_HINDI, HINDI, MORE, SAYS, says } from "@/live/says";
import { answering, LANGUAGE, LINES } from "@/live/words";

// Wording is judged by ear. These only keep out the mistakes we have already heard.
const shell = DRAWINGS.find((b) => b.id === "shell")!, lines = Object.values(SAYS).flatMap((s) => s.flatMap((x) => [...x.good, ...x.parts.flatMap((p) => [p.add, p.fix])]));
test("every part of every step has its own words, in the same order as the parts the model looks for", () => {
  for (const [id, steps] of Object.entries(SAYS)) { expect(steps).toHaveLength(LIVE[id].parts.length); steps.forEach((s, i) => { expect(s.parts).toHaveLength(LIVE[id].parts[i].length); expect(s.good.length).toBeGreaterThan(1); }); }
});
test("the sentence always matches the decision", () => {
  expect(SAYS.shell[0].good).toContain(says("shell", 0, ["there", "there", "there"], true));
  expect(says("shell", 0, ["there", "not_there", "there"], false)).toBe(SAYS.shell[0].parts[1].add);
  expect(says("shell", 0, ["there", "not_there", "different"], false)).toBe(SAYS.shell[0].parts[2].fix); // the app decides on the part that is off, so the words are about that one
  expect(SAYS.shell[0].good).toContain(says("shell", 0, ["there", "different", "there"], true)); // good enough to go on, so nothing to fix
  expect(says("shell", 3, ["there", "there", "there"], false)).toBe(MORE); expect(says("nope", 0, ["there"], true)).toBeNull();
});
test("everything the app says in the Shell is written in Hindi too, never translated", () => {
  for (const s of [...lines, MORE, ...Object.values(LINES), ...shell.stages.map((x) => x.say), shell.done]) expect(HINDI[s], s).toBeTruthy();
  expect(FACTS_HINDI.shell.where).toHaveLength(shell.stages.length);
});
test("Hindi stays polite and spoken: always aap, and no bookish words", () => {
  for (const s of [...Object.values(HINDI), FACTS_HINDI.shell.know, ...FACTS_HINDI.shell.where]) { expect(s).not.toMatch(/(बनाओ|करो|रखो|खींचो|भरो|दिखाओ|देखो|मोड़ो|तुम|तेरा|तेरी)(?![\u0900-\u097F])/); expect(s).not.toMatch(/रेखा|चित्र|अंडाकार|आकृति|स्लेटी|छिलक|चरण/); }
});
test("feedback is a statement, with no marks, no gushing and no stiff words", () => {
  for (const s of [...lines, MORE]) { expect(s).not.toMatch(/\?|!|please|correct|wrong|missing|good job|well done|lovely|beautiful|perfect|provides?|aligns?|defined|solid form/i); expect(s.split(" ").length).toBeLessThanOrEqual(19); }
});
test("an answer is told what they are really asking, and an example from another drawing never answers for this one", () => {
  const p = answering({ subject: "a shell", step: "x", done: null, seen: "", language: LANGUAGE["en-IN"], lang: "en-IN", simply: "Start with the big oval." });
  expect(p).toContain('word for word: "Start with the big oval."'); expect(p).toContain("not place"); expect(p).not.toContain("What do you mean"); expect(p).not.toContain("top edge");
});
