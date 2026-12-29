import { describe, expect, it } from "vitest";
import { begin, decide, type Act, type Fact, type Mind } from "../src/live/decide.ts";
import { Session, type Body } from "../src/live/session.ts";
import type { Up } from "../src/live/wire.ts";

/** Everything here was found by reading and replaying the lesson before 28 December's version went live. */
type Seen = Partial<Extract<Fact, { t: "looked" }>>;
const there: Seen = { there: true, done: 1, note: "The shape is there." };
function run({ steps = 3, from = 0, again = false, loose = [] as number[], page, facts = [], ms = 60_000, voice = 700, meaning = 400, sure = 0.95 }: { steps?: number; from?: number; again?: boolean; loose?: number[]; page: (t: number, step: number) => Seen; facts?: [number, (s: Session, ask: (words: string) => void) => void][]; ms?: number; voice?: number; meaning?: number; sure?: number }) {
  let t = 0, step = from, over = 0, playing: { id: number; until: number } | null = null; const jobs: { at: number; f: () => void }[] = [], moves: number[] = [], heard: string[] = [], told: string[] = [], looks: { at: number; notice?: boolean; sure?: boolean }[] = [];
  const later = (wait: number, f: () => void) => { const j = { at: t + wait, f }; jobs.push(j); return () => { j.f = () => {}; }; };
  const body: Body = { now: () => t, later, show: (n) => { if (n !== step) moves.push(t); step = n; }, over: () => { over = t; }, live: (id) => { playing = { id, until: Infinity }; }, hush: () => { playing = null; },
    play: (id, clip) => { heard.push(clip); playing = { id, until: t + 2500 }; },
    look: (id, n, how) => { looks.push({ at: t, ...how }); later(1200, () => session.tell({ t: "looked", id, view: "clear", there: false, done: 0, off: null, need: null, note: "", ...page(t, n) })); },
    send: (m: Up) => { if (m.t === "judge") later(meaning, () => session.down({ t: "judged", id: m.id, whole: 0.95, wants: m.id.includes("right") ? "check" : "question", sure })); if (m.t === "tell" || m.t === "answer") { const id = Number(m.id); later(voice, () => { if (playing?.id !== id) return; heard.push(m.t); if (m.t === "tell") told.push(m.note); session.sounds(id); playing = { id, until: t + 2500 }; }); } } };
  const session: Session = new Session(body, { id: "x", stages: Array.from({ length: steps }, (_, i) => ({ say: `Step ${i}.` })), done: "Done." }, loose, true, from, "balanced", again); session.wire(true);
  const ask = (words: string) => { session.voice(true); later(900, () => { session.voice(false); later(300, () => session.down({ t: "heard", text: words })); }); };
  for (; t < ms && !over; t += 50) { for (const j of jobs.filter((x) => x.at <= t)) { jobs.splice(jobs.indexOf(j), 1); j.f(); } const now = playing as { id: number; until: number } | null; if (now && t >= now.until) { const { id } = now; playing = null; session.said(id); } while (facts.length && facts[0][0] <= t) facts.shift()![1](session, ask); session.tell({ t: "tick" }); }
  return { over, step, moves, heard, told, looks, mind: session.mind };
}
/** Someone drawing: a stroke of two seconds or so, a short lift, and a new mark. */
const drawing = (from: number, to: number) => Array.from({ length: Math.floor((to - from) / 3000) }, (_, i): [number, (s: Session) => void][] => [[from + i * 3000, (s) => s.tell({ t: "hand", moving: true })], [from + 2400 + i * 3000, (s) => s.tell({ t: "hand", moving: false })], [from + 2700 + i * 3000, (s) => s.tell({ t: "changed" })]]).flat();

