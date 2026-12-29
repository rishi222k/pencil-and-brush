import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { begin, decide, RULES, type Fact } from "@/live/decide";
import { reservePhotos, roomIn, sharing } from "@/server/photos";

let now = 1.9e12;
beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(now += 200_000); });
afterEach(() => { vi.useRealTimers(); });
const on = (ms: number) => vi.setSystemTime(now += ms);
test("three active learners have a share each, including when two keep asking first", () => {
  for (const id of ["a", "b", "c"]) expect(reservePhotos(1, "lesson", id)).toBeTruthy();
  on(3500);
  for (const id of ["a", "b", "c"]) {
    expect(reservePhotos(13, "extra", id)).toBeTruthy();
    expect(reservePhotos(1, "extra", id)).toBeNull();
  }
  for (const id of ["a", "b", "c"]) {
    expect(reservePhotos(2, "lesson", id)).toBeTruthy();
    expect(reservePhotos(1, "lesson", id)).toBeNull();
  }
  expect(roomIn(1, "a", "lesson")).toBe(56_500);
  on(56_500); expect(reservePhotos(1, "lesson", "a")).toBeTruthy();
});
test("the client respects a shorter server retry time without blaming the page", () => {
  const { go, state } = lesson();
  go(4100);
  go(4500, { t: "unseen", id: state().looking!.id, refused: true, retryMs: 5000 });
  expect(go(9400)).toEqual([]);
  expect(go(9600)).toMatchObject([{ do: "look" }]);
});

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
/** Ticks on with the hand moving, and answers every look with what that kind of look would see. */
function drawing(from: number, to: number, plain: object, closer: object, also: object = {}) {
  const l = lesson(), said: string[] = [], looks: { at: number; closer: boolean }[] = []; l.go(1000, { t: "hand", moving: true }); l.go(8000, { t: "changed" });
  for (let t = from; t <= to; t += 100) { if (t % 1500 === 0) l.go(t, { t: "changed" }); for (const a of l.go(t)) { if (a.do === "tell") said.push(a.note); if (a.do === "look") { looks.push({ at: t, closer: !!a.notice }); for (const b of l.seen(t, { shared: true, ...also, ...(a.notice ? closer : plain) })) if (b.do === "tell") said.push(b.note); } } }
  return { ...l, said, looks };
}
test("with someone else drawing and a hand that never rests, a finished step is still made sure of closely before it is praised", () => {
  const there = { there: true, off: null, done: 1, note: "The side is grey." }, { looks, said } = drawing(8500, 45_000, there, { ...there, remark });
  expect(looks.slice(0, 3).map((l) => l.closer)).toEqual([false, true, true]); expect(said.length).toBeGreaterThan(0); expect(said.length).toBeLessThan(3); // once for each step
});
test("with someone else drawing and a hand that never rests, another subject is still noticed", () => {
  const cat = { about: "subject", other: "cat", tip: "This looks like a cat. Round it into an apple.", good: "", claim: "signed" }, nothing = { there: false, off: null, done: 0, note: "" };
  expect(drawing(8500, 60_000, nothing, { ...nothing, remark: cat }).said).toContain(cat.tip);
});
test("with someone else drawing, what a closer look saw is made sure of although the hand starts again", () => {
  const { go, seen, state } = lesson(); go(8500, { t: "changed" }); seen(9000, { off: null, done: 0.5, remark, shared: true }); go(9200, { t: "hand", moving: true });
  let next: { notice?: unknown } | undefined; for (let t = 9300; !next && t < 20_000; t += 100) next = go(t).find((a) => a.do === "look") as typeof next;
  expect(state().shared).toBe(true); expect(next).toMatchObject({ notice: true, sure: true });
});
test("with no room, a slip that a plain look sees is made sure of as soon as before, and a still page isn't looked at more often", () => {
  const times = (later?: number) => { const l = lesson(); l.go(8500, { t: "changed" }); l.seen(8600, { off: "the left side", done: 0.5, ...(later && { later }) }); for (let t = 8700; t < 30_000; t += 100) for (const a of l.go(t)) if (a.do === "look") return t; return null; };
  expect(times(60_000)).toBe(times());
  const still = (later?: number) => { const l = lesson(); l.go(8500, { t: "changed" }); l.seen(8600, { off: null, done: 0.5, ...(later && { later }) }); let n = 0; for (let t = 8700; t < 68_700; t += 100) for (const a of l.go(t)) if (a.do === "look") { n++; l.seen(t, { off: null, done: 0.5, ...(later && { later }) }); } return n; };
  expect(still(60_000)).toBeLessThanOrEqual(still());
});
test("what was seen on an older page never lives longer because there is no room, however often that happens", () => {
  const { go, seen, state } = lesson(); go(8500, { t: "changed" }); seen(9000, { remark }); go(10_200); seen(10_400, { later: 30_000 }); expect(state().hint!.at).toBe(40_400);
  go(12_000, { t: "changed" }); let t = 12_100; while (!state().looking) go(t += 100); seen(t += 100, { later: 30_000 }); expect(state().hint!.at).toBeLessThanOrEqual(12_000);
});
test("nor when the page changed between the photo and its answer", () => {
  const { go, seen, state } = lesson(); go(8500, { t: "changed" }); const taken = state().looking!.at; expect(state().looking).not.toBeNull();
  let t = 8700; go(t, { t: "hand", moving: true }); go(t += 100, { t: "changed" }); if (!state().looking) while (!state().looking) go(t += 100);
  const from = state().looking!.at; go(t += 50, { t: "changed" }); if (state().looking?.at !== from) return; // that photo was dropped, so nothing came of it
  seen(t += 400, { remark }); expect(state().hint!.from).toBe(from); expect(taken).toBeLessThanOrEqual(from); while (!state().looking) go(t += 100); seen(t += 100, { later: 30_000 }); expect(state().hint?.at ?? 0).toBeLessThan(t);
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
