import { expect, it } from "vitest";
import { begin, decide, RULES, type Fact } from "@/live/decide";
import { cameraPoint, focusAt, freshEffort, needsHelp, type Coaching } from "@/live/coaching";
import { partFocus } from "@/live/size";
import { isEcho, meaning } from "@/live/session";
import { PageChanges } from "@/live/hands";

const tick = { t: "tick" } as const, change = { t: "changed" } as const;
const ask = { t: "meant", wants: "check", words: "How am I doing?" } as const;
const question = { t: "meant", wants: "question", words: "Is my left ear okay?", part: true } as const;
const remark = { about: "shape", region: 1, tip: "Bring the tip of the ear up.", good: "", claim: "signed" };
function lesson(coaching: Coaching = "balanced", loose: number[] = []) {
  let [m] = begin(3, 0, { sees: true, coaching, loose });
  function go(now: number, f: Fact = tick) {
    const [n, actions] = decide(m, f, now); m = n; return actions;
  }
  go(500, { t: "said", id: m.id });
  function seen(now: number, patch: Partial<Extract<Fact, { t: "looked" }>> = {}) {
    return go(now, { t: "looked", id: m.looking!.id, view: "clear", done: 0.5, there: false, off: null, note: "The top is round.", ...patch });
  }
  return { go, seen, state: () => m };
}

it("does not confirm a shape claim across two different regions", () => {
  const { go, seen, state } = lesson();
  go(8500, change); seen(9000, { remark });
  go(9700); seen(10000, { remark: { ...remark, region: 0 } });
  expect(state().hint?.n).toBe(1);
  expect(state().nudges).toBe(0);
  go(10900); expect(seen(11200, { remark: { ...remark, region: 0 } })).toMatchObject([{ do: "tell", note: remark.tip }]);
});

it("on shading, confirms the same remark when one of the two looks can't say where it is", () => {
  const off = "grey on the left side of the box";
  for (const [first, second] of [[undefined, 1], [1, undefined]]) {
    const { go, seen } = lesson("balanced", [0]);
    go(8500, change); seen(9000, { off, remark: { ...remark, region: first } });
    go(10200); expect(seen(10500, { off, remark: { ...remark, region: second } })).toMatchObject([{ do: "tell", note: remark.tip }]);
  }
});

it("anywhere else both looks have to name the same place, as before", () => {
  for (const [loose, off] of [[[], "the ear"], [[0], null]] as [number[], string | null][]) {
    const { go, seen, state } = lesson("balanced", loose);
    go(8500, change); seen(9000, { off, remark });
    go(10200); seen(10500, { off, remark: { ...remark, region: undefined } });
    expect(state().hint?.n).toBe(1); expect(state().nudges).toBe(0);
  }
});

it("a look that can't say where never joins two different places", () => {
  const { go, seen, state } = lesson("quiet");
  go(8500, ask); seen(9000, { remark });
  go(12_000, change); go(12_500, ask); seen(13_000, { remark: { ...remark, region: undefined } });
  go(16_000, change); go(16_500, ask); seen(17_000, { remark: { ...remark, region: 0 } });
  expect(state().hint?.n).toBe(1);
});

it("quiet leaves time to draw but still answers a deliberate check", () => {
  const { go, seen, state } = lesson("quiet");
  for (let t = 6000; t < 50000; t += 6000) {
    const look = go(t, change);
    expect(look[0]).not.toHaveProperty("notice");
    if (state().looking) expect(seen(t + 200, { need: "add 1", off: "left" }).some(a => a.do === "tell")).toBe(false);
  }
  expect(state().nudges).toBe(0);
  expect(go(51000, ask)).toMatchObject([{ do: "look", sure: true }]);
  expect(seen(51400, { remark })).toMatchObject([{ do: "tell", note: remark.tip }]);
  go(53000, { t: "next" }); expect(state().coaching).toBe("quiet");
});

it("checks sooner for intensive coaching and when nearly finished, keeping the rolling cap", () => {
  for (const mode of ["balanced", "intensive"] as const) {
    const { go, seen, state } = lesson(mode);
    go(2000, change); seen(2400);
    expect(go(4800, change).some(a => a.do === "look")).toBe(mode === "intensive");
    for (let t = 5000; t < 59000; t += 300) {
      if (state().looking) seen(t, { done: 0.75 });
      go(t + 100, change);
    }
    expect(state().background.length).toBeLessThanOrEqual(RULES.background);
  }
  const { go, seen } = lesson();
  go(2000, change); seen(2400, { done: 0.75 });
  expect(go(4800, change)).toMatchObject([{ do: "look" }]);
});

it("a learner's question supersedes the background and is refreshed only once after edits", () => {
  const { go, state } = lesson();
  go(4000); const old = state().looking!.id;
  expect(go(4200, question)).toMatchObject([{ do: "answer", look: true }]);
  expect(state().looking).toBeNull();
  expect(go(4300, { t: "unseen", id: old })).toEqual([]);
  expect(go(4400, change)).toMatchObject([{ do: "hush" }, { do: "answer", words: question.words }]);
  expect(go(5000, change)).toEqual([]); // the second photo is recent enough, and they get their answer
  expect(state().saying?.visualQuestion).toBe(question.words);
});

