import { describe, expect, it } from "vitest";
import { begin, decide, RULES, type Act, type Fact, type Mind } from "@/live/decide";
import { Ears, FRAME } from "@/live/ears";
import { Hands } from "@/live/hands";
import { Look } from "@/live/look";
import { lines } from "./whole";

type Sees = Partial<Extract<Fact, { t: "looked" }>> | "fails" | "never" | /** our own server turned it away */ "refused";
/** What was passed on, in order. */
const notes = (r: ReturnType<typeof play>) => r.tells.map((t) => (t.act as { note: string }).note);
/** They say something that means this. */
const says = (at: number, wants: Extract<Fact, { t: "meant" }>["wants"], words = wants as string): [number, Fact][] => [[at - 900, { t: "voice", on: true }], [at - 200, { t: "voice", on: false }], [at, { t: "meant", wants, words }]];
/** A lesson led by photos. `sees` says what the vision model answers at each moment. Answers take 600 ms, sentences two seconds. */
function play(sees: (t: number, step: number) => Sees, facts: [number, Fact][] = [], ms = 40_000, loose: number[] = []) {
  let [m, acts]: [Mind, Act[]] = begin(3, 0, { sees: true, loose }); const log: { at: number; act: Act }[] = [], soon: [number, Fact][] = [...facts];
  const carry = (list: Act[], t: number) => { for (const act of list) {
    log.push({ at: t, act }); if (act.do === "hush") for (const x of [...soon]) if (x[1].t === "said") soon.splice(soon.indexOf(x), 1);
    if (act.do === "look") { const s = sees(t, act.step); if (s === "fails") soon.push([t + 600, { t: "unseen", id: act.id }]); else if (s === "refused") soon.push([t + 100, { t: "unseen", id: act.id, refused: true }]); else if (s !== "never") soon.push([t + 600, { t: "looked", id: act.id, view: "clear", there: false, done: 0.5, off: null, note: `note ${act.step}`, ...s }]); }
    else if ("id" in act) soon.push([t + 2000, { t: "said", id: act.id }]);
  } };
  carry(acts, 0);
  for (let t = 50; t <= ms; t += 50) { const now = soon.filter((x) => x[0] <= t); for (const x of now) soon.splice(soon.indexOf(x), 1); for (const f of [...now.map((x) => x[1]), { t: "tick" } as Fact]) { [m, acts] = decide(m, f, t); carry(acts, t); } }
  const of = (d: string) => log.filter((l) => l.act.do === d); return { m, log, looks: of("look"), tells: of("tell"), clips: of("play").map((l) => ({ at: l.at, what: (l.act as { clip: string }).clip })), shows: of("show") };
}
const ask = (at: number, words = "is this right?"): [number, Fact][] => [[at - 900, { t: "voice", on: true }], [at - 200, { t: "voice", on: false }], [at, { t: "meant", wants: "check", words }]];
/** The device was fooled by the table: it thinks a hand hides the page and a line is off. */
const fooled: Fact = { t: "page", done: 0.1, sure: false, hidden: 0.7, drawing: false, slip: { line: "1 down", at: [10, 10] } };

describe("what they are drawing", () => {
  const dog = { about: "subject", other: "dog", tip: "Those long ears look like a dog's. For a cat, turn the tips upwards.", claim: "sealed", good: "" };
  const photo = { done: 0, note: "", remark: dog };
  it("checks visible marks even with zero matching parts, confirms on another photo and speaks once", () => {
    let first = true;
    const r = play(() => {
      if (!first) return photo;
      first = false;
      return { done: 0 };
    }, [], 90_000);
    expect(r.looks[1].act).toMatchObject({ notice: true });
    expect(r.looks[2].act).toMatchObject({ notice: true, sure: true });
    expect(notes(r)).toEqual([dog.tip]);
    expect(r.tells[0].at).toBeGreaterThanOrEqual(RULES.settle);
    expect(r.tells[0].at).toBeLessThan(15_000);
    expect(r.m.step).toBe(0);
  });
  it("a spoken or tapped check gives the correction without announcing either photo", () => {
    for (const tapped of [true, undefined] as const) {
      const r = play(() => photo, [[3000, { t: "meant", wants: "check", words: "", tapped }]], 10_000);
      expect(r.looks).toHaveLength(2);
      expect(r.looks.every(({ act }) => act.do === "look" && act.sure)).toBe(true);
      expect(r.clips.map((c) => c.what)).toEqual(["step"]);
      expect(notes(r)).toEqual([dog.tip]);
    }
  });
  it("never names a subject after conflicting, uncertain, obscured or poorly lit evidence", () => {
    for (const second of [{ remark: { ...dog, other: "fox" } }, { remark: null }, { view: "covered" }, { light: "glare" }] as const) {
      let first = true;
      const r = play(() => { if (!first) return { ...photo, ...second }; first = false; return photo; }, ask(3000), 6000);
      expect(notes(r)).toEqual([]);
      expect(r.m.hint?.other).not.toBe("dog");
    }
  });
});

