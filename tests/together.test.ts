import { expect, it } from "vitest";
import { begin, decide, RULES, type Fact } from "@/live/decide";
import type { Coaching } from "@/live/coaching";
import { follows, meaning } from "@/live/session";
import { REGARDING } from "@/live/words";

const change = { t: "changed" } as const;
const part = { t: "meant", wants: "question", words: "Is my left ear okay?", part: true } as const;
type Page = Partial<Extract<Fact, { t: "looked" }>>;
function lesson(coaching: Coaching = "balanced", steps = 3) {
  let [m] = begin(steps, 0, { sees: true, coaching });
  const go = (now: number, f: Fact = { t: "tick" }) => { const [n, acts] = decide(m, f, now); m = n; return acts; };
  go(500, { t: "said", id: m.id });
  const seen = (now: number, patch: Partial<Extract<Fact, { t: "looked" }>> = {}) => go(now, { t: "looked", id: m.looking!.id, view: "clear", done: 0.5, there: false, off: null, note: "The top is round.", ...patch });
  /** Time goes by. Photos come back after a second, and a sentence takes two. Returns everything it said. */
  const pass = (from: number, to: number, page: Page | (() => Page), each?: (t: number) => Fact | null, photo = 1000) => {
    const said: string[] = []; let look = 0, talk = 0; const hear = (acts: ReturnType<typeof go>, t: number) => { for (const a of acts) { if (a.do === "look") look = t + photo; if (a.do === "play" || a.do === "tell" || a.do === "answer") { said.push("clip" in a ? a.clip : "note" in a ? a.note : "answer"); talk = t + 2000; } } };
    for (let t = from; t <= to; t += 100) { const f = each?.(t); if (f) hear(go(t, f), t); if (m.looking && look <= t) hear(seen(t, typeof page === "function" ? page() : page), t); if (m.saying && talk <= t) go(t, { t: "said", id: m.saying.id }); hear(go(t), t); }
    return said;
  };
  return { go, seen, pass, state: () => m };
}

it("a new pencil mark never cuts off a sentence they can already hear", () => {
  const { go, state } = lesson(); go(5000, part); const id = state().saying!.id;
  expect(go(5400, change)).toMatchObject([{ do: "hush" }, { do: "answer" }]); // nothing was heard yet, so it looks at the newer page
  go(6200, { t: "sounds", id: state().saying!.id }); expect(state().saying!.id).toBeGreaterThan(id);
  expect(go(6500, change)).toEqual([]); expect(state().saying).not.toBeNull();
});
it("asking while they go on drawing still gets an answer", () => {
  const { go, seen, state } = lesson(); go(5000, { t: "meant", wants: "check", words: "How am I doing?" });
  go(6500, change); go(8000, change); expect(state().asked).not.toBeNull(); expect(state().looking).not.toBeNull(); // the second photo is on its way, and it is recent enough
  seen(8900, { note: "The top is round.", need: "add 1" }); expect(go(9000).concat(state().saying ? [{ do: "hush" }] : []).length).toBeGreaterThan(0);
});
it("what is still missing is said, also after two tips, and once in a quiet lesson", () => {
  for (const mode of ["balanced", "quiet"] as const) {
    const { pass, state } = lesson(mode), said = pass(600, 90000, { need: "add 1", note: "Now the smaller circle." });
    expect(said.filter((x) => x === "Now the smaller circle.")).toHaveLength(1); expect(state().nudges).toBe(0);
  }
});
it("a question about the lesson right after one about their page is not answered from the photo", () => {
  const { go, state } = lesson(), ask = (now: number, more: object) => { const a = go(now, { t: "meant", wants: "question", words: "Where do I draw the stem?", ...more } as Fact).find((x) => x.do === "answer"); go(now + 3000, { t: "said", id: state().id }); return !!a && "look" in a && a.look === true; };
  expect(ask(5000, { part: true })).toBe(true); expect(ask(15000, { part: false })).toBe(false);
  expect(ask(25000, {})).toBe(true); expect(ask(45000, {})).toBe(true); expect(ask(5000 + RULES.follow + 1000, {})).toBe(false); // unsure ones don't start the time again
});
it("tells going on about the same thing from asking about the lesson", () => {
  for (const w of ["How do I fix that?", "And the other one?", "Is it better now?", "इसे कैसे ठीक करूँ?", "isko kaise theek karun?", "और ये वाला?"]) expect(follows(w)).toBe(true);
  for (const w of ["Where do I draw the stem?", "How big should the circle be?", "Which pencil should I use?", "What is the plus for?", "Stem kahan banau?", "Stem कहाँ बनाऊँ?"]) expect(follows(w)).toBe(false);
});
it("once a step is done, it stays done, and they always hear how to go on", () => {
  const there = { there: true, done: 1, note: "Both circles are in place." };
  /** The kind word was just said, and their hand is on the page. */
  const done = () => { const l = lesson(); let at = 0; for (let t = 600; !at && t < 40000; t += 100) { l.go(t); if (t % 1000 === 0) l.go(t, { t: "hand", moving: t % 2000 === 0 }); if (l.state().looking) l.seen(t, there); if (l.state().kind) at = t; } l.go(at, { t: "said", id: l.state().saying!.id }); l.go(at, { t: "hand", moving: true }); return { ...l, at }; };
  const rests = done(); expect(rests.at).toBeGreaterThan(0);
  const said = rests.pass(rests.at + 100, rests.at + 60000, { view: "covered", there: false, done: 0, note: "" }, (t) => (t === rests.at + 14000 ? { t: "hand", moving: false } : null)); expect(said).toContain("enough"); // the hand lies on the page, so no photo can show it
  const asks = done(); asks.go(asks.at + 200, { t: "meant", wants: "check", words: "How is it?" }); expect(asks.pass(asks.at + 300, asks.at + 4000, { view: "nothing_yet", there: false, done: 0, note: "" })).not.toContain("nothing-yet");
});
it("the last step waits for a real rest before it closes the drawing", () => {
  const { go, pass, state } = lesson("balanced", 1), there = { there: true, done: 1, note: "The shadow is in place." }; let last = 0;
  pass(600, 60000, there, (t) => { if (state().parted && !last) last = t; return t % 3500 === 0 ? { t: "hand", moving: true } : t % 3500 === 500 ? { t: "hand", moving: false } : null; });
  expect(last).toBeGreaterThan(0); expect(state().last).not.toBe("end"); // they go on drawing, with rests of 3 seconds
  go(60100, { t: "hand", moving: false }); expect(pass(60200, 80000, there)).toContain("end");
});
it("okay is not a question, and a covered page is not a fault", () => {
  expect(meaning("theek hai", "nothing", { nothing: 0.9 }, 1).wants).toBe("nothing"); for (const w of ["theek hai?", "theek hai kya", "ye sahi hai?"]) expect(meaning(w, "question", { question: 1 }, 1).wants).toBe("check");
  expect((REGARDING as Record<string, { enum?: string[] }>).differs.enum).toContain("covered");
});
