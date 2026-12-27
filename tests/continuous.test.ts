import { expect, it } from "vitest";
import { begin, decide, RULES, type Fact } from "@/live/decide";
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