describe("a vision model leads", () => {
  it("a hand left over the page does not set off a run of looks", () => {
    const r = play((t) => (t < 4500 ? { there: true } : { view: "covered" }), [], 126_000); expect(r.looks.length).toBeLessThan(12); expect(r.tells).toHaveLength(0);
  });
  it("a long answer can be talked over until its last word, and nothing else starts meanwhile", () => {
    let [m] = begin(3, 0, { sees: true }); const on = (f: Fact, t: number) => { const [n, a] = decide(m, f, t); m = n; return a; }; on({ t: "said", id: m.saying!.id }, 1000);
    on({ t: "voice", on: true }, 2000); on({ t: "voice", on: false }, 3000); on({ t: "meant", wants: "question", words: "how dark?" }, 3300); const id = m.saying!.id; on({ t: "sounds", id }, 5000);
    for (let t = 5050; t < 16_000; t += 50) expect(on({ t: "tick" }, t).filter((a) => a.do !== "look")).toEqual([]);
    expect(on({ t: "voice", on: true }, 16_000)).toEqual([{ do: "hush" }]);
    // One whose sound never comes gives up and says so, so it cannot block the lesson or leave them waiting.
    on({ t: "voice", on: false }, 16_500); on({ t: "meant", wants: "question", words: "how dark?" }, 17_000); on({ t: "tick" }, 17_000 + RULES.giveUp + 50); expect(m.saying?.clip).toBe("lost");
  });
  it("a good drawing: says that the step is there, and goes on to the next by itself, whatever the device measured", () => {
    const r = play(() => ({ there: true }), Array.from({ length: 600 }, (_, i) => [i * 200, fooled] as [number, Fact]), 120_000);
    expect(r.shows.map((x) => (x.act as { step: number }).step)).toEqual([0, 1, 2]); expect(notes(r)).toEqual(["note 0", "note 1", "note 2"]); expect(r.tells[0].at).toBeLessThan(10_000); expect(r.shows[1].at - r.tells[0].at).toBeLessThan(6000);
    expect(r.clips.map((c) => c.what)).toEqual(["step", "step", "step", "end"]); // it closes by itself, and never asks for "next", never says "your hand is over it", never the wrong slip
  });
  it("a step that is not finished stays until they say next, and they can always go on sooner", () => {
    const r = play(() => ({ there: false }), [[20_000, { t: "next" }], ...says(50_000, "next")], 120_000); expect(r.m.step).toBe(2); expect(r.shows.map((x) => x.at)).toEqual([0, 20_000, 50_000]);
    expect(r.clips.map((c) => c.what)).toEqual(["step", "step", "step"]); expect(play(() => ({ there: true }), [[2000, { t: "next" }], [4000, { t: "next" }], ...says(9000, "next")]).clips).toContainEqual({ at: 9000, what: "end" });
  });
  it("said while it was praising: next is next, and only once", () => {
    const at = play(() => ({ there: true })).tells[0].at, r = play(() => ({ there: true }), [[at + 500, { t: "voice", on: true }], [at + 900, { t: "voice", on: false }], [at + 1200, { t: "meant", wants: "next", words: "next" }]], at + 5000);
    expect(r.m.step).toBe(1); expect(r.clips.map((c) => c.what)).toEqual(["step", "step"]);
  });
  it("goes on only when their hand has come to rest, and not while they still talk", () => {
    const draws = play((t, step) => ({ there: !step, hand: t >= 7000 && t < 12_000 }), [[7000, { t: "hand", moving: true }], [12_000, { t: "hand", moving: false }]], 40_000); expect(draws.tells[0].at).toBeLessThan(7000); expect(draws.shows[1].at).toBeGreaterThanOrEqual(12_000 + RULES.still);
    const talks = play((_, step) => ({ there: !step }), [[7000, { t: "voice", on: true }], [20_000, { t: "voice", on: false }]], 40_000); expect(talks.shows[1].at).toBeGreaterThan(20_000);
    const asks = play((_, step) => ({ there: !step }), says(7000, "question"), 60_000); expect(asks.log.some((l) => l.act.do === "answer")).toBe(true); expect(asks.shows[1].at).toBeGreaterThanOrEqual(7000 + RULES.answered);
  });
  it("something moves in the picture without a break, such as light on a shiny pencil: a finished step still goes on in good time", () => {
    const busy: [number, Fact][] = [[500, { t: "hand", moving: true }]], r = play((_, step) => ({ there: !step }), busy, 60_000); expect(r.shows[1].at - r.tells[0].at).toBeLessThanOrEqual(RULES.patient + 2000);
    const tip = play((_, step) => (step ? {} : { there: true, technique: "adjust", note: "Soften the edge." }), busy, 60_000); expect(notes(tip)).toEqual(["Soften the edge."]); expect(tip.shows[1].at - tip.tells[0].at).toBeLessThan(RULES.plenty + 4000);
  });
  it("a model that is unsure of every other photo doesn't hold back a finished step, and one that is mostly unsure doesn't let it pass", () => {
    const every = (n: number) => { let i = 0; return play((_, step) => ({ there: !step && i++ % n === 0, need: "add 1" }), [], 90_000); };
    expect(every(2).shows[1].at).toBeLessThan(40_000); expect(every(3).m.step).toBe(0); expect(every(4).tells.length + every(4).m.step).toBeLessThanOrEqual(1);
  });
  it("once it has said that the step is there, later photos that show it less well don't take that back", () => {
    const seen = (bad: number) => { let at = 0, i = 0; return play((t, step) => { if (step) return {}; if (i++ < 2) { at = t; return { there: true }; } return t > at && i <= 2 + bad ? { need: "add 1" } : { there: true }; }, [[8000, { t: "hand", moving: true }], [12_000, { t: "hand", moving: false }], [13_000, { t: "hand", moving: true }], [16_000, { t: "hand", moving: false }]], 60_000); };
    expect(seen(1).shows[1].at).toBeLessThan(25_000); expect(seen(60).m.step).toBe(1);
  });
  it("asked while the page is hidden: looks often at first, and then takes it easy", () => {
    const r = play(() => ({ view: "covered" }), [[500, { t: "hand", moving: true }], ...ask(3000)], 90_000), between = (a: number, b: number) => r.looks.filter((l) => l.at >= a && l.at < b).length;
    expect(between(3000, 23_000)).toBeGreaterThan(4); expect(between(40_000, 80_000)).toBeLessThanOrEqual(5);
  });
  it("a sentence whose sound never ends doesn't hold up the lesson for ever", () => {
    let [m] = begin(3, 0, { sees: true }); for (let t = 50; t <= RULES.longest + 200; t += 50) [m] = decide(m, { t: "tick" }, t); expect(m.saying).toBe(null);
  });
  it("something to try on a step that is there: they get time for it, and are never held back by it", () => {
    const r = play((_, step) => (step ? {} : { there: true, technique: "adjust", note: "Soften the edge." }), [], 60_000), told = r.tells[0].at; expect(notes(r)).toEqual(["Soften the edge."]);
    expect(r.shows[1].at - told).toBeGreaterThanOrEqual(RULES.attempt); expect(r.shows[1].at - told).toBeLessThan(RULES.attempt + 6000); expect(r.clips.map((c) => c.what)).toEqual(["step", "step"]);
  });
  it("told once, and they leave it like that: it takes their word and goes on. A part that is not drawn yet is not left out like that", () => {
    const what = (need: string, loose: number[] = [0]) => play((_, step) => (step ? {} : { done: 0.5, need, note: "Darker on the right." }), [], 90_000, loose);
    const shade = what("more 0"); expect(notes(shade)).toEqual(["Darker on the right."]); expect(shade.clips.map((c) => c.what)).toEqual(["step", "fine", "step"]); expect(what("add 1").m.step).toBe(0);
  });
  it("previous shading cannot complete a new step after a reminder, even on a direct check", () => {
    // Untouched Ball 3 and Pear 4 both returned a half-finished shading step in the replay.
    const check = (facts: [number, Fact][]) => play(() => ({ done: 0.5, need: "more 0", note: "Darker on the right." }),
      [[3000, { t: "next" }], ...facts], 80_000, [1]);
    for (const facts of [[], ask(16000), [...ask(16000), ...ask(48000)]]) {
      const r = check(facts); expect(r.m.step).toBe(1); expect(r.m.kind).toBe(false);
    }
    expect(check([[30000, { t: "changed" }]]).m.step).toBe(2);
    expect(check([[30000, { t: "next" }]]).m.step).toBe(2);
  });
  it("cut off before they heard what to draw: it answers, and then says it again, once", () => {
    const empty = () => ({ view: "nothing_yet" as const, done: 0 }), asks = (on: number, left: number, wants: "question" | "wait" | "next" = "question"): [number, Fact][] => [[on, { t: "voice", on: true, left }], [on + 700, { t: "voice", on: false }], [on + 900, { t: "meant", wants, words: "which side?" }]];
    const what = (facts: [number, Fact][]) => play(empty, facts, 15_000).clips; expect(what(asks(800, 6)).map((c) => c.what)).toEqual(["step", "step"]); expect(what(asks(800, 6))[1].at).toBe(800 + 900 + 2000);
    expect(what(asks(800, 1)).map((c) => c.what)).toEqual(["step"]); // they had heard nearly all of it
    expect(what(asks(3000, 0)).map((c) => c.what)).toEqual(["step"]); // it had finished
    expect(what([...asks(800, 6), ...asks(2200, 3)]).map((c) => c.what)).toEqual(["step", "step"]); // they asked again during the answer
    expect(what(asks(800, 6, "wait")).map((c) => c.what)).toEqual(["step", "wait"]); // they want quiet
    expect(play(empty, asks(800, 6, "next"), 15_000).clips.map((c) => c.what)).toEqual(["step", "step"]); // the next step, once
  });
  it("a half-drawn line that nobody has touched since is never called good, and once they add to it the lesson goes on", () => {
    const half = (_: number, step: number) => (step ? {} : { done: 0.5, need: "more 0", note: "Take the circle all the way round, so it closes." });
    for (const facts of [[], ask(12_000), [...ask(12_000), ...ask(40_000)]]) { const r = play(half, facts, 120_000); expect(notes(r).length).toBeGreaterThan(0); expect(r.clips.map((c) => c.what)).toEqual(["step"]); expect(r.m.step).toBe(0); }
    expect(notes(play(half, [...ask(12_000), ...ask(40_000)], 60_000))).toHaveLength(2); // they asked again, so they hear it again
    const r = play(half, [...ask(12_000), [30_000, { t: "changed" }]], 90_000); expect(r.clips.find((c) => c.what === "fine")!.at).toBeGreaterThanOrEqual(30_000 + RULES.attempt); expect(r.m.step).toBe(1);
  });
  it("two looks that both see a finished step but not the same thing in it still count as two, and it says only that it looks good", () => {
    let n = 0; const r = play((_, step) => (step ? {} : { there: true, technique: n % 2 ? "working" : "adjust", note: n++ % 2 ? "Soft fade." : "Hard edge." }), [], 30_000); expect(notes(r)).toEqual([]); expect(r.clips.map((c) => c.what)).toEqual(["step", "fine", "step"]);
  });
  it("\"okay\" gets a quiet look: nothing is said about it, and a finished step goes on", () => {
    const open = play(() => ({ there: false }), says(9000, "maybe"), 14_000); expect(open.looks.some((l) => l.at === 9000)).toBe(true); expect(open.clips).toHaveLength(1); expect(open.tells).toHaveLength(0);
    const empty = play(() => ({ view: "nothing_yet", done: 0 }), [...says(9000, "maybe"), ...says(20_000, "maybe")], 40_000); expect(empty.clips).toHaveLength(1); expect(empty.tells).toHaveLength(0);
  });
  it("an unfinished drawing: waits quietly for as long as it takes", () => { const r = play(() => ({ there: false }), [], 120_000); expect(r.m.step).toBe(0); expect(r.tells).toHaveLength(0); expect(r.clips).toHaveLength(1); expect(r.looks.length).toBeLessThan(9); });
  it("one look is not enough to praise it, or to say something looks different", () => {
    let n = 0; expect(play(() => ({ there: n++ === 0 }), [], 12_000).tells).toHaveLength(0);
    n = 0; expect(play(() => ({ off: n++ === 0 ? "the eye" : null }), [], 60_000).tells).toHaveLength(0);
  });
  it("after an optional tip, notices a real change once, and then goes on", () => {
    const r = play((t, step) => step ? {} : t < 15_000 ? { there: true, technique: "adjust", note: "Soften the edge." }
      : { there: true, technique: "working", note: "The grey fades gently now." }, [[13_000, { t: "hand", moving: true }], [15_000, { t: "hand", moving: false }]], 80_000);
    expect(notes(r)).toEqual(["Soften the edge.", "The grey fades gently now."]);
    expect(r.clips.map(c => c.what)).toEqual(["step", "step"]);
    expect(r.looks.filter(x => x.at >= 15_000 && x.at < r.tells[1].at)).toHaveLength(2);
    expect(r.m.step).toBe(1);
  });
  it("the same part in another place twice: says so once, and not again", () => { const r = play((_, step) => step ? {} : ({ off: "the eye", note: "Try the eye a little higher." }), [], 120_000); expect(r.tells.map((t) => (t.act as { note: string }).note)).toEqual(["Try the eye a little higher."]); });
  it("while something never stops moving it speaks up late and once, and it lets them draw for a while before it says that the step is there", () => {
    const busy: [number, Fact][] = [[500, { t: "hand", moving: true }]], off = play((_, step) => step ? {} : ({ off: "the eye" }), busy, 60_000); expect(off.tells).toHaveLength(1); expect(off.tells[0].at).toBeGreaterThan(30_000); expect(off.looks.length).toBeLessThanOrEqual(8); // one more than the usual pace: the page as it was when step 2 began
    const over = play((_, step) => ({ there: !step, hand: true }), busy, 60_000), beside = play((_, step) => ({ there: !step }), busy, 60_000); expect(over.tells).toHaveLength(0); expect(over.shows).toHaveLength(1); expect(beside.tells).toHaveLength(1); expect(beside.tells[0].at).toBeLessThan(15_000);
  });
  it("part of the step is there and one thing is still missing: names it once, in a short rest, and not in the first seconds", () => {
    const r = play(() => ({ done: 0.5, need: "add 1", note: "Now the smaller circle." }), [], 120_000); expect(notes(r)).toEqual(["Now the smaller circle."]); expect(r.tells[0].at).toBeGreaterThanOrEqual(RULES.idle); expect(r.m.step).toBe(0);
    expect(play(() => ({ done: 0, need: "add 0" }), [], 120_000).tells).toHaveLength(0); // an empty page is someone who has not begun
    let n = 0; expect(play(() => ({ done: 0.5, need: n++ % 2 ? "add 1" : "add 0" }), [], 120_000).tells).toHaveLength(0); // it cannot make up its mind, so it keeps quiet
    expect(play(() => ({ done: 0.5, need: "add 1" }), [[500, { t: "hand", moving: true }]], 60_000).tells[0].at).toBeGreaterThan(30_000); // light on a shiny pencil can look like a hand that never rests
  });
  it("about the part they are drawing now, it waits until they have really stopped", () => {
    // The hand rests for one second in every three. That is long enough to be told about the next thing, and too short to be told about this one.
    const hand = Array.from({ length: 40 }, (_, i) => [[i * 3000, { t: "hand", moving: true }], [i * 3000 + 2000, { t: "hand", moving: false }]] as [number, Fact][]).flat();
    expect(play(() => ({ done: 0.75, need: "more 1" }), hand, 100_000).tells).toHaveLength(0); expect(play(() => ({ done: 0.5, need: "add 1" }), hand, 100_000).tells).toHaveLength(1);
    expect(play((_, step) => step ? {} : ({ done: 0.75, need: "more 1" }), hand.filter((f) => f[0] < 39_000), 100_000).tells).toHaveLength(1);
  });
  it("asked if it is right: takes a new photo without a word, answers from that, and goes on", () => {
    const r = play((t, step) => ({ there: !step && t > 9000, note: t > 9000 ? "Those curves flow nicely." : "old" }), ask(10_000), 18_000);
    expect(r.clips.map((c) => c.what)).toEqual(["step", "step"]); expect(r.looks.find((l) => l.at === 10_000)!.act).toMatchObject({ asked: true }); expect(r.looks.some((l) => l.at === 10_000)).toBe(true);
    expect(r.tells[0].act).toMatchObject({ note: "Those curves flow nicely." }); expect(r.tells[0].at).toBeLessThan(12_300); expect(r.m.step).toBe(1);
  });
  it("keeps the checking indicator silent even on repeated slow requests", () => {
    let [m] = begin(3, 0, { sees: true }); const said: string[] = [], go = (f: Fact, t: number) => { const [n, a] = decide(m, f, t); m = n; for (const x of a) if (x.do === "play") { said.push(x.clip); [m] = decide(m, { t: "said", id: x.id }, t); } };
    for (let t = 3000; t < 26_000; t += 50) { if (t % 7000 === 0) go({ t: "meant", wants: "check", words: "like this?", tapped: true }, t); go({ t: "tick" }, t); } expect(said).not.toContain("looking");
  });
  it("asked while something covers the drawing, while the page is empty, and when the look fails or never comes back", () => {
    const second = (s: Sees) => play(() => s, ask(10_000), 22_000).clips.map((c) => c.what).slice(1);
    expect(second({ view: "covered" })).toEqual(["hand"]); expect(second({ view: "nothing_yet", done: 0 })).toEqual(["nothing-yet"]); expect(second("fails")).toEqual(["no-look"]); expect(second("never")).toEqual(["no-look"]);
  });
  it("asked, and one photo says a part is off: looks again before saying so", () => {
    let n = 0; const once = play((t) => (t < 9000 ? { there: false } : n++ === 0 ? { off: "the eye", note: "Move the eye." } : { there: true, note: "Those curves flow nicely." }), ask(10_000), 14_000);
    expect(once.tells.map((t) => (t.act as { note: string }).note)).toEqual(["Those curves flow nicely."]); expect(once.tells[0].at).toBeLessThan(12_300);
    const both = play((t) => (t < 9000 ? { there: false } : { off: "the eye", note: "Move the eye." }), ask(10_000), 14_000); expect(both.tells.map((t) => (t.act as { note: string }).note)).toEqual(["Move the eye."]); expect(both.looks.filter((l) => l.at >= 10_000 && l.at < 12_000)).toHaveLength(2);
  });
  it("asked, and that photo fails: says so, and never answers from an older one", () => {
    const r = play((t) => (t < 9000 ? { note: "old" } : "fails"), ask(10_000), 16_000); expect(r.tells).toHaveLength(0); expect(r.clips.at(-1)!.what).toBe("no-look");
  });
  it("speaking while it looks: there is no filler to stop and a late answer never talks over them", () => {
    const r = play(() => ({ there: false, note: "late" }), [...ask(10_000), [10_300, { t: "voice", on: true }], [14_000, { t: "voice", on: false }], [14_200, { t: "meant", wants: "question", words: "where is the tail?" }]], 24_000);
    expect(r.log.some((l) => l.act.do === "hush" && l.at === 10_300)).toBe(false); expect(r.tells).toHaveLength(0); expect(r.log.find((l) => l.act.do === "answer")!.act).toMatchObject({ words: "where is the tail?", view: "clear", noticed: "late" });
  });
  it("a photo of the last step says nothing about this one", () => { let [m] = begin(3, 0, { sees: true }); [m] = decide(m, { t: "tick" }, 4100); const id = m.looking!.id; [m] = decide(m, { t: "next" }, 4200); [m] = decide(m, { t: "looked", id, view: "clear", there: true, done: 1, off: null, note: "x" }, 4300); expect(m).toMatchObject({ step: 1, agree: 0, glance: null }); });
  it("with no connection for its voice, a good look still gets an answer, and it goes on", () => { const r = play((_, step) => ({ there: !step }), [[100, { t: "wire", up: false }], ...ask(3500)], 9000); expect(r.clips.map((c) => c.what).slice(-2)).toEqual(["fine", "step"]); expect(r.m.step).toBe(1); });
  it("with no connection for its voice, it still says exactly what it saw, and not that it cannot tell", () => {
    for (const there of [true, false]) { const r = play(() => ({ there, done: 0.5, off: null, note: "Draw the smaller circle on top." }), [[100, { t: "wire", up: false }], ...ask(3500)], 9000), said = r.log.filter((l) => l.act.do === "play" && l.act.clip === (there ? "fine" : "not-sure")); expect(said[0].act).toMatchObject({ line: "Draw the smaller circle on top." }); expect(r.tells).toHaveLength(0); }
  });
  it("on shading, a part in another place gets the closer look soon, whenever they start", () => {
    for (let start = 3000; start <= 12_000; start += 250) {
      const stop = start + 6000, r = play((t) => (t < start + 2500 ? { done: 0, need: "add 0" } : { done: 1, off: "the grey" }), [[start, { t: "hand", moving: true }], [stop, { t: "hand", moving: false }]], 60_000, [0]);
      expect(r.looks.find((l) => l.at >= stop && (l.act as { notice?: true }).notice)!.at - stop, `they start at ${start}`).toBeLessThan(6000);
    }
  });
  it("on shading it never brings up a difference by itself", () => { expect(play(() => ({ off: "the scales" }), [], 60_000, [0]).tells).toHaveLength(0); });
  it("in shading: one suggestion, then it is theirs to judge, and it never asks for more a second time", () => {
    const lighter = (_: number, step: number): Sees => step ? {} : ({ there: false, done: 0.33, note: "Press harder on the top fin." }), twice = play(lighter, [...ask(8000, "like this?"), ...ask(16_000, "like this?")], 22_000, [0]);
    expect(twice.tells.map((t) => (t.act as { note: string }).note)).toEqual(["Press harder on the top fin."]); expect(twice.clips.map((c) => c.what)).toEqual(["step", "fine", "step"]); expect(twice.m.step).toBe(1);
  });
  it("with nothing drawn yet, and with half of the lines, asking twice gets the same honest answer twice", () => {
    for (const [done, loose] of [[0, [0]], [0.4, []]] as [number, number[]][]) { const r = play(() => ({ done, note: "Press harder." }), [...ask(8000), ...ask(20_000)], 30_000, loose); expect(notes(r)).toEqual(["Press harder.", "Press harder."]); expect(r.m.step).toBe(0); }
  });
  it("going back: the step before comes back at once, and it does not praise or push them there", () => {
    for (const back of [says(30_000, "back"), [[30_000, { t: "back" }]] as [number, Fact][]]) {
      const r = play((_, step) => ({ there: !step }), [[7000, { t: "next" }], ...back, [80_000, { t: "next" }]], 100_000); expect(r.shows.map((x) => [(x.act as { step: number }).step, x.at]).slice(0, 4)).toEqual([[0, 0], [1, 7000], [0, 30_000], [1, 80_000]]);
      expect(r.clips.filter((c) => c.at >= 30_000 && c.at < 80_000).map((c) => c.what)).toEqual(["back"]); expect(r.tells.filter((t) => t.at >= 30_000 && t.at < 80_000)).toHaveLength(0);
    }
  });
  it("back on a step where something is still missing, it helps there again", () => {
    const r = play((t, step) => (step ? {} : t > 20_000 && t < 60_000 ? { done: 0.5, need: "add 1", note: "Now the smaller circle." } : { there: true }), [[4000, { t: "next" }], [20_000, { t: "back" }]], 90_000);
    expect(notes(r)).toEqual(["Now the smaller circle.", "note 0"]);
    const drew = play((_, step) => ({ there: !step }), [[8000, { t: "next" }], [20_000, { t: "back" }], [30_000, { t: "hand", moving: true }], [36_000, { t: "hand", moving: false }]], 60_000); expect(drew.m.step).toBe(1); // they changed what they came back for
  });
  it("there is nothing before the first step, so back says that step again", () => { const r = play(() => ({}), says(10_000, "back"), 14_000); expect(r.m.step).toBe(0); expect(r.shows).toHaveLength(1); expect(r.clips.map((c) => c.what)).toEqual(["step", "step"]); });
  it("a photo of the step they left says nothing about the one they went back to", () => { let [m] = begin(3, 0, { sees: true }); [m] = decide(m, { t: "next" }, 1000); [m] = decide(m, { t: "said", id: m.saying!.id }, 3000); [m] = decide(m, { t: "tick" }, 5100); const id = m.looking!.id; [m] = decide(m, { t: "back" }, 5200); [m] = decide(m, { t: "looked", id, view: "clear", there: false, done: 0, off: null, note: "x" }, 5300); expect(m).toMatchObject({ step: 0, glance: null, again: true }); });
  it("asked for a moment: says take your time, and starts nothing for a while. A question is still answered", () => {
    const need = (): Sees => ({ done: 0.5, need: "add 1" }), r = play(need, says(16_000, "wait"), 90_000); expect(r.clips[1]).toEqual({ at: 16_000, what: "wait" }); expect(r.tells).toHaveLength(1); expect(r.tells[0].at).toBeGreaterThanOrEqual(16_000 + RULES.hold);
    expect(play(need, [...says(16_000, "wait"), ...says(20_000, "question")], 25_000).log.some((l) => l.act.do === "answer" && l.at === 20_000)).toBe(true);
  });
  it("asked for a moment, and nothing happens on the page: it stays quiet for a whole minute. Once they draw or speak again, the 20 seconds are enough", () => {
    const need = (): Sees => ({ done: 0.5, need: "add 1" }), first = (more: [number, Fact][]) => play(need, [...says(16_000, "wait"), ...more], 100_000).tells[0].at;
    expect(first([])).toBeGreaterThanOrEqual(16_000 + 60_000);
    for (const back of [[[30_000, { t: "changed" }]], says(30_000, "nothing")] as [number, Fact][][]) { expect(first(back)).toBeGreaterThanOrEqual(16_000 + RULES.hold); expect(first(back)).toBeLessThan(60_000); }
  });
  it("asked for a moment, and then drew too lightly for the camera to notice: the hand at work is enough. A hand that only moves away is not", () => {
    const need = (): Sees => ({ done: 0.5, need: "add 1" }), hand = (at: number, moving: boolean): [number, Fact] => [at, { t: "hand", moving }], first = (...more: [number, Fact][]) => play(need, [...says(16_000, "wait"), ...more], 100_000).tells[0].at;
    for (const work of [[hand(20_000, true), hand(31_000, false)], [hand(15_000, true), hand(31_000, false)]]) { expect(first(...work)).toBeGreaterThanOrEqual(16_000 + RULES.hold); expect(first(...work)).toBeLessThan(60_000); }
    expect(first(hand(16_300, true), hand(17_500, false))).toBeGreaterThanOrEqual(16_000 + 60_000);
  });
  it("asked whether it can see: says so at once when it just looked, and otherwise takes a new photo first", () => {
    const now = play(() => ({}), says(9200, "there"), 14_000); expect(now.clips[1]).toEqual({ at: 9200, what: "here" });
    const old = play((t) => (t > 20_000 ? { view: "covered" } : {}), says(24_000, "there"), 30_000); expect(old.clips[1].what).toBe("hand"); expect(old.clips[1].at).toBeGreaterThan(24_000); expect(old.clips[1].at).toBeLessThan(25_000);
  });
  it("a hand over the page does not undo what was seen before it, and is never praised as if it were seen", () => {
    let n = 0; const r = play(() => (n++ === 1 ? { view: "covered", note: "hand" } : { there: true })); expect(notes(r)[0]).toBe("note 0"); expect(r.looks.filter((l) => l.at < r.tells[0].at)).toHaveLength(3); n = 0; expect(play(() => (n++ < 2 ? { there: true, note: "seen" } : { view: "covered", note: "hand" }), [[500, { t: "hand", moving: true }]]).tells.some((t) => (t.act as { note: string }).note === "hand")).toBe(false);
  });
  it("never takes more than 15 photos a minute, even when the hand starts and stops all the time", () => {
    const r = play(() => ({ there: false }), Array.from({ length: 80 }, (_, i) => [i * 750, { t: "hand", moving: i % 2 === 0 }] as [number, Fact]), 60_000); expect(r.looks.length).toBeLessThanOrEqual(15);
  });
  it("20,000 random facts: one voice at a time, never over a person, and a step at a time", () => {
    let seed = 11; const r = () => ((seed = (seed * 48271) % 2147483647) / 2147483647), pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
    for (let run = 0; run < 40; run++) {
      let [m] = begin(5, 0, { sees: true, loose: [3] }), now = 0, talking = false, step = 0;
      for (let i = 0; i < 500; i++) {
        now += Math.floor(r() * 900); const id = m.looking?.id ?? 0;
        const f = pick<() => Fact>([() => ({ t: "tick" }), () => ({ t: "voice", on: !talking }), () => ({ t: "hand", moving: r() > 0.5 }), () => ({ t: "meant", wants: pick(["check", "question", "next", "back", "wait", "there", "repeat", "maybe", "nothing"]), words: "x" }), () => ({ t: "looked", id, view: pick(["clear", "clear", "covered", "nothing_yet"]), there: r() > 0.5, done: r(), off: pick([null, "a", "b"]), need: pick([null, "add 0", "more 1"]), note: "n", remark: pick([null, { about: "size", tip: "t", good: "g", claim: "c" }, { about: "nothing", tip: "", good: "", claim: "" }]), fixed: pick([null, "f"]) }), () => ({ t: "back" }), () => ({ t: "unseen", id }), () => ({ t: "said", id: m.saying?.id ?? 0 }), () => ({ t: "wire", up: r() > 0.3 })])();
        if (f.t === "voice") talking = f.on; const old = m, [n, acts] = decide(m, f, now); m = n;
        let speaking = f.t === "said" || f.t === "wire" || now - (old.saying?.since ?? now) > RULES.giveUp ? null : (old.saying?.id ?? null);
        for (const a of acts) { if (a.do === "hush") speaking = null; if (a.do === "play" || a.do === "answer" || a.do === "tell") { expect(speaking).toBeNull(); expect(talking && f.t !== "next" && f.t !== "back").toBe(false); speaking = a.id; } if (a.do === "show") { const w = f.t === "meant" ? f.wants : f.t; if (w !== "next" && w !== "back") expect(old.kind).toBe(true); expect(a.step).toBe(w === "back" ? step - 1 : step + 1); step = a.step; } }
        expect(m.step).toBe(step);
      }
    }
  });
});

