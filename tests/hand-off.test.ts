import { describe, expect, it } from "vitest";
import { missing } from "../src/live/back.ts";
import { begin, decide, RULES, type Act, type Fact, type Mind } from "../src/live/decide.ts";
import { Session, type Body } from "../src/live/session.ts";
import type { Up } from "../src/live/wire.ts";

/** From Rishi's recording of the hand lesson on 29 December: it called the step done with a hand on the page and a finger missing, waited long once the page was finished, and did not listen to "one finger is left". */
type Seen = Partial<Extract<Fact, { t: "looked" }>>;
const there: Seen = { there: true, done: 1, note: "The fingers are there." }, under: Seen = { ...there, view: "covered", hand: true }, /** Only one of the two saw a hand: the model, or our own measurement. */ perhaps: Seen = { ...there, hand: true };
function play(sees: (t: number, step: number) => Seen, facts: [number, Fact][] = [], ms = 60_000, from = 0) {
  let [m, acts]: [Mind, Act[]] = begin(3, from, { sees: true }); const log: { at: number; act: Act }[] = [], soon = [...facts];
  const carry = (list: Act[], t: number) => { for (const act of list) { log.push({ at: t, act }); if (act.do === "look") soon.push([t + 1200, { t: "looked", id: act.id, view: "clear", there: false, done: 0, off: null, need: null, note: "", ...sees(t, act.step) }]); else if ("id" in act) soon.push([t + 2000, { t: "said", id: act.id }]); } };
  carry(acts, 0); for (let t = 50; t <= ms; t += 50) { const now = soon.filter((x) => x[0] <= t); for (const x of now) soon.splice(soon.indexOf(x), 1); for (const f of [...now.map((x) => x[1]), { t: "tick" } as Fact]) { [m, acts] = decide(m, f, t); carry(acts, t); } }
  const at = (d: string) => log.filter((l) => l.act.do === d).map((l) => l.at); return { m, looks: at("look"), tells: at("tell"), shows: at("show"), clips: log.flatMap((l) => l.act.do === "play" ? [{ at: l.at, what: l.act.clip }] : []) };
}
/** Strokes with short pauses in between, which is how people draw. */
const strokes = (from: number, to: number): [number, Fact][] => Array.from({ length: Math.floor((to - from) / 3500) }, (_, i): [number, Fact][] => [[from + i * 3500, { t: "hand", moving: true }], [from + i * 3500 + 1700, { t: "hand", moving: false }]]).flat();