it("keeps a general question alive when a new stroke appears", () => {
  const { go, state } = lesson();
  go(4200, { ...question, part: false, words: "Which pencil?" });
  expect(go(4500, change)).toEqual([]);
  expect(state().saying?.clip).toBe("answer");
});

it("a recent confirmed result can answer once, but taps, changes and expiry require a new picture", () => {
  const { go, seen, state } = lesson();
  go(2000, change); seen(2400, { remark }); go(3200); seen(3500, { remark: { ...remark, tip: "", about: "nothing" } });
  const ready = state();
  expect(ready.reusable).toBe(3200);
  expect(go(3700, ask)).toMatchObject([{ do: "tell", note: "The top is round." }]);
  expect(state().reusable).toBeNull();
  expect(decide(ready, { ...ask, tapped: true }, 3700)[1]).toMatchObject([{ do: "look" }]);
  expect(decide(ready, ask, 6500)[1]).toMatchObject([{ do: "look" }]);
  expect(decide(ready, change, 3750)[0].reusable).toBeNull();
});

it("uses a pause, repeated lightening or two attempts as reasons to check, never as a verdict", () => {
  const fresh = freshEffort(0);
  expect(needsHelp(fresh, 17000, 0)).toBe(true);
  expect(needsHelp(fresh, 17000, 5000)).toBe(false);
  expect(needsHelp({ ...fresh, erased: [2000, 4000] }, 5000, 4500)).toBe(true);
  expect(needsHelp({ ...fresh, erased: [2000, 4000] }, 35000, 34000)).toBe(false);
  const { go, seen } = lesson();
  go(2000, change); seen(2400);
  expect(go(19000)).toMatchObject([{ do: "look", retry: true }]);
  expect(seen(19500)).toEqual([]);
});

it("counts only changed attempts after a tip and clears them when the fix is seen", () => {
  const { go, seen, state } = lesson();
  go(2000, ask); seen(2300, { remark }); go(2500, { t: "said", id: state().id });
  for (const t of [8000, 13500]) { go(t, change); seen(t + 300, { fixed: null, unchanged: true }); }
  expect(state().effort.attempts).toBe(2);
  expect(go(28500, change)).toMatchObject([{ do: "look", retry: true }]);
  seen(28800, { fixed: "You raised the tip." });
  expect(state().effort.attempts).toBe(0);
});

it("an uncertain view cannot count as another unsuccessful correction", () => {
  const { go, seen, state } = lesson();
  go(2000, ask); seen(2300, { remark }); go(2500, { t: "said", id: state().id });
  go(8000, change); seen(8400, { fixed: null });
  expect(state().effort.attempts).toBe(0);
});

it("backs off after the learner talks over a tip, leaving room for direct questions", () => {
  const { go, seen, state } = lesson();
  go(8500, change); seen(8900, { remark }); go(9700); seen(10100, { remark });
  go(10400, { t: "sounds", id: state().id });
  expect(go(10500, { t: "voice", on: true })).toEqual([{ do: "hush" }]);
  go(11000, { t: "voice", on: false });
  expect(go(11200, question)).toMatchObject([{ do: "answer" }]);
  expect(state().lessUntil).toBeGreaterThan(50000);
});

it("a settled cluster getting lighter is a clue, unlike uniform light or hand movement", () => {
  const page = new PageChanges(), paper = new Uint8Array(96 * 96).fill(180);
  const pencil = paper.slice(); pencil.fill(30, 4200, 4220);
  page.feed(pencil, false, 0); page.feed(paper, true, 100);
  expect(page.lightened).toBe(false);
  page.feed(paper, false, 500); expect(page.feed(paper, false, 750)).toBe(true);
  expect(page.lightened).toBe(true);
  expect(page.feed(paper.map(n => n + 20), false, 1000)).toBe(false);
  expect(page.lightened).toBe(false);
});

it("only points at a located part, and maps the mark back to each camera orientation", () => {
  const p = focusAt(200, 400)!;
  expect(partFocus(200, 400, [300, 100, 450, 250])).toEqual(p);
  expect(partFocus(200, 400, [600, 500, 800, 700])).toBeUndefined();
  expect(partFocus(200, 400, [-500, 0, 1000, 1000])).toBeUndefined();
  expect(focusAt(NaN, 0)).toBeUndefined();
  expect([0, 1, 2, 3].map(t => cameraPoint(p, t))).toEqual([p, { x: 0.6, y: 0.2 }, { x: 0.8, y: 0.6 }, { x: 0.4, y: 0.8 }]);
});

it("keeps interruptions out of echo suppression and understands short Hinglish requests", () => {
  expect(isEcho("wait draw a circle", "Draw a circle")).toBe(false);
  for (const words of ["Ruko", "hold on!", "एक सेकंड", "please wait"]) expect(meaning(words, "next", { next: 1 }, 1).wants).toBe("wait");
  for (const words of ["Stop. Stop. Hold on.", "wait, wait", "Stop, stop, please!", "रुको, रुको", "ruko ruko zara"]) expect(meaning(words, "question", { question: 1 }, 1).wants).toBe("wait");
  for (const words of ["Where do I stop?", "Wait, is this right?", "Should I stop the line here?"]) expect(meaning(words, "question", { question: 1 }, 1).wants).not.toBe("wait");
  for (const words of ["ye sahi hai?", "ab kaisi lag rahi hai", "check karo"]) expect(meaning(words, "question", { question: 1 }, 1).wants).toBe("check");
});