describe("someone beside you: speaks up by itself about your page, and rarely", () => {
  const size = { about: "size", tip: "Your two circles are the same size. Make the top one smaller.", good: "", claim: "seal.size" };
  const none = { about: "nothing", tip: "", good: "", claim: "" }, good = { ...none, good: "Your big circle is lovely and round." };
  const other = (about: string) => ({ ...size, about, tip: `About ${about}.`, claim: `seal.${about}` });
  const drawing: [number, Fact][] = [[500, { t: "hand", moving: true }]];
  const said = (r: ReturnType<typeof play>) => r.log.filter((l) => l.act.do === "tell" || (l.act.do === "play" && l.act.line)).map((l) => (l.act.do === "tell" ? l.act.note : (l.act as { line: string }).line));

  it("nobody asked: two looks agree, it says what it sees on this page once, and never again in two minutes", () => {
    const r = play(() => ({ remark: size }), [], 120_000); expect(notes(r)).toEqual([size.tip]);
    expect(r.tells[0].at).toBeGreaterThanOrEqual(RULES.settle); expect(r.tells[0].at).toBeLessThan(15_000); expect(r.m.step).toBe(0);
  });
  it("also while the hand never stops, and only after the same thing has been there for a while", () => {
    const r = play(() => ({ remark: size }), drawing, 60_000); expect(notes(r)).toEqual([size.tip]); expect(r.tells[0].at).toBeLessThan(25_000);
  });
  it("one look that sees something is not enough, and neither are two that disagree", () => {
    let n = 0; expect(play(() => ({ remark: n++ === 1 ? size : none }), [], 60_000).tells).toHaveLength(0);
    n = 0; const r = play(() => ({ remark: other(n++ % 2 ? "size" : "shape") }), Array.from({ length: 160 }, (_, i) => [i * 750, { t: "hand", moving: i % 2 === 0 }] as [number, Fact]), 120_000);
    expect(r.tells).toHaveLength(0); expect(r.looks.length).toBeLessThanOrEqual(36);
  });
  it("whatever it sees, two things a step at most, and well apart", () => {
    const kinds = ["size", "shape", "place", "joins"], r = play((t, step) => step ? {} : ({ remark: other(kinds[Math.floor(t / 30_000) % 4]), off: t > 60_000 ? "the eye" : null, note: "authored" }), [], 240_000);
    expect(r.tells).toHaveLength(2); expect(r.tells[1].at - r.tells[0].at).toBeGreaterThanOrEqual(RULES.space);
  });
  it("the same slip seen in both ways is brought up once, in the words about this page", () => {
    expect(notes(play((_, step) => step ? {} : ({ off: "the small circle", note: "Move it up a little.", remark: other("place") }), [], 120_000))).toEqual(["About place."]);
  });
  it("they changed it: says so once, after two looks", () => {
    const r = play((t) => (t < 20_000 ? { remark: size } : { remark: none, fixed: "The top circle is smaller now." }), [], 120_000);
    expect(notes(r)).toEqual([size.tip, "The top circle is smaller now."]); expect(r.looks.filter((l) => l.at < r.tells[0].at).every((l) => !(l.act as { open?: string }).open)).toBe(true);
    expect(r.looks.find((l) => l.at > r.tells[0].at)!.act).toMatchObject({ open: "seal.size" });
    let n = 0; expect(notes(play((t) => (t < 20_000 ? { remark: size } : { remark: none, fixed: n++ ? null : "Smaller now." }), [], 60_000))).toEqual([size.tip]);
  });
  it("the change also finished the step: one sentence for both, and then the next step", () => {
    const r = play((t, step) => (step ? {} : t < 20_000 ? { remark: size } : { there: true, remark: good, fixed: "The top circle is smaller now." }), [], 60_000); expect(notes(r)).toEqual([size.tip, "The top circle is smaller now."]); expect(r.clips.map((c) => c.what)).toEqual(["step", "step"]);
  });
  it("not in the first seconds, not over them, and not after they asked for a moment", () => {
    const r = play(() => ({ remark: size }), says(7000, "wait"), 90_000); expect(r.tells[0].at).toBeGreaterThanOrEqual(7000 + RULES.hold);
    const talks = play(() => ({ remark: size }), [[5000, { t: "voice", on: true }]], 40_000); expect(talks.tells).toHaveLength(0);
  });
  it("the step is there: says so in our own words, or what works on this page with the one thing to try", () => {
    expect(notes(play((_, step) => ({ there: !step, remark: good }), [], 60_000))).toEqual(["note 0"]);
    const both = play((_, step) => step ? {} : ({ there: true, remark: { ...size, good: good.good } }), [], 120_000); expect(notes(both)).toEqual([`${good.good} ${size.tip}`]); expect(both.clips.map((c) => c.what)).toEqual(["step", "step"]);
  });
  it("does not praise a page while what it just mentioned is still so, but doesn't hold them back for it either", () => {
    const r = play((t, step) => step ? {} : ({ there: t > 14_000, remark: t < 14_000 ? size : good, fixed: null }), [], 120_000); expect(notes(r)).toEqual([size.tip]); expect(r.clips.map((c) => c.what)).toEqual(["step", "fine", "step"]);
    expect(r.clips[1].at - r.tells[0].at).toBeGreaterThanOrEqual(RULES.attempt); expect(r.shows[1].at - r.tells[0].at).toBeLessThan(25_000);
  });
  it("a step that is done gets no second correction right after a first one", () => {
    const r = play((t, step) => (step ? {} : t < 14_000 ? { remark: size } : { there: true, technique: "adjust", note: "Press lighter.", remark: none, fixed: "Better." }), [], 60_000); expect(notes(r)).toEqual([size.tip, "Better."]); expect(r.clips.map((c) => c.what)).toEqual(["step", "step"]);
  });
  it("asked, it answers at once from one new look, also about something it said before", () => {
    const r = play(() => ({ note: "Now the smaller circle.", remark: { ...size, good: good.good } }), ask(30_000), 36_000); expect(notes(r)).toEqual([size.tip, `${good.good} ${size.tip}`]);
    expect(notes(play(() => ({ note: "Now the smaller circle.", remark: good }), ask(10_000), 14_000))).toEqual([`${good.good} Now the smaller circle.`]);
    expect(r.looks.find((l) => l.at === 30_000)!.act).toMatchObject({ notice: true });
  });
  it("without a microphone it still speaks up, in the same words", () => { expect(said(play(() => ({ remark: size }), [[100, { t: "wire", up: false }]], 60_000))).toEqual([size.tip]); });
  it("a remark about the last step is forgotten in the next", () => {
    const r = play((t, step) => (step === 0 ? { remark: size } : { remark: none }), [[7000, { t: "next" }]], 60_000); expect(r.tells).toHaveLength(0);
  });
  it("asks for this closer look only when it can still be of use", () => {
    const all = play(() => ({ remark: none }), Array.from({ length: 160 }, (_, i) => [i * 750, { t: "hand", moving: i % 2 === 0 }] as [number, Fact]), 60_000).looks; expect(all.filter((l) => (l.act as { notice?: true }).notice).length).toBeLessThanOrEqual(60_000 / RULES.notice + 1);
  });
  it("only pays for the closer questions whose answer it could use", () => {
    type L = { at: number; act: Act }; const more = (l: L) => l.act as { notice?: true; sure?: true; open?: string }, closer = (r: ReturnType<typeof play>) => r.looks.filter((l) => more(l).notice);
    expect(closer(play(() => ({ view: "nothing_yet", done: 0, remark: none }), [], 60_000))).toHaveLength(0); // nothing is drawn yet
    let first = true; const r = play((t) => { const remark = first ? undefined : t < 60_000 ? size : none; first = false; return { remark, fixed: null }; }, [], 90_000), told = r.tells[0].at; expect(notes(r)).toEqual([size.tip]);
    expect(more(closer(r)[0]).sure).toBeUndefined(); expect(more(closer(r)[1]).sure).toBe(true); expect(closer(r)[1].at).toBeLessThan(told); // the first only says what stands out, and nothing is said before the second has made sure
    expect(closer(r).filter((l) => l.at > told && l.at < told + RULES.space - RULES.notice)).toHaveLength(0); // no second correction could be said yet
    const open = r.looks.filter((l) => more(l).open).map((l) => l.at); expect(open.length).toBeGreaterThan(1); open.slice(1).forEach((at, i) => expect(at - open[i]).toBeGreaterThanOrEqual(RULES.notice));
    expect(more(play(() => ({ remark: good }), ask(60_000), 70_000).looks.find((l) => l.at === 60_000)!)).toMatchObject({ notice: true, sure: true }); // asked, it always looks properly
  });
  it("laying the grid over the picture says once what it is for, and never talks over them", () => {
    const r = play(() => ({}), [[9000, { t: "grid" }]], 12_000); expect(r.clips.at(-1)).toEqual({ at: 9000, what: "grid" });
    expect(play(() => ({}), [[8000, { t: "voice", on: true }], [9000, { t: "grid" }]], 12_000).clips.map((c) => c.what)).not.toContain("grid");
  });
  it("a look without a remark changes nothing: the written sentences carry on", () => {
    expect(notes(play((_, step) => ({ there: !step, remark: null })))).toEqual(["note 0"]);
  });
});