describe("going on by itself", () => {
  it("never closes the drawing in the middle of a stroke, also after it suggested something", () => {
    for (const page of [{ ...there, technique: "adjust" as const, note: "Add a dark layer at the base." }, there]) { const r = run({ steps: 2, from: 1, loose: [1], page: () => page, facts: drawing(9000, 48_000), ms: 70_000 }); expect(r.over === 0 || r.over > 48_000, String(r.over)).toBe(true); expect(run({ steps: 2, from: 1, loose: [1], page: () => page }).over).toBeGreaterThan(0); }
  });
  it("answers a question before it goes on, however long it takes to work out what they meant", () => {
    for (const [sure, meaning] of [[0.6, 400], [0.95, 1300], [0.95, 3000]]) for (const [steps, from] of [[2, 1], [3, 0]]) {
      const r = run({ steps, from, sure, meaning, page: (_, n) => n === from ? there : {}, facts: [[3000, (s) => s.tell({ t: "changed" })], [7000, (_, ask) => ask("Can I make the shadow darker here")]], ms: 30_000 }), went = r.over || r.moves[0];
      expect(r.heard).toContain("answer"); expect(went).toBeGreaterThan(7000 + 900 + 300 + meaning + 700 + 2500);
    }
  });
  it("still answers when they draw on before its first sound, and a tip nobody heard is not held against them", () => {
    const off: Seen = { there: false, done: 1, off: "a lemon shape", note: "The lemon shape is too round." };
    const asked = run({ page: () => off, voice: 900, facts: [[4000, (_, ask) => ask("is this right")], [8400, (s) => s.tell({ t: "changed" })]], ms: 14_000 }); expect(asked.told).toEqual(["The lemon shape is too round."]);
    let [m] = begin(3, 0, { sees: true }) as [Mind, Act[]], acts: Act[] = [], t = 0; const jobs: [number, Fact][] = [[2500, { t: "said", id: 1 }]]; // the same, without asking
    for (; t < 60_000 && !acts.some((a) => a.do === "tell"); t += 50) for (const f of [...jobs.filter((j) => j[0] <= t).map((j) => { jobs.splice(jobs.indexOf(j), 1); return j[1]; }), { t: "tick" } as Fact]) { [m, acts] = decide(m, f, t); for (const a of acts) if (a.do === "look") jobs.push([t + 600, { t: "looked", id: a.id, view: "clear", need: null, there: false, done: 1, off: "a lemon shape", note: "The lemon shape is too round." }]); if (acts.some((a) => a.do === "tell")) break; }
    expect(m.told).toContain("a lemon shape"); [m] = decide(m, { t: "changed" }, t + 100); expect([m.told, m.nudges, m.saying]).toEqual([[], 0, null]);
  });
  it("goes on when a hand covers the page before the kind word", () => {
    let on = false; for (let k = 2000; k < 12_000; k += 500) { const r = run({ page: (t, n) => n ? {} : t < k + 4000 ? there : { view: "covered" }, facts: [[k, (s) => s.tell({ t: "hand", moving: true })]], ms: 60_000 }); if (r.mind.agree >= 2 || r.step) { on = true; expect(r.step, String(k)).toBeGreaterThan(0); } } expect(on).toBe(true);
  });
  it("stays when they come back to a step, until they have changed something and stopped", () => {
    expect(run({ steps: 5, from: 4, again: true, page: () => there, ms: 90_000 }).over).toBe(0);
    const r = run({ steps: 5, from: 4, again: true, page: () => there, facts: drawing(5000, 32_000), ms: 90_000 }); expect(r.over).toBeGreaterThan(32_000);
  });
  it("says so when what they asked is lost with the connection", () => {
    const words = (s: Session, ask: (w: string) => void) => ask("How big should it be in the end"), r = (what: (s: Session) => void) => run({ page: () => ({ done: 0.3, need: "add 1", note: "Add the stem." }), meaning: 1e6, facts: [[4000, words], [5600, what]], ms: 9000 }).heard;
    expect(r((s) => s.wire(false))).toContain("lost"); expect(r((s) => s.down({ t: "trouble", at: "judge" } as never))).toContain("lost"); expect(r(() => {})).not.toContain("lost");
  });
  it("carries on with a step that is not drawn yet, and waits for it", () => {
    const page = (): Seen => ({ done: 0 }), hand: [number, (s: Session) => void][] = drawing(5000, 11_000);
    expect(run({ steps: 5, from: 2, page, facts: hand, ms: 60_000 }).step).toBe(2);
    expect(run({ steps: 5, from: 4, page, facts: drawing(5000, 11_000), ms: 60_000 }).over).toBe(0);
  });
  it("says the step again when a cough cut it off and no words came", () => {
    const cough: [number, (s: Session) => void][] = [[900, (s) => s.voice(true)], [1300, (s) => s.voice(false)]], r = run({ page: () => ({}), facts: cough, ms: 12_000 });
    expect(r.heard.filter((h) => h === "step")).toHaveLength(2);
    // Words that do arrive are listened to, and nothing is said over them.
    expect(run({ page: () => ({}), facts: [[900, (_, ask) => ask("How big should it be")]], ms: 9000 }).heard).toContain("answer");
    // Half-heard words are on their way, so it waits longer for the rest of them.
    const late: [number, (s: Session) => void][] = [...cough, [2500, (s) => s.down({ t: "hearing", text: "How big" })], [5000, (s) => s.down({ t: "heard", text: "How big should it be" })]];
    expect(run({ page: () => ({}), facts: late, ms: 9000 }).heard.filter((h) => h === "step" || h === "answer")).toEqual(["step", "answer"]);
  });
  it("does not keep asking the dearest questions about a page it cannot see", () => {
    const r = run({ page: () => ({ view: "covered" }), facts: [[4000, (_, ask) => ask("is this right")]], ms: 600_000 }), late = r.looks.filter((l) => l.at > 300_000);
    expect(late.filter((l) => l.notice || l.sure)).toHaveLength(0); expect(late.length / 5).toBeLessThanOrEqual(4);
  });
  it("stops looking at a page that has been left alone, and starts again with the next stroke", () => {
    const half: Seen = { done: 0.5, need: "add 1", note: "Add the smaller circle." }, r = run({ page: () => half, facts: [...drawing(5000, 20_000), ...drawing(500_000, 512_000)], ms: 560_000 });
    expect(r.looks.filter((l) => l.at > 240_000 && l.at < 500_000)).toHaveLength(0); expect(r.looks.filter((l) => l.at > 500_000).length).toBeGreaterThan(1);
  });
});

