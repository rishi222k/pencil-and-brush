import { describe, expect, it } from "vitest";
import { begin, decide, RULES, type Act, type Fact, type Mind } from "@/live/decide";
import { Ears, FRAME } from "@/live/ears";
import { Hands } from "@/live/hands";
import { Look } from "@/live/look";
import { lines } from "./whole";

type Sees = Partial<Extract<Fact, { t: "looked" }>> | "fails" | "never";
/** A lesson led by photos. `sees` says what the vision model answers at each moment. Answers take 600 ms, sentences two seconds. */
function play(sees: (t: number, step: number) => Sees, facts: [number, Fact][] = [], ms = 40_000, loose: number[] = []) {
  let [m, acts]: [Mind, Act[]] = begin(3, 0, { sees: true, loose }); const log: { at: number; act: Act }[] = [], soon: [number, Fact][] = [...facts];
  const carry = (list: Act[], t: number) => { for (const act of list) {
    log.push({ at: t, act }); if (act.do === "hush") for (const x of [...soon]) if (x[1].t === "said") soon.splice(soon.indexOf(x), 1);
    if (act.do === "look") { const s = sees(t, act.step); if (s === "fails") soon.push([t + 600, { t: "unseen", id: act.id }]); else if (s !== "never") soon.push([t + 600, { t: "looked", id: act.id, view: "clear", there: false, done: 0.5, off: null, note: `note ${act.step}`, ...s }]); }
    else if ("id" in act) soon.push([t + 2000, { t: "said", id: act.id }]);
  } };
  carry(acts, 0);
  for (let t = 50; t <= ms; t += 50) { const now = soon.filter((x) => x[0] <= t); for (const x of now) soon.splice(soon.indexOf(x), 1); for (const f of [...now.map((x) => x[1]), { t: "tick" } as Fact]) { [m, acts] = decide(m, f, t); carry(acts, t); } }
  const of = (d: string) => log.filter((l) => l.act.do === d); return { m, log, looks: of("look"), tells: of("tell"), clips: of("play").map((l) => ({ at: l.at, what: (l.act as { clip: string }).clip })), shows: of("show") };
}
const ask = (at: number, words = "is this right?"): [number, Fact][] => [[at - 900, { t: "voice", on: true }], [at - 200, { t: "voice", on: false }], [at, { t: "meant", wants: "check", words }]];
/** The device was fooled by the table: it thinks a hand hides the page and a line is off. */
const fooled: Fact = { t: "page", done: 0.1, sure: false, hidden: 0.7, drawing: false, slip: { line: "1 down", at: [10, 10] } };