describe("noticing the hand", () => {
  const grey = (v: (i: number) => number) => Float32Array.from({ length: 2304 }, (_, i) => v(i));
  it("a hand that draws is moving, a page that lies still is not, and flicker from the camera does not count", () => {
    const h = new Hands(), changes: [number, boolean][] = []; for (let t = 0; t < 8000; t += 100) { const busy = t > 2000 && t < 5000; if (h.feed(grey((i) => (busy && i < 60 && (t / 100) % 2 ? 60 : 180) + ((i * 7 + t) % 9)), t)) changes.push([t, h.moving]); }
    expect(changes.map((c) => c[1])).toEqual([true, false]); expect(changes[0][0]).toBeLessThan(2300); expect(changes[1][0]).toBeGreaterThan(5500); expect(changes[1][0]).toBeLessThan(6800); // it also compares with the page of a second ago, so a slow line counts too
  });
  it("light that changes all over the picture is not a hand, and a hand under changing light still is", () => {
    const moved = (busy: boolean) => { const h = new Hands(); let n = 0; for (let t = 0; t < 8000; t += 100) { const lamp = (t / 100) % 3 ? 1 : 0.8; h.feed(grey((i) => (busy && i < 60 && (t / 100) % 2 ? 60 : 200) * lamp), t); if (h.moving) n++; } return n; };
    expect(moved(false)).toBe(0); expect(moved(true)).toBeGreaterThan(70);
  });
});

