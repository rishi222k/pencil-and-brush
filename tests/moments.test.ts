import { describe, expect, it } from "vitest";
import { begin, decide, RULES, type Act, type Fact, type Lesson, type Mind, type Slip } from "@/live/decide";

/** Plays a list of [milliseconds, fact] and writes down everything the app did, and when. Sentences last `long` unless cut off. */
function play(facts: [number, Fact][], steps = 3, long = 2000, lesson: Lesson = {}) {
  const [began, first] = begin(steps, 0, lesson); let m = began; const log: { at: number; act: Act }[] = first.map((act) => ({ at: 0, act })), q = [...facts]; const ends: [number, number][] = first.flatMap((a) => ("id" in a ? [[long, a.id] as [number, number]] : []));
  const until = Math.max(...facts.map((f) => f[0])) + 6000; let page: Fact | null = null;
  for (let t = 20; t <= until; t += 20) {
    const now: Fact[] = []; while (q.length && q[0][0] <= t) now.push(q.shift()![1]); for (const e of [...ends]) if (e[0] <= t) { ends.splice(ends.indexOf(e), 1); now.push({ t: "said", id: e[1] }); }
    for (const f of now) if (f.t === "page") page = f; if (t % 200 === 0) now.push(page ?? { t: "tick" });
    for (const f of now) { const [n, acts] = decide(m, f, t); m = n; for (const act of acts) { log.push({ at: t, act }); if (act.do === "hush") ends.length = 0; if ("id" in act) ends.push([t + long, act.id]); } }
  }
  return { m, log, said: log.filter((l) => l.act.do === "play" || l.act.do === "answer" || l.act.do === "tell").map((l) => ({ at: l.at, what: l.act.do === "play" ? l.act.clip : l.act.do as string })) };
}
const page = (p: Partial<Extract<Fact, { t: "page" }>> = {}): Fact => ({ t: "page", done: 0.3, slip: null, sure: true, hidden: 0, drawing: true, ...p });
const slip: Slip = { line: "top curve", at: [240, 180] };

describe("the seven moments", () => {
  it("1. mid-line help: speaks about a clear slip within 3 s, once, tied to a spot", () => {
    const r = play([[5000, page()], [9000, page({ slip })], [20000, page({ slip })]]), help = r.log.filter((l) => l.act.do === "play" && l.act.clip === "help");
    expect(help).toHaveLength(1); expect(help[0].at - 9000).toBeLessThanOrEqual(3000); expect(help[0].act).toMatchObject({ slip });
  });
  it("2. talking over it: stops in the same instant, then answers that", () => {
    const r = play([[600, { t: "voice", on: true }], [1800, { t: "voice", on: false }], [2100, { t: "meant", wants: "question", words: "which side?" }]]);
    expect(r.log.find((l) => l.act.do === "hush")!.at).toBe(600); expect(r.said.map((s) => s.what)).toEqual(["step", "answer"]); expect(r.log.at(-1)!.act).toMatchObject({ words: "which side?", before: "step" });
  });
  it("3. is this right: answers at once from what it already saw", () => {
    const ask: [number, Fact][] = [[6000, { t: "voice", on: true }], [6800, { t: "voice", on: false }], [7000, { t: "meant", wants: "check", words: "is this right?" }]];
    expect(play([[3000, page()], ...ask]).said[1]).toEqual({ at: 7000, what: "fine" }); expect(play([[5900, page({ slip })], ...ask]).said[1]).toEqual({ at: 7000, what: "help" }); expect(play([[3000, page({ done: 0 })], ...ask]).said[1].what).toBe("nothing-yet");
    expect(play([[3000, page({ sure: false })], ...ask]).said[1].what).toBe("not-sure"); // never "fine" about something it has not judged
  });
  it("4. the good silence: two minutes of steady drawing, not a word", () => {
    expect(play(Array.from({ length: 120 }, (_, i) => [3000 + i * 1000, page({ done: 0.2 + i * 0.005, drawing: i % 5 !== 0, hidden: i % 3 ? 0.2 : 0 })] as [number, Fact])).said).toHaveLength(1);
  });
  it("5. not for you: stops, sees it was not meant for it, and picks up its own sentence", () => {
    const r = play([[600, { t: "voice", on: true }], [2600, { t: "voice", on: false }], [3000, { t: "meant", wants: "nothing", words: "Mummy, keep the food" }]]);
    expect(r.said).toEqual([{ at: 0, what: "step" }, { at: 3000, what: "step" }]);
    expect(play([[8000, { t: "voice", on: true }], [9000, { t: "voice", on: false }], [9300, { t: "meant", wants: "nothing", words: "hello?" }]]).said).toHaveLength(1);
  });
  it("6. the hand is in the way: waits, and if asked says so instead of guessing", () => {
    const r = play([[5000, page({ slip, hidden: 0.6 })], [9000, page({ slip, hidden: 0.1 })]]); expect(r.said[1].what).toBe("help"); expect(r.said[1].at).toBeGreaterThanOrEqual(9000);
    expect(play([[5000, page({ hidden: 0.6 })], [6000, { t: "meant", wants: "check", words: "is it ok?" }]]).said[1].what).toBe("hand");
  });
  it("7. the connection drops: help keeps working, the step is kept, and it says so once", () => {
    const r = play([[3000, { t: "next" }], [6000, { t: "wire", up: false }], [9000, page({ slip })], [16000, { t: "voice", on: true }], [17000, { t: "voice", on: false }], [22000, { t: "voice", on: true }], [23000, { t: "voice", on: false }], [25000, { t: "wire", up: true }], [26000, { t: "meant", wants: "question", words: "and now?" }]]);
    expect(r.said.map((s) => s.what)).toEqual(["step", "step", "help", "offline", "answer"]); expect(r.m.step).toBe(1); expect(r.log.at(-1)!.act).toMatchObject({ step: 1, slip });
  });
  it("moving on: only when the step is there, the pencil has rested and nothing is off", () => {
    expect(play([[4000, page({ done: 0.6, drawing: false })]]).m.step).toBe(0); expect(play([[4000, page({ done: 0.95, drawing: true })]]).m.step).toBe(0); expect(play([[4000, page({ done: 0.95, drawing: false, slip })]]).m.step).toBe(0);
    const r = play([[5000, page({ done: 0.95, drawing: false })], [7400, page({ done: 0, drawing: true })]]); expect(r.m.step).toBe(1); expect(r.said[1].at).toBeGreaterThanOrEqual(7000);
  });
});

