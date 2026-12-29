import { describe, expect, it } from "vitest";
import { begin, decide, type Act, type Fact } from "@/live/decide";
import { agreed, after, AFTER, SLIPS } from "@/live/after";
import { DRAWINGS } from "@/lib/lessons";
import { LIVE } from "@/live/books";

type Seen = Partial<Extract<Fact, { t: "looked" }>>;
/** A later step in a lesson in which the device never notices a new mark, as with a small drawing in light pencil. `page` is what each photo shows, and a look takes half a second. */
function small(page: (t: number, n: number) => Seen, facts: [number, Fact][] = [], ms = 40_000, requireChange?: number[], step = 1) {
  let [m] = begin(Math.max(4, step + 2), 0, { sees: true, requireChange, from: step - 1 }); const said: { at: number; what: string }[] = [], looks: number[] = []; const ask: { id: number; at: number }[] = [];
  const act = (acts: Act[], t: number) => { for (const a of acts) { if (a.do === "look") { looks.push(t); ask.splice(0, 1, { id: a.id, at: t }); } if (a.do === "tell" || a.do === "play") said.push({ at: t, what: a.do }); } };
  const go = (f: Fact, t: number) => { const [n, acts] = decide(m, f, t); m = n; act(acts, t); }; go({ t: "said", id: m.id }, 10); go({ t: "next" }, 20); const from = m.step;
  const todo = [...facts]; let moved = 0;
  for (let t = 100; t <= ms; t += 50) {
    while (todo.length && todo[0][0] <= t) go(todo.shift()![1], t);
    if (ask.length && t - ask[0].at >= 500) { const { id, at } = ask.pop()!; go({ t: "looked", id, view: "clear", there: false, done: 0, off: null, need: "add 0", note: "n", ...page(at, looks.length) }, t); }
    if (m.saying && t - m.saying.since >= 1500) go({ t: "said", id: m.saying.id }, t);
    go({ t: "tick" }, t); if (!moved && m.step > from) moved = t;
  }
  return { moved, said, looks, mind: m };
}
const hand = (a: number, z: number): [number, Fact][] => [[a, { t: "hand", moving: true }], [z, { t: "hand", moving: false }]];
const half: Seen = { done: 0.5, need: "add 1" }, whole: Seen = { done: 1, there: true, need: null };

describe("a small drawing, where the phone itself notices no new mark", () => {
  it.each([["hand", 4], ["feather", 4], ["shell", 5], ["shell", 6]] as const)("%s %i requires progress even if both models approve the previous picture", (id, number) => {
    const page = () => ({ ...whole, sure: true });
    const replay = (facts: [number, Fact][], ms: number) => small(page, facts, ms, LIVE[id].requireChange, number - 1);
    expect(replay(hand(5000, 9000), 70_000).moved).toBe(0);
    expect(replay([[6000, { t: "meant", wants: "check", words: "Is this right?" }]], 15_000).mind.kind).toBe(false);
    const r = replay([[9000, { t: "changed" }]], 20_000);
    expect(r.moved).toBeGreaterThan(9000);
    expect(r.looks.filter(t => t >= 9000 && t < r.moved).length).toBeGreaterThanOrEqual(2);
  });
  it("goes on soon after the hand stops, because the photos show more and more of the step", () => {
    const r = small((t) => (t < 5000 ? {} : t < 12_000 ? { ...half, hand: true } : { ...whole, sure: true }), hand(4000, 12_000));
    expect(r.moved).toBeGreaterThan(12_000); expect(r.moved).toBeLessThan(16_000);
  });
  it("a second model that found no slip makes one photo enough, and without it a second photo is taken", () => {
    const one = small((t) => (t < 12_000 ? {} : { ...whole, sure: true }), hand(4000, 12_000)), two = small((t) => (t < 12_000 ? {} : whole), hand(4000, 12_000));
    expect(one.moved).toBeGreaterThan(0); expect(two.moved).toBeGreaterThan(one.moved); expect(two.moved).toBeLessThan(18_000);
  });
  it("still doesn't believe a finished step on a page that nobody touched", () => { expect(small(() => whole, [], 24_000).moved).toBe(0); expect(small((t) => (t < 8000 ? {} : { ...whole, sure: true }), [], 24_000).moved).toBe(0); });
  it("never while a hand is over the drawing", () => { expect(small((t) => (t < 5000 ? {} : { ...whole, hand: true, sure: true }), hand(4000, 60_000), 24_000).moved).toBe(0); });
});

describe("the last page, seen by two models", () => {
  it("withholds a score when most points are uncertain", () => {
    const found = agreed(["no", "no", "no", "yes"], [0.1, 0.2, 0.3, 0.2]);
    expect(after("hand", found)).toMatchObject({ match: null, next: [AFTER.hand.more] });
  });
  it("says for every point how it looks when it is not so", () => { for (const d of DRAWINGS) { expect(SLIPS[d.id], d.id).toHaveLength(AFTER[d.id].points.length); for (const s of SLIPS[d.id]) expect(s.trim().length).toBeGreaterThan(10); } });
  it("never calls a shaded palm empty when the second model is sure that it isn't", () => {
    const found = agreed(["yes", "yes", "yes", "no"], [0.16, 0.1, 0.21, 0.1]); expect(found).toEqual(["yes", "yes", "yes", "unsure"]); expect(after("hand", found)!.good).not.toContain(AFTER.hand.points[3].good); expect(after("hand", found)!.next.join()).not.toMatch(/empty/);
  });
  it("names a fault that both see, and says nothing where they disagree", () => { expect(agreed(["no", "yes", "partly", "yes"], [0.69, 0.25, 0.47, 0.75])).toEqual(["no", "yes", "unsure", "unsure"]); expect(after("hand", ["yes", "yes", "yes", "unsure"])!.next.join()).not.toMatch(/palm/); });
  it("withholds unconfirmed faults when the second cannot tell or times out", () => { expect(agreed(["yes", "partly", "no", "absent"], [0.5, 0.5, 0.5, 0.7])).toEqual(["yes", "unsure", "unsure", "absent"]); expect(agreed(["no", "partly", "absent", "yes"], null)).toEqual(["unsure", "unsure", "unsure", "yes"]); });
});

describe("photos in one minute", () => {
  /** The most that go out in any minute, when a hand stops and starts all the time and every step looks finished at once. */
  const most = (page: Seen, every: number) => { const facts = Array.from({ length: Math.floor(90_000 / every) }, (_, i): [number, Fact][] => [[1000 + i * every, { t: "hand", moving: true }], [1000 + i * every + every / 2, { t: "hand", moving: false }], [1000 + i * every + every / 2 + 50, { t: "changed" }]]).flat(), { looks } = small(() => page, facts, 90_000); return Math.max(...looks.map((at) => looks.filter((t) => t >= at && t < at + 60_000).length)); };
  it("stay under the 24 that our server allows one person", () => { for (const page of [half, whole, {}, { ...half, hand: true }, { ...whole, hand: true }]) for (const every of [1500, 3000, 6000, 12_000]) expect(most(page, every), JSON.stringify([page, every])).toBeLessThan(24); });
});