describe("a hand on the page", () => {
  it("never praises and never goes on while someone is drawing, however sure the photos are", () => {
    const r = play((t, step) => step ? {} : t < 40_000 ? under : there, strokes(1000, 40_000), 60_000);
    expect(r.tells[0]).toBeGreaterThan(38_000); expect(r.shows[1]).toBeGreaterThan(r.tells[0]);
  });
  it("speaks up soon after the hand has gone, and goes on soon after that", () => {
    const r = play((t, step) => step ? {} : t < 16_700 ? under : there, strokes(1000, 21_000), 40_000), gone = 16_700;
    expect(r.tells[0] - gone).toBeLessThan(6500); expect(r.shows[1] - r.tells[0]).toBeLessThan(2000 + RULES.onto + 200);
  });
  it("a long pause under a hand is not proof. A clear view or an explicit Next still works", () => {
    const r = play((t, step) => step ? {} : t < 30_000 ? under : there, [[30_000, { t: "hand", moving: true }], [31_000, { t: "hand", moving: false }]]);
    expect(r.tells[0]).toBeGreaterThanOrEqual(30_000); expect(r.shows[1]).toBeLessThan(40_000);
    expect(play(() => under, [[18_000, { t: "next" }]]).shows).toEqual([0, 18_000]);
  });
  it("a pencil that looks like a hand to one of the two never leaves anyone stuck, but never counts while something moves", () => {
    const r = play((_, step) => step ? {} : perhaps); expect(r.tells[0]).toBeGreaterThanOrEqual(RULES.lying); expect(r.tells[0]).toBeLessThan(16_000); expect(r.shows[1]).toBeLessThan(20_000);
    expect(play((t, step) => step ? {} : t < 40_000 ? perhaps : there, strokes(1000, 40_000), 60_000).tells[0]).toBeGreaterThan(38_000);
  });
  it("something that both take for a hand and that stays there is mentioned once, and never while they draw", () => {
    const r = play((_, step) => step ? {} : under, [], 90_000); expect(r.clips.filter((c) => c.what === "hand")).toHaveLength(1); expect(r.clips.find((c) => c.what === "hand")!.at).toBeLessThan(40_000);
    expect(play((_, step) => step ? {} : under, strokes(1000, 90_000), 90_000).clips.filter((c) => c.what === "hand")).toHaveLength(0);
  });
  it("a finger we count as missing is mentioned, and nobody is stuck if we are wrong", () => {
    const less: Seen = { there: false, done: 1, need: "add required", note: "I count three fingers so far." }, r = play((_, step) => step ? {} : less, [[1000, { t: "hand", moving: true }], [8000, { t: "hand", moving: false }], [8200, { t: "changed" }]], 70_000);
    expect(r.tells).toHaveLength(1); expect(r.shows[1]).toBeGreaterThan(r.tells[0] + RULES.enough); expect(r.shows[1]).toBeLessThan(60_000);
    expect(play((_, step) => step ? {} : less, [[8200, { t: "changed" }], ...strokes(10_000, 60_000)], 58_000).shows).toHaveLength(1);
  });
  it("a phone that is never still, or poor light, doesn't keep anyone at a part we count as missing", () => {
    const less: Seen = { there: false, done: 1, need: "add required", note: "The head at the top left is still not finished." }, shaky: [number, Fact][] = [[1000, { t: "hand", moving: true }], [8200, { t: "changed" }]];
    const r = play((_, step) => step ? {} : less, shaky, 120_000); expect(r.tells.length).toBeGreaterThanOrEqual(1); expect(r.shows[1]).toBeGreaterThan(r.tells[0] + RULES.leave); expect(r.shows[1]).toBeLessThan(90_000);
    const dim = play((_, step) => step ? {} : { ...less, light: "glare" } as Seen, [[1000, { t: "hand", moving: true }], [8000, { t: "hand", moving: false }], [8200, { t: "changed" }]], 60_000); expect(dim.shows[1]).toBeLessThan(30_000);
  });
  it("asked under a hand, it says so once and answers when the hand is gone, instead of asking for it again and again", () => {
    for (const seen of [under, perhaps]) {
      const busy = strokes(1000, 36_000), r = play((t, step) => step ? {} : t < 36_000 ? seen : there, [...busy, [9000, { t: "meant", wants: "check", words: "is this right?" }]], 50_000);
      expect(r.clips.filter((c) => c.what === "hand")).toHaveLength(1); expect(r.tells[0]).toBeGreaterThan(35_000);
    }
  });
  it("a hand that comes back after the kind word is not one that has let go, even if a photo between the two was clear", () => {
    const first = play((_, step) => step ? {} : there).tells[0], r = play((t, step) => step ? {} : t < first + 1700 || t > first + 9000 ? there : under, [[first + 1400, { t: "hand", moving: true }], [first + 9000, { t: "hand", moving: false }]], first + 25_000);
    expect(r.shows[1] < first + 1400 || r.shows[1] > first + 9000, String(r.shows[1] - first)).toBe(true);
  });
  it("an okay from the room doesn't move them on while they draw", () => {
    const first = play((_, step) => step ? {} : there).tells[0], r = play((t, step) => step ? {} : t < first + 600 ? there : under, [[first + 300, { t: "hand", moving: true }], [first + 1000, { t: "meant", wants: "maybe", words: "okay" }], [first + 6000, { t: "hand", moving: false }]], first + 5900);
    expect(r.shows).toHaveLength(1);
  });
  it("goes back to drawing after the kind word: the next step waits for them", () => {
    const first = play((_, step) => step ? {} : there).tells[0], r = play((t, step) => step ? {} : t < first + 200 || t > 25_000 ? there : under, strokes(first + 300, 25_000), 45_000);
    expect(r.tells[0]).toBe(first); expect(r.shows[1]).toBeGreaterThan(22_000); expect(r.shows[1]).toBeLessThan(32_000);
  });
  it("never guesses which finger is missing under a hand, and answers once when the hand lifts", () => {
    const ask: Fact = { t: "meant", wants: "check", words: "How is it?" };
    const r = play((t, step) => step ? {} : t < 30_000 ? { ...under, there: false, done: 0.5, need: "add 1", note: "Add the last finger." } : there, [[8000, ask], [16_000, ask]]);
    expect(r.tells).toHaveLength(1); expect(r.tells[0]).toBeGreaterThan(30_000);
    expect(r.clips.filter(c => c.what === "hand")).toHaveLength(1);
  });
  it("never treats an obscured baseline as a gain when the same page comes back into view", () => {
    for (const first of [{ view: "covered" as const }, under, { light: "glare" as const }]) {
      const r = play((t, step) => !step ? {} : t < 5000 ? first : { ...there, sure: true }, [[500, { t: "next" }], [2000, { t: "hand", moving: true }], [5500, { t: "hand", moving: false }]], 18_000);
      expect(r.shows).toHaveLength(2); expect(r.m.changedAt).toBeNull();
    }
  });
  it("respects an explicit correction even after the normal 45 second timeout", () => {
    const r = play(() => there, [[6000, { t: "meant", wants: "undone", words: "still drawing" }]], 80_000);
    expect(r.shows).toHaveLength(1);
  });
  it("after \"one finger is left\", a hand that worked on the drawing and let go is enough, even when the device saw no new line", () => {
    const r = play((t, step) => step ? {} : t > 12_000 && t < 20_000 ? under : there, [[6000, { t: "meant", wants: "undone", words: "one finger is left" }], ...strokes(9500, 20_000)], 45_000);
    expect(r.shows[1]).toBeGreaterThan(19_000); expect(r.shows[1]).toBeLessThan(34_000);
  });
});

