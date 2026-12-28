import { expect, it } from "vitest";
import { begin, decide, RULES, waits, type Fact } from "@/live/decide";
import { Hands, PageChanges } from "@/live/hands";
import { aboutPage } from "@/live/session";

function lesson() {
  let [mind] = begin(3, 0, { sees: true });
  const at = (time: number, fact: Fact = { t: "tick" }) => {
    const [next, actions] = decide(mind, fact, time);
    mind = next; return actions;
  };
  at(1000, { t: "said", id: mind.id });
  return { at, state: () => mind };
}
const check = { t: "meant", wants: "check", words: "How does this look?" } as const;
const result = (id: number) => ({ t: "looked", id, view: "clear", there: false, done: 0.5, off: null, note: "The upper circle touches the lower one." } as const);
const start = { t: "voice", on: true } as const, pause = { t: "voice", on: false } as const;
const prepare = { t: "prepare" } as const, changed = { t: "changed" } as const;

it("catches a careful line too small to see between frames and lets go when it stops", () => {
  const hands = new Hands(300);
  for (let i = 0; i <= 28; i++) {
    const frame = new Uint8Array(96 * 96).fill(220);
    // Three pixels wide and two more rows each frame. Only six pixels change at once.
    for (let y = 20; y < 20 + 2 * Math.min(i, 16); y++) frame.fill(60, y * 96 + 40, y * 96 + 43);
    hands.feed(frame, 100 * i);
    if (i < 6) expect(hands.moving).toBe(false);
    if (i >= 9 && i <= 16) expect(hands.moving).toBe(true);
  }
  expect(hands.moving).toBe(false);
  hands.feed(new Uint8Array(96 * 96).fill(200), 6000);
  expect(hands.moving).toBe(false); // the camera was paused
});

it("sees persistent small strokes, including erasures, across a moving hand and a lighting change", () => {
  const watch = new PageChanges(), hands = new Hands(300), changed: number[] = [];
  for (let t = 0; t <= 4000; t += 100) {
    const frame = new Uint8Array(96 * 96).fill(t < 2000 ? 200 : 160);
    if (t >= 300 && t < 600 || t >= 1200 && t < 1500) frame.fill(60, 0, 500);
    if (t >= 1400 && t < 2700) frame.fill(t < 2000 ? 150 : 120, 550, 567);
    if (t === 3500) frame.fill(40, 800, 820);
    hands.feed(frame, t);
    if (watch.feed(frame, hands.moving, t)) changed.push(t);
  }
  expect(changed).toEqual([2000, 2900]);
});

it("looks while listening and adopts the result only on a final check", () => {
  expect(aboutPage("How does my")).toBe(true);
  expect(aboutPage("कैसा लग रहा है")).toBe(true);
  expect(aboutPage("next step")).toBe(false);
  for (const ready of [true, false]) {
    const { at, state } = lesson();
    at(2000, start);
    expect(at(2100, prepare)).toMatchObject([{ do: "look", notice: true, sure: true }]);
    expect(at(2200, prepare)).toEqual([]);
    const id = state().looking!.id;
    if (ready) expect(at(2400, result(id))).toEqual([]);
    expect(state().glance).toBeNull();
    at(2500, pause);
    const reply = at(2800, check);
    expect(ready ? reply : at(2900, result(id))).toMatchObject([{ do: "tell", note: result(id).note }]);
    expect(state().looking).toBeNull();
    expect(state().prepared).toBeNull();
  }
});

it("keeps a completed check through a long sentence only while the page stays still", () => {
  for (const moved of [true, false]) {
    const { at, state } = lesson();
    at(1200, start); at(2850, prepare); at(3650, result(state().id));
    if (moved) at(4000, { t: "hand", moving: true });
    at(7200); at(8100, pause);
    const answer = at(8600, check);
    expect(answer[0].do).toBe(moved ? "look" : "tell");
    if (!moved) expect(state().took).toBe(800);
  }
});

it("drops provisional advice on movement, correction of speech, expiry, navigation, disconnect or an explicit tap", () => {
  for (const event of [changed, { t: "hand", moving: true }, { t: "meant", wants: "wait", words: "wait" },
    { t: "tick" }, { t: "next" }, { t: "wire", up: false }, { ...check, tapped: true }] as const) {
    const { at, state } = lesson();
    at(1500, start); at(1700, prepare); const id = state().id; at(1800, pause);
    const time = event.t === "tick" ? 1701 + RULES.reuse : 2000;
    at(time, event);
    expect(state().prepared).toBeNull();
    expect(at(time + 10, result(id))).toEqual([]);
    expect(state().glance).toBeNull();
    expect(state().looking?.id).not.toBe(id);
  }
});