describe("a page that is not all in view", () => {
  it("measures nothing on it: no hand in the way, no line that is off, nothing finished", () => {
    // Pale paper fills the picture, over a checked table, with one dark line across it.
    const w = 640, h = 360, data = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const table = x < 60 - y / 6, check = table && (x % 30 < 2 || y % 30 < 2), ink = !table && Math.abs(y - 180 - 60 * Math.sin(x / 90)) < 1.5; data.set(ink || check ? [60, 60, 60, 255] : [205, 203, 200, 255], (y * w + x) * 4); }
    const look = new Look(0); look.begin([], lines[0].add, 0); let any = false;
    for (let t = 0; t < 5; t += 0.2) { const r = look.see({ data, width: w, height: h }, t); if (r.seen) { any = true; expect(r.whole).toBe(false); expect(r.seen).toMatchObject({ slip: null, sure: false, hidden: 0, done: 0 }); } }
    expect(any).toBe(true);
  }, 30_000);
});

describe("a noisy room", () => {
  /** A voice is a low hum with overtones. A fan is hiss at a steady level. */
  const sound = (voice: number, noise: number, n: number) => Float32Array.from({ length: FRAME }, (_, i) => { const t = (n * FRAME + i) / 16_000; return voice * (Math.sin(2 * Math.PI * 140 * t) + 0.5 * Math.sin(2 * Math.PI * 280 * t)) + noise * 1.73 * (Math.sin(n * 7919 + i * 104729.7) > 0 ? 1 : -1) * Math.abs(Math.sin(i * 12.9898 + n * 78.233)); });
  it("never takes a fan for someone who goes on speaking, and still hears them afterwards", () => {
    const ears = new Ears(); let n = 0; const run = (seconds: number, voice: number, noise = 0.03) => { const got: string[] = []; for (let i = 0; i < seconds * 50; i++) { const h = ears.hear(sound(voice, noise, n++)); if (h) got.push(h); } return got; };
    expect(run(1, 0.2)).toEqual(["start"]); expect(run(14, 0)).toEqual(["pause"]); expect(ears.speaking).toBe(false);
    expect(run(1, 0.2)).toEqual(["start"]); expect(run(1, 0)).toEqual(["pause"]); // it has learnt the room, so this time the pause is noticed at once
  });
  it("buttons work even while it thinks someone is speaking", () => {
    const { tells, looks } = play(() => ({}), [[3000, { t: "voice", on: true }], [20_000, { t: "meant", wants: "check", words: "", tapped: true }]], 26_000);
    expect(looks.some((l) => l.at >= 20_000 && l.at < 20_200)).toBe(true); expect(tells.length).toBeGreaterThan(0);
  });
});