describe("the second pair of eyes", () => {
  const shading: Lesson = { loose: [0], speakUp: true }, note = (t = "The top fin is lighter than in the picture."): Fact => ({ t: "noticed", note: t }), run = (facts: [number, Fact][], lesson = shading) => play(facts, 3, 2000, lesson);
  it("on a shading step, passes a fresh note on, once, for Sarvam to say", () => {
    const r = run([[3000, page()], [12000, note()], [30000, page()]]); expect(r.said.map((s) => s.what)).toEqual(["step", "tell"]); expect(r.said[1].at - 12000).toBeLessThanOrEqual(400); expect(r.log.find((l) => l.act.do === "tell")!.act).toMatchObject({ note: "The top fin is lighter than in the picture.", step: 0 });
  });
  it("on a step with lines to follow, never speaks from a note, but knows it if asked", () => {
    const line: Lesson = { loose: [2], speakUp: true }; expect(run([[3000, page()], [12000, note()], [30000, page()]], line).said).toHaveLength(1);
    expect(run([[3000, page()], [12000, note()], [15000, { t: "meant", wants: "question", words: "which fin?" }]], line).log.at(-1)!.act).toMatchObject({ do: "answer", noticed: "The top fin is lighter than in the picture." });
  });
  it("stays quiet about notes until watching has been tested, when nobody has turned it on", () => { expect(run([[3000, page()], [12000, note()], [30000, page()]], { loose: [0] }).said).toHaveLength(1); });
  it("says at most two in a step, and leaves room between them", () => {
    const r = run([12000, 14000, 20000, 28000, 36000, 44000].map((t, i) => [t, note(`note ${i}`)] as [number, Fact])), told = r.said.filter((s) => s.what === "tell"); expect(told).toHaveLength(RULES.notes); expect(told[1].at - told[0].at).toBeGreaterThanOrEqual(RULES.between);
  });
  it("waits while a hand hides the page or somebody is talking, and lets an old note go", () => {
    expect(run([[3000, page({ hidden: 0.6 })], [12000, note()], [15000, page()]]).said[1].at).toBeGreaterThanOrEqual(15000);
    expect(run([[3000, page()], [11900, { t: "voice", on: true }], [12000, note()], [30000, { t: "voice", on: false }]]).said).toHaveLength(1);
  });
  it("asked if it is right on a shading step: passes on a recent note, or says it is about marks and never says fine", () => {
    const ask: [number, Fact] = [15000, { t: "meant", wants: "check", words: "is this right?" }]; expect(run([[3000, page({ sure: false })], ask]).said[1].what).toBe("marks"); expect(run([[3000, page()], [14900, note()], ask]).said.map((s) => s.what)).toEqual(["step", "tell"]);
  });
  it("without a connection it holds its tongue, because Sarvam says these", () => { expect(run([[3000, page()], [5000, { t: "wire", up: false }], [12000, note()], [30000, page()]]).said).toHaveLength(1); });
});

describe("promises that must hold whatever happens", () => {
  it("20,000 random facts, 40 sessions: one voice at a time, never over a person, never skips a step", () => {
    let seed = 7; const r = () => ((seed = (seed * 48271) % 2147483647) / 2147483647), pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
    for (let run = 0; run < 40; run++) {
      let [m, acts] = begin(5), now = 0, speaking: number | null = 1, talking = false, step = 0; void acts;
      for (let i = 0; i < 500; i++) {
        now += Math.floor(r() * 900); const f = pick<() => Fact>([() => ({ t: "tick" }), () => ({ t: "voice", on: !talking }), () => ({ t: "meant", wants: pick(["check", "question", "next", "repeat", "nothing"]), words: "x" }), () => page({ done: r(), sure: r() > 0.5, hidden: r(), drawing: r() > 0.5, slip: r() > 0.6 ? { line: pick(["a", "b"]), at: [1, 2] } : null }), () => ({ t: "said", id: speaking ?? 0 }), () => ({ t: "wire", up: r() > 0.3 })])();
        if (f.t === "voice") talking = f.on; if (f.t === "said") speaking = null; const old: Mind = m; [m, acts] = decide(m, f, now); if (f.t === "wire" || now - (old.saying?.since ?? now) > 8000) speaking = m.saying?.id ?? null;
        if (f.t === "voice" && f.on && old.saying) expect(acts[0]).toEqual({ do: "hush" });
        for (const a of acts) { if (a.do === "hush") speaking = null; if (a.do === "play" || a.do === "answer") { expect(speaking).toBeNull(); expect(talking && f.t !== "next").toBe(false); speaking = a.id; } if (a.do === "show") { expect(a.step).toBe(step + 1); step = a.step; } }
        expect(m.step).toBe(step);
      }
    }
  });
});
