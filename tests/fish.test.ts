import { expect, test } from "vitest";
import { Person } from "../lab/person";
import { at, fish, lesson, lines } from "./whole";

test("the Fish, first line to last, on a sheet lying sideways, with a slip, a question, a chat and a lost connection", () => {
  const once = new Set<string>(), first = (k: string, when: boolean) => when && !once.has(k) && !!once.add(k);
  const { log, ended, over } = lesson(new Person(lines, { lying: true, slipIn: 0, speed: 420 }), ({ t, step, since, log, session, person, say }) => {
    const help = at(log, "help")[0]; if (help && first("redo", t > help.at + 4)) person.redo(t);
    if (first("ask", step === 1 && t > since + 1.5)) say("Where does the mouth go?", "question"); // over the app's own voice
    if (first("chat", step === 2 && t > since + 1)) say("Pass me the rubber, please", "nothing"); // to someone else, also over its voice
    if (first("drop", step === 2 && t > since + 8)) session.wire(false);
    if (first("shout", step === 2 && t > since + 9)) say("Hello?", "nothing");
    if (first("back", step === 2 && t > since + 11)) session.wire(true);
    if (first("eyes", step === 3)) session.secondEyes(true);
    if (first("note", step === 3 && t > since + 12)) session.noticed("The top fin is lighter than in the picture.");
  }, 0);
  expect(at(log, "step").map((l) => l.text!).filter((x) => x.length === 1)).toEqual(["1", "2", "3", "4"]);
  expect(over).toBe(1); expect(ended).toEqual(["fixed", "first", "first", "first"]);
  // One slip, raised once, in the first step. Nothing else was interrupted.
  expect(at(log, "help")).toHaveLength(1); expect(at(log, "help")[0].at).toBeLessThan(log.filter((l) => l.text === "2")[0].at);
  // The question stopped the app at once and was answered. The chat stopped it too, and then it picked its sentence up again.
  const [ask, chat] = at(log, "person"); expect(log.find((l) => l.what === "hush" && l.at >= ask.at)!.at - ask.at).toBeLessThan(0.06); expect(at(log, "answer").map((a) => a.text)).toEqual(["Where does the mouth go?"]);
  expect(log.filter((l) => l.text === fish.stages[2].say)).toHaveLength(2); expect(log.filter((l) => l.text === fish.stages[2].say)[1].at - chat.at).toBeLessThan(3);
  // Without a connection it says so once and carries on. GPT-Live's note reaches the person through Sarvam.
  expect(at(log, "offline")).toHaveLength(1); expect(at(log, "tell").map((l) => l.text)).toEqual(["The top fin is lighter than in the picture."]);
  expect(at(log, "end")).toHaveLength(1);
}, 90_000);
