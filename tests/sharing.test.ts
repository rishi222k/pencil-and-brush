import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { begin, decide, RULES, type Fact } from "@/live/decide";
import { reservePhotos, roomIn, sharing } from "@/server/photos";

let now = 1.9e12;
beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(now += 200_000); });
afterEach(() => { vi.useRealTimers(); });
const on = (ms: number) => vi.setSystemTime(now += ms);

test("questions that were not needed are free again, but never more than were kept", () => {
  const back = reservePhotos(40, "extra", "a")!; expect(reservePhotos(4, "extra", "a")).toBeNull();
  back(2); expect(reservePhotos(4, "extra", "a")).toBeTruthy(); expect(reservePhotos(1, "extra", "a")).toBeNull();
  back(500); back(); back(); expect(reservePhotos(38, "extra", "a")).toBeTruthy(); expect(reservePhotos(1, "extra", "a")).toBeNull();
});
test("it knows when there will be room, for one person and for two", () => {
  expect(roomIn(4, "a")).toBe(0); reservePhotos(30, "lesson", "a"); on(10_000); reservePhotos(12, "extra", "a"); expect(roomIn(4, "a")).toBe(50_000);
  on(50_000); expect(roomIn(4, "a")).toBe(0); expect(reservePhotos(4, "extra", "a")).toBeTruthy(); // exactly when it said
  on(61_000); reservePhotos(1, "lesson", "b"); on(1000); reservePhotos(20, "lesson", "a"); expect(roomIn(4, "a")).toBe(59_000); // alone again once the other one's look is a minute old
  on(59_000); expect(reservePhotos(4, "extra", "a")).toBeTruthy(); expect(roomIn(43, "a")).toBeLessThanOrEqual(60_000);
});
test("it knows whether someone else is drawing", () => {
  expect(sharing("a")).toBe(false); reservePhotos(1, "lesson", "a"); expect(sharing("a")).toBe(false); expect(sharing("b")).toBe(true); on(61_000); expect(sharing("b")).toBe(false);
});
test("however many draw, there are never more than 50 questions in a minute", () => {
  const all: { at: number; n: number }[] = []; let seed = 5; const dice = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
  for (let i = 0; i < 3000; i++) { on(dice(900)); const n = 1 + dice(4); if (reservePhotos(n, dice(2) ? "extra" : "lesson", "p" + dice(4))) all.push({ at: now, n }); const minute = all.filter((x) => now - x.at < 60_000).reduce((s, x) => s + x.n, 0); expect(minute).toBeLessThanOrEqual(50); }
});

const remark = { about: "shading", tip: "Move that grey to the left side.", good: "", claim: "signed" }, off = "grey on the left side";
function lesson() {
  let [m] = begin(3, 0, { sees: true, loose: [0] });
  const go = (t: number, f: Fact = { t: "tick" }) => { const [n, acts] = decide(m, f, t); m = n; return acts; };
  go(500, { t: "said", id: m.id });
  const seen = (t: number, patch: Partial<Extract<Fact, { t: "looked" }>> = {}) => go(t, { t: "looked", id: m.looking!.id, view: "clear", done: 1, there: false, off, note: "On the left.", ...patch });
  /** Ticks on, and returns when each look went out. Every photo comes back at once, as `page` says. */
  const run = (from: number, to: number, page: Partial<Extract<Fact, { t: "looked" }>> = {}) => { const looks: { at: number; closer: boolean }[] = [], said: string[] = []; for (let t = from; t <= to; t += 100) for (const a of go(t)) { if (a.do === "tell") said.push(a.note); if (a.do === "look") { looks.push({ at: t, closer: !!a.notice }); for (const b of seen(t, page)) if (b.do === "tell") said.push(b.note); } } return { looks, said }; };
  return { go, seen, run, state: () => m };
}
test("with no room for closer looks it waits for it, and doesn't use it up with plain ones", () => {
  const { go, seen, run, state } = lesson(); go(8500, { t: "changed" }); seen(9000, { remark }); expect(state().hint?.n).toBe(1);
  go(10_200); expect(state().looking).not.toBeNull(); seen(10_400, { later: 30_000, shared: true }); expect(state().closerAt).toBe(40_400);
  const quiet = run(10_500, 40_300); expect(quiet.looks.length).toBeLessThanOrEqual(3); expect(quiet.looks.every((l) => !l.closer)).toBe(true); expect(quiet.said).toEqual([]);
  const then = run(40_400, 46_000, { remark }); expect(then.looks[0].closer).toBe(true); expect(then.said).toEqual([remark.tip]); // the page is as it was, so one more look is enough
});
test("if the page changes while it waits, what was seen before doesn't count for longer than usual", () => {
  const { go, seen, state } = lesson(); go(8500, { t: "changed" }); seen(9000, { remark }); go(10_200); seen(10_400, { later: 30_000 });
  expect(state().hint!.at).toBe(40_400); go(12_000, { t: "changed" }); expect(state().hint!.at).toBeLessThanOrEqual(12_000); expect(12_000 + RULES.recent).toBeLessThan(40_400);
});
test("a finished step is still seen, praised and left behind while closer looks wait", () => {
  const { go, seen, run, state } = lesson(); go(8500, { t: "changed" }); seen(9000, { off: null, done: 0.5, later: 50_000, shared: true });
  go(12_000, { t: "changed" }); const { said } = run(12_100, 24_000, { there: true, off: null, done: 1, note: "The left side is light." }); expect(said.length + Number(state().kind) + state().step).toBeGreaterThan(0); expect(state().kind || state().step === 1).toBe(true);
});
test("what they ask for is always looked at closely, room or not", () => {
  const { go, seen } = lesson(); go(8500, { t: "changed" }); seen(9000, { later: 50_000 }); expect(go(11_000, { t: "meant", wants: "check", words: "How is it?" })).toMatchObject([{ do: "look", asked: true, notice: true, sure: true }]);
});
test("with someone else drawing, a closer look waits for the hand to rest, unless something stands out", () => {
  for (const [shared, seenOff, closer] of [[false, null, true], [true, null, false], [true, off, true]] as const) {
    const { go, seen } = lesson(); go(1000, { t: "hand", moving: true }); go(8500, { t: "changed" }); let looks = 0, closely = 0;
    for (let t = 8600; t < 45_000; t += 100) for (const a of go(t)) if (a.do === "look") { looks++; if (a.notice && looks > 1) closely++; seen(t, { off: seenOff, done: 0.5, shared }); }
    expect(looks).toBeGreaterThan(1); expect(closely > 0, `${shared} ${seenOff}`).toBe(closer);
  }
});