describe("\"one finger is still left\"", () => {
  const LEFT = ["No, my fourth finger is still left to draw", "The thumb is left", "I haven't outlined the thumb yet", "I still have to draw the thumb", "I'm still drawing", "One finger is missing", "I'm not done yet",
    "Nahi, mera 4tha finger baaki hai draw karna", "Main thumb ko outline nahi kiya abhi tak", "abhi thumb nahi banaya", "नहीं, मेरा चौथा finger बाकी है", "मैंने अंगूठा अभी तक नहीं बनाया", "ஒரு விரல் பாக்கி இருக்கு"];
  const OTHER = ["What's left?", "Is anything missing", "How does this look", "the shadow is on the left", "Is the left side okay?", "kya baaki hai", "abhi theek nahi lag raha", "yeh theek hai", "next", "ho gaya", "I haven't done this before", "How do I draw the thumb? I haven't drawn it yet", "I'm done", "Nothing is left", "There is nothing left to draw", "कुछ बाकी नहीं है", "बाकी सब हो गया", "my thumb is left of the palm", "it looks right to me", "the line on my left is too dark"];
  it("is told apart from questions, and from the left side", () => { expect(LEFT.filter((w) => !missing(w))).toEqual([]); expect(OTHER.filter((w) => missing(w))).toEqual([]); });
  it("takes done back, says there is time, and waits until something new is on the page", () => {
    const first = play((_, step) => step ? {} : there).tells[0], said: [number, Fact][] = [[first + 500, { t: "voice", on: true }], [first + 1500, { t: "voice", on: false }], [first + 2200, { t: "meant", wants: "undone", words: "one finger is left" }]];
    const r = play((_, step) => step ? {} : there, said, first + 22_000); expect(r.clips.at(-1)).toEqual({ at: first + 2200, what: "wait" }); expect(r.shows).toHaveLength(1); expect(r.tells).toHaveLength(1);
    const drew = play((_, step) => step ? {} : there, [...said, [first + 9000, { t: "hand", moving: true }], [first + 12_000, { t: "hand", moving: false }], [first + 12_300, { t: "changed" }]], first + 22_000); expect(drew.shows[1]).toBeGreaterThan(first + 12_000); expect(drew.shows[1]).toBeLessThan(first + 20_000);
  });
  it("counts only once the step was called done, whatever the first guess at the meaning was", () => {
    for (const guess of ["check", "question", "nothing", "wait"]) for (const kind of [true, false]) {
      const clips: string[] = [], jobs: (() => void)[] = []; const body = { now: () => 60_000, later: (_: number, f: () => void) => { jobs.push(f); return () => {}; }, show: () => {}, over: () => {}, live: () => {}, hush: () => {}, look: () => {}, play: (_: number, c: string) => { clips.push(c); }, send: (up: Up) => { void up; } } as unknown as Body;
      const s = new Session(body, { id: "x", stages: [{ say: "a" }, { say: "b" }], done: "c" }, [], true, 0, "balanced", false); s.wire(true); s.mind = { ...s.mind, kind, saying: null, begunAt: 0 };
      const words = "mera ek finger baaki hai"; s.down({ t: "heard", text: words }); s.down({ t: "judged", id: words, whole: 0.95, wants: guess, sure: 0.95 });
      expect(clips.at(-1) === "wait", `${guess} ${kind}`).toBe(kind || guess === "wait"); expect(s.mind.undoneAt !== null, `${guess} ${kind}`).toBe(kind || guess === "wait"); s.stop();
    }
  });
  it("a bare okay in the middle of a step makes it look, and room talk does nothing at all", () => {
    for (const [words, wants, kind, looks] of [["Okay.", "maybe", false, 1], ["haan", "maybe", false, 1], ["Haan bol", "nothing", false, 0], ["dinner is still left", "nothing", false, 0], ["Okay.", "nothing", true, 0]] as const) {
      let n = 0; const got: Fact[] = [], clips: string[] = [], body = { now: () => 60_000, later: () => () => {}, show: () => {}, over: () => {}, live: () => {}, hush: () => {}, look: () => { n++; }, play: (_: number, c: string) => { clips.push(c); }, send: () => {} } as unknown as Body;
      const s = new Session(body, { id: "x", stages: [{ say: "a" }, { say: "b" }], done: "c" }, [], true, 0, "balanced", false); s.wire(true); s.mind = { ...s.mind, kind, saying: null, looking: null, begunAt: 0, kindAt: 40_000, lookedAt: 59_000 }; n = 0; clips.length = 0;
      const tell = s.tell.bind(s); s.tell = (fact: Fact) => { got.push(fact); return tell(fact); };
      s.down({ t: "heard", text: words }); s.down({ t: "judged", id: words, whole: 1, wants: "nothing", sure: 1, part: false, aside: true });
      expect(got.find((x) => x.t === "meant"), words).toMatchObject({ wants }); expect(n, words).toBe(looks); expect(clips, words).toEqual([]); expect(s.mind.step).toBe(0); s.stop();
    }
  });
});