describe("a photo finds a step that nobody has drawn", () => {
  // Feather step 2 and Shell step 6: the real model took a page with nothing new for a finished step on 8 of 8 photos.
  const mark = (at: number): [number, (s: Session) => void][] => [[at, (s) => s.tell({ t: "hand", moving: true })], [at + 3000, (s) => s.tell({ t: "hand", moving: false })], [at + 3300, (s) => s.tell({ t: "changed" })]], hover = (at: number) => mark(at).slice(0, 2);
  const at = (facts: [number, (s: Session, ask: (words: string) => void) => void][] = [], ms = 70_000, page: (t: number, step: number) => Seen = (_, n) => n === 1 ? there : {}) => run({ from: 1, page, facts, ms });
  it("it waits for a new mark, and then goes on as soon as before", () => {
    expect(at([], 40_000)).toMatchObject({ step: 1, told: [] }); // not a word about it either
    const r = at(mark(20_000)); expect(r.moves[0]).toBeGreaterThan(23_300); expect(r.moves[0]).toBeLessThan(34_000);
    const before = r.looks.filter((l) => l.at < 23_000).length, after = r.looks.filter((l) => l.at >= 23_000 && l.at < r.moves[0]).length; /* the hand stopped at 23_000 */ expect(before).toBeGreaterThan(1); expect(after).toBeGreaterThan(1); // two photos of the new page, whatever the old ones showed
  });
  it("someone who drew ahead still goes on: after a while, or at once when they say so", () => {
    const r = at(); expect(r.moves[0]).toBeGreaterThan(45_000); expect(r.moves[0]).toBeLessThan(55_000);
    for (const say of [(s: Session) => s.tell({ t: "next" }), (s: Session) => s.tell({ t: "meant", wants: "check", words: "is this right" }), (s: Session) => s.tell({ t: "meant", wants: "maybe", words: "okay" })]) { const said = at([[12_000, say]]); expect(said.moves[0]).toBeGreaterThanOrEqual(12_000); expect(said.moves[0]).toBeLessThan(22_000); }
  });
  it("a fine line that the camera missed holds nobody up for long", () => { const r = at(hover(8000)); expect(r.moves[0]).toBeGreaterThan(25_000); expect(r.moves[0]).toBeLessThan(35_000); });
  it("on a page on the slant, two photos of which the second shows more are enough to know that something was drawn", () => {
    const r = at([], 40_000, (time) => time < 9000 ? { there: false, done: 0 } : { ...there, grew: true }); expect(r.moves[0]).toBeGreaterThan(9000); expect(r.moves[0]).toBeLessThan(24_000); // and not after 45, as when nothing shows that they drew
  });
  it("the first step begins with an empty page, so nothing changes there", () => { const r = run({ page: (_, n) => n ? {} : there, ms: 30_000 }); expect(r.moves[0]).toBeLessThan(20_000); });
});