it("acts on a new mark during speech, ignores a result from the old page and waits for quiet to give one tip", () => {
  const { at, state } = lesson();
  at(4000); const old = state().looking!.id;
  at(8200, start);
  expect(at(8300, changed)).toMatchObject([{ do: "look", notice: true }]);
  expect(at(8400, result(old))).toEqual([]);
  const seen = () => ({ ...result(state().id), remark: { about: "shape", tip: "Round out the flat base.", good: "", claim: "sealed" } });
  expect(at(8700, seen())).toEqual([]);
  expect(at(9400)).toMatchObject([{ do: "look", sure: true }]);
  expect(at(9800, seen())).toEqual([]);
  at(9900, pause); expect(at(10_000)).toEqual([]);
  expect(at(11_400)).toMatchObject([{ do: "tell", note: seen().remark.tip }]);
  expect(state().nudges).toBe(1);
});

it("rechecks a second stroke after the closer-look limit even if the hand stays still", () => {
  const { at, state } = lesson();
  expect(at(1500, changed)).toMatchObject([{ notice: true }]);
  at(2000, result(state().id));
  expect(at(6200, changed)[0]).not.toHaveProperty("notice");
  at(6600, result(state().id));
  expect(at(9000)).toEqual([]);
  expect(at(9500)).toMatchObject([{ do: "look", notice: true }]);
});

it("keeps background traffic bounded on a noisy camera and leaves room for a tap", () => {
  const { at, state } = lesson();
  let count = 0;
  for (let t = 1200; t < 60_000; t += 200) {
    const actions = at(t, changed);
    if (actions.some(a => a.do === "look")) {
      count++; at(t + 100, { ...result(state().id), done: 0 });
    }
  }
  expect(count).toBeGreaterThan(0);
  expect(count).toBeLessThanOrEqual(RULES.background);
  expect(at(60_000, { ...check, tapped: true })).toMatchObject([{ do: "look", sure: true }]);
});

/** Two circles on paper as the small camera frame sees them, with the phone moved by a share of the frame and turned by some degrees. */
function sheet(moved = 0, turned = 0, mark = false) {
  const g = new Uint8Array(96 * 96), a = turned * Math.PI / 180;
  for (let y = 0; y < 96; y++) for (let x = 0; x < 96; x++) {
    const u = x + 0.5 - 48 - moved * 96, v = y + 0.5 - 48, X = u * Math.cos(a) + v * Math.sin(a), Y = v * Math.cos(a) - u * Math.sin(a);
    const line = Math.min(Math.abs(Math.hypot(X, Y - 12) - 22), Math.abs(Math.hypot(X, Y + 18) - 12), mark ? Math.max(Math.abs(X - 34), Math.abs(Y) - 8) : 99);
    g[y * 96 + x] = 200 - 110 * Math.max(0, Math.min(1, 1.3 - line));
  }
  return g;
}

it("tells a phone that moved a little from a new mark", () => {
  const seen = (after: Uint8Array) => { const w = new PageChanges(); w.feed(sheet(), false, 0); return [100, 200, 300, 400].some((t) => w.feed(after, false, t)); };
  for (const [moved, turned] of [[0.01, 0], [-0.02, 0], [0.05, 0], [0, 1], [0, -2], [0.03, 1]]) {
    expect([moved, turned, seen(sheet(moved, turned))]).toEqual([moved, turned, false]);
    expect([moved, turned, seen(sheet(moved, turned, true))]).toEqual([moved, turned, true]);
  }
});

/** Seconds until a finished step moves on, when something moves and the page seems to change every so often. */
function finishing(every: number, vision = 900, there: (look: number) => boolean = () => true) {
  let [mind] = begin(3, 0, { sees: true }), looks = 0; const later: [number, Fact][] = [[1000, { t: "said", id: mind.id }]];
  for (let t = 0; t <= 120_000; t += 50) {
    const facts: Fact[] = [{ t: "tick" }];
    if (every && t && t % every === 0) facts.unshift({ t: "hand", moving: true });
    if (every && t > 500 && t % every === 400) facts.unshift({ t: "hand", moving: false });
    if (every && t > 500 && t % every === 600) facts.unshift(changed);
    for (let i; (i = later.findIndex(([at]) => at <= t)) >= 0;) facts.unshift(later.splice(i, 1)[0][1]);
    for (const f of facts) {
      const [next, acts] = decide(mind, f, t); mind = next;
      for (const a of acts) {
        if (a.do === "play" || a.do === "tell") later.push([t + 1500, { t: "said", id: a.id }]);
        if (a.do === "look") { const yes = there(looks++); later.push([t + vision, { t: "looked", id: a.id, view: "clear", there: yes, done: yes ? 1 : 0.5, off: null, note: "It is all there." }]); }
      }
    }
    if (mind.step > 0) return t / 1000;
  }
  return Infinity;
}