describe("a first-time tester on 27 December, issue 50", () => {
  const at = (r: ReturnType<typeof play>, what: string) => r.clips.find((c) => c.what === what)?.at;
  it("goes on within four seconds of saying that the step is done, once the hand has come to rest", () => {
    const r = play((_, step) => ({ there: !step }), [[3000, { t: "hand", moving: true }], [6000, { t: "hand", moving: false }]]);
    expect(r.shows[1].at - r.tells[0].at).toBeLessThanOrEqual(4000);
  });
  it("a hand that keeps moving only delays the next step, and nobody ever has to say next", () => {
    const draws = Array.from({ length: 40 }, (_, i) => [[7000 + i * 2000, { t: "hand", moving: true }], [8500 + i * 2000, { t: "hand", moving: false }]] as [number, Fact][]).flat();
    const r = play((t, step) => ({ there: !step, hand: t >= 7000 }), draws, 100_000); expect(r.tells[0].at).toBeLessThan(7000);
    expect(r.shows[1].at - r.tells[0].at).toBeGreaterThan(RULES.on); expect(r.shows[1].at - r.tells[0].at).toBeLessThan(RULES.finish + 4000);
  });
  it("asked again after it said done: a photo that disagrees never takes it back, and it goes on", () => {
    for (const later of [{ there: false, off: "the grey", note: "The grey goes outside the circle." }, { there: false, need: "more 1", note: "Press harder right under the ball." }]) {
      const r = play((t, step) => (step ? {} : t > 9000 ? later : { there: true, note: "The first grey is done.", hand: t >= 6500 }), [[6500, { t: "hand", moving: true }], ...ask(16_000, "so is this fine?"), [17_000, { t: "hand", moving: false }]], 60_000);
      expect(notes(r)[0]).toBe("The first grey is done."); expect(notes(r)).not.toContain(later.note); expect(at(r, "fine")).toBeLessThan(18_000); expect(r.shows[1].at - at(r, "fine")!).toBeLessThan(5000);
    }
  });
  it("never asks for the same thing twice", () => {
    const more = "Now one very dark line right under the ball.";
    const r = play((_, step) => (step ? {} : { there: true, technique: "adjust", note: more }), [[7000, { t: "hand", moving: true }], ...ask(14_000), [40_000, { t: "hand", moving: false }]], 60_000);
    expect(notes(r).filter((n) => n === more)).toHaveLength(1); expect(at(r, "fine")).toBeDefined(); expect(r.m.step).toBe(1);
  });
  it("a hand resting over a step already called done doesn't hold back the next one", () => {
    const r = play((t, step) => t < 8500 && !step ? { there: true } : { view: "covered" },
      [[8000, { t: "hand", moving: true }], [11000, { t: "hand", moving: false }]], 55_000);
    expect(r.shows[1].at).toBeLessThan(11_000 + RULES.ease + 500);
  });
  it("a hidden, empty or dark photo cannot undo done when asked again", () => {
    for (const later of [{ view: "covered" }, { view: "nothing_yet" }, { light: "dark" }] as const) {
      const r = play((t) => t < 9000 ? { there: true, hand: t >= 6500 } : later,
        [[6500, { t: "hand", moving: true }], ...ask(11_000)], 15_000);
      expect(at(r, "fine")).toBeLessThan(13_000);
      expect(r.clips.map(c => c.what)).not.toContain("nothing-yet");
    }
  });
  it("the final drawing closes by itself, after a rest a little longer than on other steps", () => {
    const [mind] = begin(3, 0, { sees: true });
    const final = { ...mind, step: 2, kind: true, stirred: false, saying: null, spokeAt: 1000, stillAt: 7000 };
    const atRest = (ms: number) => decide(final, { t: "tick" }, 7000 + ms)[0].saying?.clip;
    expect(atRest(RULES.ease)).not.toBe("end");
    expect(atRest(RULES.finishRest - 1)).not.toBe("end");
    expect(atRest(RULES.finishRest)).toBe("end");
  });
  it("a step they came back to still gets a real answer", () => {
    const r = play((_, step) => ({ there: false, need: "add 1", note: step ? "" : "The small circle is missing." }), [[3000, { t: "next" }], [8000, { t: "back" }], ...ask(16_000)], 30_000);
    expect(notes(r)).toContain("The small circle is missing.");
  });
  it("the last step: they hear that it is good, and then it closes, without anyone saying finish", () => {
    const r = play(() => ({ there: true }), [[500, { t: "next" }], [1000, { t: "next" }]], 60_000); expect(at(r, "end")! - r.tells[0].at).toBeLessThan(6000);
  });
  it("28 December: people around them talk, they ask again and again, or the hand covers the page. A finished step still goes on", () => {
    const busy = Array.from({ length: 30 }, (_, i) => says(9000 + i * 6000, "nothing")).flat(), curious = Array.from({ length: 6 }, (_, i) => ask(8000 + i * 7000)).flat();
    for (const what of [busy, curious]) for (const later of [{}, { view: "covered" }, { there: false, need: "add 1" }] as const) {
      const r = play((t, step) => step ? {} : t < 8500 ? { there: true } : { there: true, ...later }, what, 60_000); expect(r.shows[1]?.at).toBeLessThan(20_000);
    }
  });
});