describe("a vision model leads", () => {
  it("a good drawing that was there from the start: something kind, then the next step, whatever the device measured", () => {
    const r = play((_, step) => ({ there: step === 0 }), Array.from({ length: 100 }, (_, i) => [i * 200, fooled] as [number, Fact]), 16_000);
    expect(r.m.step).toBe(1); expect(r.tells[0].act).toMatchObject({ note: "note 0", step: 0 }); expect(r.shows[1].at).toBeGreaterThan(r.tells[0].at); expect(r.shows[1].at).toBeLessThan(13_000);
    expect(r.clips.map((c) => c.what)).toEqual(["step", "step"]); // never "your hand is over it", never the wrong slip
  });
  it("an unfinished drawing: waits quietly for as long as it takes", () => { const r = play(() => ({ there: false }), [], 120_000); expect(r.m.step).toBe(0); expect(r.tells).toHaveLength(0); expect(r.clips).toHaveLength(1); expect(r.looks.length).toBeLessThan(9); });
  it("one look is not enough to move on, or to say something looks different", () => {
    let n = 0; expect(play(() => ({ there: n++ === 0 }), [], 12_000).m.step).toBe(0);
    n = 0; expect(play(() => ({ there: n++ === 0 }), [], 12_000).tells).toHaveLength(0);
    n = 0; expect(play(() => ({ off: n++ === 0 ? "the eye" : null }), [], 60_000).tells).toHaveLength(0);
  });
  it("the same part in another place twice: says so once, and not again", () => { const r = play(() => ({ off: "the eye", note: "Try the eye a little higher." }), [], 120_000); expect(r.tells.map((t) => (t.act as { note: string }).note)).toEqual(["Try the eye a little higher."]); });
  it("does not speak up while the hand is moving, and does not move on", () => {
    const r = play(() => ({ there: true, off: "the eye" }), [[500, { t: "hand", moving: true }]], 30_000); expect(r.tells).toHaveLength(0); expect(r.m.step).toBe(0); expect(r.looks.length).toBeLessThanOrEqual(4);
  });
  it("asked if it is right: says it is looking, takes a new photo, and answers from that", () => {
    const r = play((t) => ({ there: t > 9000, note: t > 9000 ? "Those curves flow nicely." : "old" }), ask(10_000), 18_000);
    expect(r.clips[1]).toEqual({ at: 10_000, what: "looking" }); expect(r.looks.some((l) => l.at === 10_000)).toBe(true);
    expect(r.tells[0].act).toMatchObject({ note: "Those curves flow nicely." }); expect(r.tells[0].at).toBeLessThan(12_300); expect(r.m.step).toBe(1);
  });
  it("asked while something covers the drawing, while the page is empty, and when the look fails or never comes back", () => {
    const second = (s: Sees) => play(() => s, ask(10_000), 22_000).clips.map((c) => c.what).slice(1);
    expect(second({ view: "covered" })).toEqual(["looking", "hand"]); expect(second({ view: "nothing_yet", done: 0 })).toEqual(["looking", "nothing-yet"]); expect(second("fails")).toEqual(["looking", "no-look"]); expect(second("never")).toEqual(["looking", "no-look"]);
  });
  it("asked, and one photo says a part is off: looks again before saying so", () => {
    let n = 0; const once = play((t) => (t < 9000 ? { there: false } : n++ === 0 ? { off: "the eye", note: "Move the eye." } : { there: true, note: "Those curves flow nicely." }), ask(10_000), 14_000);
    expect(once.tells.map((t) => (t.act as { note: string }).note)).toEqual(["Those curves flow nicely."]); expect(once.tells[0].at).toBeLessThan(12_300);
    const both = play((t) => (t < 9000 ? { there: false } : { off: "the eye", note: "Move the eye." }), ask(10_000), 14_000); expect(both.tells.map((t) => (t.act as { note: string }).note)).toEqual(["Move the eye."]); expect(both.looks.filter((l) => l.at >= 10_000 && l.at < 12_000)).toHaveLength(2);
  });
  it("asked, and that photo fails: says so, and never answers from an older one", () => {
    const r = play((t) => (t < 9000 ? { note: "old" } : "fails"), ask(10_000), 16_000); expect(r.tells).toHaveLength(0); expect(r.clips.at(-1)!.what).toBe("no-look");
  });
  it("talked over while it looks: stops, and a late answer never talks over them", () => {
    const r = play(() => ({ there: false, note: "late" }), [...ask(10_000), [10_300, { t: "voice", on: true }], [14_000, { t: "voice", on: false }], [14_200, { t: "meant", wants: "question", words: "where is the tail?" }]], 24_000);
    expect(r.log.some((l) => l.act.do === "hush" && l.at === 10_300)).toBe(true); expect(r.tells).toHaveLength(0); expect(r.log.find((l) => l.act.do === "answer")!.act).toMatchObject({ words: "where is the tail?", view: "clear", noticed: "late" });
  });
  it("a photo of the last step says nothing about this one", () => { let [m] = begin(3, 0, { sees: true }); [m] = decide(m, { t: "tick" }, 4100); const id = m.looking!.id; [m] = decide(m, { t: "next" }, 4200); [m] = decide(m, { t: "looked", id, view: "clear", there: true, done: 1, off: null, note: "x" }, 4300); expect(m).toMatchObject({ step: 1, agree: 0, glance: null }); });
  it("with no connection for its voice, a good look still gets an answer and the next step", () => { const r = play(() => ({ there: true }), [[100, { t: "wire", up: false }], ...ask(3500)], 9000); expect(r.clips.map((c) => c.what)).toContain("fine"); expect(r.m.step).toBeGreaterThan(0); });
  it("with no connection for its voice, it still says exactly what it saw, and not that it cannot tell", () => {
    for (const there of [true, false]) { const r = play(() => ({ there, done: 0.5, off: null, note: "Draw the smaller circle on top." }), [[100, { t: "wire", up: false }], ...ask(3500)], 9000), said = r.log.filter((l) => l.act.do === "play" && l.act.clip === (there ? "fine" : "not-sure")); expect(said[0].act).toMatchObject({ line: "Draw the smaller circle on top." }); expect(r.tells).toHaveLength(0); }
  });
  it("on shading it never brings up a difference by itself", () => { expect(play(() => ({ off: "the scales" }), [], 60_000, [0]).tells).toHaveLength(0); });
  it("in shading: one suggestion, then it takes their word, and never asks for more a second time", () => {
    const lighter = (): Sees => ({ there: false, done: 0.33, note: "Press harder on the top fin." }), twice = play(lighter, [...ask(8000, "like this?"), ...ask(20_000, "like this?")], 26_000, [0]);
    expect(twice.tells.map((t) => (t.act as { note: string }).note)).toEqual(["Press harder on the top fin."]); expect(twice.m.step).toBe(1); expect(twice.shows[1].at).toBeGreaterThan(20_000); expect(twice.shows[1].at).toBeLessThan(23_000);
    // A suggestion from the second pair of eyes counts as well.
    const heard = play(lighter, [[3000, { t: "noticed", note: "The top fin is light." }], ...ask(4000, "like this?"), [14_000, { t: "noticed", note: "The mouth is light." }], ...ask(15_000, "like this?")], 20_000, [0]);
    expect(heard.tells.map((t) => (t.act as { note: string }).note)).toEqual(["The top fin is light."]); expect(heard.m.step).toBe(1);
  });
  it("in shading with nothing drawn yet, asking twice does not skip the step, and neither does asking twice about lines", () => {
    expect(play(() => ({ there: false, done: 0 }), [...ask(8000), ...ask(20_000)], 30_000, [0]).m.step).toBe(0); expect(play(() => ({ there: false, done: 0.6 }), [...ask(8000), ...ask(20_000)], 30_000).m.step).toBe(0);
  });
  it("never takes more than 15 photos a minute, even when the hand starts and stops all the time", () => {
    const r = play(() => ({ there: false }), Array.from({ length: 80 }, (_, i) => [i * 750, { t: "hand", moving: i % 2 === 0 }] as [number, Fact]), 60_000); expect(r.looks.length).toBeLessThanOrEqual(15);
  });
  it("20,000 random facts: one voice at a time, never over a person, never skips a step", () => {
    let seed = 11; const r = () => ((seed = (seed * 48271) % 2147483647) / 2147483647), pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
    for (let run = 0; run < 40; run++) {
      let [m] = begin(5, 0, { sees: true, loose: [3], speakUp: r() > 0.5 }), now = 0, talking = false, step = 0;
      for (let i = 0; i < 500; i++) {
        now += Math.floor(r() * 900); const id = m.looking?.id ?? 0;
        const f = pick<() => Fact>([() => ({ t: "tick" }), () => ({ t: "voice", on: !talking }), () => ({ t: "hand", moving: r() > 0.5 }), () => ({ t: "meant", wants: pick(["check", "question", "next", "repeat", "nothing"]), words: "x" }), () => ({ t: "looked", id, view: pick(["clear", "clear", "covered", "nothing_yet"]), there: r() > 0.5, done: r(), off: pick([null, "a", "b"]), note: "n" }), () => ({ t: "unseen", id }), () => ({ t: "said", id: m.saying?.id ?? 0 }), () => ({ t: "wire", up: r() > 0.3 })])();
        if (f.t === "voice") talking = f.on; const old = m, [n, acts] = decide(m, f, now); m = n;
        let speaking = f.t === "said" || f.t === "wire" || now - (old.saying?.since ?? now) > RULES.giveUp ? null : (old.saying?.id ?? null);
        for (const a of acts) { if (a.do === "hush") speaking = null; if (a.do === "play" || a.do === "answer" || a.do === "tell") { expect(speaking).toBeNull(); expect(talking && f.t !== "next").toBe(false); speaking = a.id; } if (a.do === "show") { expect(a.step).toBe(step + 1); step = a.step; } }
        expect(m.step).toBe(step);
      }
    }
  });
});

describe("noticing the hand", () => {
  const grey = (v: (i: number) => number) => Float32Array.from({ length: 2304 }, (_, i) => v(i));
  it("a hand that draws is moving, a page that lies still is not, and flicker from the camera does not count", () => {
    const h = new Hands(), changes: [number, boolean][] = []; for (let t = 0; t < 8000; t += 100) { const busy = t > 2000 && t < 5000; if (h.feed(grey((i) => (busy && i < 60 && (t / 100) % 2 ? 60 : 180) + ((i * 7 + t) % 9)), t)) changes.push([t, h.moving]); }
    expect(changes.map((c) => c[1])).toEqual([true, false]); expect(changes[0][0]).toBeLessThan(2300); expect(changes[1][0]).toBeGreaterThan(5500); expect(changes[1][0]).toBeLessThan(6200);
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