it("moves on from a finished step although the page seems to change again and again", () => {
  for (const vision of [400, 900, 3000, 5000]) for (const every of [0, 1000, 2000, 3000, 5000, 8000]) {
    const s = finishing(every, vision); expect(s, `every ${every}, vision ${vision}`).toBeLessThan(45);
  }
  // Later photos still overrule the earlier ones.
  expect(finishing(3000, 900, () => false)).toBe(Infinity);
});

it("still moves on after they left a suggestion as it is, although the page seems to change", () => {
  const { at, state } = lesson(); let look: { at: number; id: number } | null = null;
  for (let t = 1500; t < 120_000 && !state().step; t += 100) {
    const acts: ReturnType<typeof at> = [...(t % 3000 ? [] : at(t, changed)), ...(look && t >= look.at + 900 ? at(t, { ...result(look.id), done: 0.8, off: "tip place", note: "The small circle sits a bit low." }) : []), ...at(t)];
    if (look && t >= look.at + 900) look = null;
    for (const a of acts) { if (a.do === "look") look = { at: t, id: a.id }; if (a.do === "tell" || a.do === "play") at(t + 50, { t: "said", id: a.id }); }
  }
  expect(state().step).toBe(1);
});

it("lets a photo from before the change arrive, but never to confirm a remark", () => {
  const { at, state } = lesson(), remark = { about: "shape", tip: "Round out the flat base.", good: "", claim: "sealed" } as const;
  at(1500, changed); at(2400, { ...result(state().id), remark });
  at(6200, changed); const id = state().looking!.id; at(6300, changed);
  expect(state().looking!.id).toBe(id);
  at(7100, { ...result(id), remark });
  expect(state().hint!.n).toBe(1);
  expect(state().glance!.id).toBe(id);
});

const mine = (words: string, part?: boolean) => ({ t: "meant", wants: "question", words, ...(part !== undefined && { part }) } as const);
const looks = (acts: ReturnType<ReturnType<typeof lesson>["at"]>) => acts.find((a) => a.do === "answer")?.look;
it("looks at the page to answer about one part of it, and for what they ask right after", () => {
  const l = lesson();
  expect(looks(l.at(5000, mine("Where do the ears go?")))).toBeUndefined();
  l.at(7000, { t: "said", id: l.state().id });
  expect(looks(l.at(9000, { t: "meant", wants: "check", words: "Is my left ear okay?", part: true }))).toBe(true);
  l.at(12000, { t: "said", id: l.state().id });
  const follow = { ...mine("How do I fix that?"), follow: true } as const;
  expect(looks(l.at(14000, follow))).toBe(true);
  l.at(14500, changed); // retaking the photo mustn't extend the conversation either
  expect(l.state().regarded).toBe(9000);
  l.at(16000, { t: "said", id: l.state().id });
  expect(looks(l.at(16500, { ...follow, words: "Which pencil for that?", part: false }))).toBeUndefined();
  l.at(17000, { t: "said", id: l.state().id });
  expect(looks(l.at(19000, mine("Which pencil should I use?", false)))).toBeUndefined(); // about something else
  l.at(22000, { t: "said", id: l.state().id });
  expect(looks(l.at(23000, mine("Where do I draw the stem?")))).toBeUndefined();
  l.at(25000, { t: "said", id: l.state().id });
  expect(looks(l.at(9000 + RULES.follow, follow))).toBeUndefined(); // measured from the first question
});
it("still checks the whole step when they ask how it is going, and can't look without a camera", () => {
  const l = lesson(); expect(l.at(5000, check).some((a) => a.do === "look")).toBe(true);
  const [blind] = begin(3, 0); expect(decide(blind, mine("Is my left ear okay?", true), 5000)[1].some((a) => a.do === "answer" && a.look)).toBe(false);
});

it("only promises to move on by itself when it will", () => {
  // No photo gets through: after three it says how to go on, and one that does brings the promise back.
  const { at, state } = lesson(); let now = 1100; const miss = () => { for (let k = 0; k < 400; k++) { now += 100; const look = at(now).find((a) => a.do === "look"); if (look) return at((now += 50), { t: "unseen", id: (look as { id: number }).id }); } throw new Error("never looked"); };
  expect(waits(state())).toBe(false); miss(); miss(); expect(waits(state())).toBe(false); miss(); expect(waits(state())).toBe(true);
  for (let k = 0; k < 400 && state().misses; k++) { now += 100; const look = at(now).find((a) => a.do === "look"); if (look) at((now += 50), result((look as { id: number }).id)); }
  expect(waits(state())).toBe(false);
  // They came back to a finished step: it waits for them to change something.
  const [back] = begin(3, 0, { sees: true, from: 1, again: true }); expect(waits(back)).toBe(true);
  const [one] = decide(back, { t: "hand", moving: true }, 5000), [two] = decide(one, { t: "hand", moving: false }, 9000); expect(waits(two)).toBe(false);
});