describe("a phone held in the hand", () => {
  /** A dark table, a sheet with a circle on it, and a hand if there is one, all shifted a little as the phone shakes. */
  const seen = (t: number, draws: boolean) => { const dx = Math.round(2 * Math.sin(t * 7)), dy = Math.round(1.5 * Math.sin(t * 5 + 1)), hx = 50 + 6 * Math.sin(t * 9); return Uint8Array.from({ length: 96 * 96 }, (_, i) => { const x = (i % 96) - dx, y = Math.floor(i / 96) - dy; return draws && x > hx && y > 45 && x - hx < y - 40 ? 120 : x < 12 || x > 84 || y < 10 || y > 86 ? 50 : Math.abs(Math.hypot(x - 45, y - 45) - 20) < 1 ? 110 : 225; }); };
  const moving = (draws: boolean) => { const h = new Hands(300); let n = 0; for (let i = 0; i < 100; i++) { h.feed(seen(i / 10, draws), i * 100); if (h.moving) n++; } return n; };
  it("is not a hand that draws, and a hand still is", () => { expect(moving(false)).toBeLessThan(5); expect(moving(true)).toBeGreaterThan(80); });
});

describe("looks that our own server turns away, because many people draw at once or a limit is full", () => {
  it("they ask: it says that it can't tell yet, never that it can't see their page, and does not ask again at once", () => {
    const r = play((t) => (t < 9000 ? { there: false } : "refused"), ask(10_000), 30_000);
    expect(r.clips.map((c) => c.what).slice(1)).toEqual(["not-sure"]); expect(r.looks.filter((l) => l.at >= 10_000)).toHaveLength(1); expect(r.m.refused).toBe(1);
  });
  it("nobody asked: the next look waits half a minute, then a minute each time, and nothing is said", () => {
    const r = play(() => "refused", [], 200_000), at = r.looks.map((l) => l.at), gaps = at.slice(1).map((t, i) => t - at[i]);
    expect(gaps[0]).toBeGreaterThanOrEqual(RULES.crowded); expect(gaps[0]).toBeLessThan(RULES.crowded + 1000); for (const g of gaps.slice(1)) { expect(g).toBeGreaterThanOrEqual(RULES.crowdedMost); expect(g).toBeLessThan(RULES.crowdedMost + 1000); }
    expect(at).toHaveLength(4); expect(r.clips.map((c) => c.what)).toEqual(["step"]); expect(r.tells).toHaveLength(0); expect(r.m.refused).toBe(4);
  });
  it("the first look that works again tells them what they asked about, and looks come as often as before", () => {
    const r = play((t, step) => (t < 9000 ? { there: false } : t < 30_000 ? "refused" : { there: step === 0, note: "Both sides are there." }), ask(10_000), 60_000);
    expect(notes(r)).toEqual(["Both sides are there."]); expect(r.tells[0].at).toBeGreaterThan(40_000); expect(r.tells[0].at).toBeLessThan(45_000); expect(r.m.refused).toBe(0); expect(r.m.spareUntil).toBe(0);
    const calm = play((t) => (t < 30_000 ? "refused" : { there: false }), [], 120_000), later = calm.looks.filter((l) => l.at > 40_000).map((l) => l.at);
    expect(later.length).toBeGreaterThanOrEqual(3); expect(Math.max(...later.slice(1).map((t, i) => t - later[i]))).toBeLessThanOrEqual(RULES.idle + 1000);
  });
  it("a look that fails for another reason is tried once more at once, as before", () => {
    const r = play((t) => (t < 9000 ? { there: false } : "fails"), ask(10_000), 22_000); expect(r.looks.filter((l) => l.at >= 10_000).length).toBeGreaterThanOrEqual(2); expect(r.clips.at(-1)!.what).toBe("no-look"); expect(r.m.refused).toBe(0);
  });
});

