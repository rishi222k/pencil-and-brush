import type { Said } from "../lib/lesson.ts";
/** What goes along with a question, so the answer fits the talk so far. It lives as long as the lesson, on this device, and is written down nowhere. */
export type Past = { /** The last few turns, oldest first. */ turns: { you: boolean; text: string }[]; /** What they told us about themselves, from the whole lesson. */ facts: string[]; /** What we said about their page before those turns. */ earlier: string[] };
const TURNS = 8, FACTS = 6, EARLIER = 4;
/** `words` is the question itself, which is on the screen already. Words meant for someone else in the room are left out. */
export function past(talk: Said[], words: string): Past {
  const last = talk.at(-1), all = (last?.who === "you" && last.text === words ? talk.slice(0, -1) : talk).filter((x) => !x.aside && !x.cue), cut = Math.max(0, all.length - TURNS);
  return {
    turns: all.slice(cut).map((x) => ({ you: x.who === "you", text: x.text })),
    facts: talk.filter((x) => x.keep).map((x) => x.text).slice(-FACTS),
    earlier: all.slice(0, cut).filter((x) => x.who === "app").map((x) => x.text).slice(-EARLIER),
  };
}
