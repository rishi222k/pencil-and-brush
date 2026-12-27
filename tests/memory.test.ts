import { expect, test } from "vitest";
import type { Said } from "@/lib/lesson";
import { past } from "@/live/memory";
import { asked } from "@/live/words";

const you = (text: string, more = {}) => ({ who: "you", text, ...more }) as Said, app = (text: string, more = {}) => ({ who: "app", text, ...more }) as Said;

test("a question takes the last turns along, but not itself, prompts, or words meant for someone else", () => {
  expect(past([app("Draw a circle."), you("Pass the tea", { aside: true }), app("Your turn", { cue: true }), you("Is it round?"), app("It's a bit flat."), you("How do I fix that?")], "How do I fix that?"))
    .toEqual({ turns: [{ you: false, text: "Draw a circle." }, { you: true, text: "Is it round?" }, { you: false, text: "It's a bit flat." }], facts: [], earlier: [] });
});
test("what they said about themselves stays for the whole lesson, and old talk stays short", () => {
  const talk = [you("I'm left-handed", { keep: true }), ...Array.from({ length: 40 }, (_, i) => i % 2 ? you(`q${i}`) : app(`a${i}`))], p = past(talk, "Now?");
  expect(p.facts).toEqual(["I'm left-handed"]); expect(p.turns).toHaveLength(8); expect(p.earlier).toEqual(["a24", "a26", "a28", "a30"]);
});
test("what they told us stands right before the question, and a first question goes as it is", () => {
  const none = { turns: [], facts: [], earlier: [] };
  expect(asked(none, "Which pencil?")).toBe("Which pencil?");
  expect(asked({ ...none, facts: ["I only have an HB pencil"] }, "Which pencil?")).toMatch(/"I only have an HB pencil"[^\n]*\nNow they say: "Which pencil\?"$/);
});