describe("nothing can be heard and no look gets through, as when the credits have run out", () => {
  const speaks = (at: number): [number, Fact][] => [[at - 900, { t: "voice", on: true }], [at - 200, { t: "voice", on: false }]];
  it("does not say that it can still see their page", () => {
    const r = play(() => "refused", [[1000, { t: "wire", up: false }], ...speaks(12_000), ...speaks(30_000)], 60_000);
    expect(r.clips.map((c) => c.what)).toEqual(["step"]); expect(r.tells).toHaveLength(0);
  });
  it("says so once a look works again, because then it is true", () => {
    const r = play((t) => (t < 20_000 ? "refused" : { there: false }), [[1000, { t: "wire", up: false }], ...speaks(12_000), ...speaks(70_000)], 80_000);
    expect(r.clips.filter((c) => c.what === "offline").map((c) => c.at)).toEqual([69_800]);
  });
  it("with everything down, it says that it lost their words, once, and never that it can see their page", () => {
    for (const sees of ["fails", "never"] as const) {
      const r = play((t) => (t < 9000 ? { there: false } : sees), [[10_000, { t: "wire", up: false }], ...speaks(24_000), ...speaks(40_000)], 50_000);
      expect(r.clips.map((c) => c.what), sees).toEqual(["step", "lost"]);
    }
    // They speak right after it went, and no look has come back since. It can't know, so it doesn't say so.
    expect(play(() => ({ there: false }), [[11_700, { t: "wire", up: false }], ...speaks(12_000)], 14_000).clips.map((c) => c.what)).toEqual(["step", "lost"]);
  });
  it("with looks that work, it says so the first time they speak, as before", () => {
    const r = play(() => ({ there: false }), [[1000, { t: "wire", up: false }], ...speaks(12_000), ...speaks(30_000)], 40_000);
    expect(r.clips.filter((c) => c.what === "offline").map((c) => c.at)).toEqual([11_800]);
  });
});

describe("a lesson that nobody is at", () => {
  /** How many looks from this moment up to, and not counting, that one. */
  const between = (r: ReturnType<typeof play>, from: number, to: number) => r.looks.filter((l) => l.at >= from && l.at < to).length;
  it("left open with nothing moving: the looks stop after three minutes, and the first move of a hand brings them back", () => {
    const r = play(() => ({ there: false }), [[400_000, { t: "hand", moving: true }], [401_000, { t: "hand", moving: false }]], 460_000);
    expect(between(r, 0, RULES.away)).toBeGreaterThanOrEqual(8); expect(between(r, RULES.away + RULES.idle, 400_000)).toBe(0); expect(between(r, 400_000, 410_000)).toBeGreaterThanOrEqual(1); expect(between(r, 410_000, 460_000)).toBeGreaterThanOrEqual(2);
  });
  it("a new mark or a word brings them back too", () => {
    const mark = play(() => ({ there: false }), [[400_000, { t: "changed" }]], 420_000); expect(between(mark, 250_000, 400_000)).toBe(0); expect(between(mark, 400_000, 410_000)).toBeGreaterThanOrEqual(1);
    const word = play(() => ({ there: false }), says(400_000, "nothing", "hmm"), 430_000); expect(between(word, 250_000, 399_000)).toBe(0); expect(between(word, 399_000, 430_000)).toBeGreaterThanOrEqual(1);
  });
  it("a hidden tab is not looked at, and it looks soon after it is in front again", () => {
    const r = play(() => ({ there: false }), [[20_000, { t: "shown", on: false }], [100_000, { t: "shown", on: true }]], 130_000);
    expect(between(r, 21_000, 100_000)).toBe(0); expect(between(r, 100_000, 106_000)).toBeGreaterThanOrEqual(1); expect(r.m.hidden).toBe(false);
  });
  it("a phone held in the hand moves all along, and that is not someone who has left", () => {
    const r = play(() => ({ there: false }), [[1000, { t: "hand", moving: true }]], 400_000); expect(between(r, 250_000, 400_000)).toBeGreaterThanOrEqual(10);
  });
  it("a look they are still owed is not dropped when the tab is hidden", () => {
    const r = play((t) => (t < 9000 ? { there: false } : t < 30_000 ? "refused" : { there: true, note: "Both sides are there." }), [...ask(10_000), [20_000, { t: "shown", on: false }]], 60_000);
    expect(notes(r)).toContain("Both sides are there.");
  });
});
