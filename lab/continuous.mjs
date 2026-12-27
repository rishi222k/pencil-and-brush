// Offline replay. Run with node --experimental-strip-types lab/continuous.mjs.
// Same decision function, with and without the two early signals. No API calls.
import assert from "node:assert/strict";
import { begin, decide } from "../src/live/decide.ts";
import { Hands, PageChanges } from "../src/live/hands.ts";

function replay(mode, early, visionMs) {
  const hands = new Hands(early ? 300 : 900), page = new PageChanges();
  let [mind] = begin(5, 0, { sees: true }), feedback, checks = 0;
  const replies = [];
  const send = (t, fact) => {
    const [next, actions] = decide(mind, fact, t);
    mind = next;
    for (const a of actions) {
      if (a.do === "tell") feedback = t;
      if (a.do !== "look") continue;
      checks++;
      const visible = mode !== "blank to drawing" || t >= 10_000;
      replies.push({ at: t + visionMs, fact: { t: "looked", id: a.id,
        view: visible ? "clear" : "nothing_yet", done: visible ? 0.5 : 0, there: false,
        note: "The bottom circle is flat.", off: null, ...((mode === "speech" || t >= 10_000) && a.notice && {
          remark: { about: "shape", good: "", claim: "example", tip: "Round the base." },
        }) } });
    }
  };
  for (let t = 0; t < 40_000 && feedback === undefined; t += 50) {
    if (t === 1000) send(t, { t: "said", id: mind.id });
    if (mode === "speech") {
      if (t === 1800) send(t, { t: "voice", on: true });
      if (early && t === 2200) send(t, { t: "prepare" });
      if (t === 3000) send(t, { t: "voice", on: false });
      if (t === 3500) send(t, { t: "meant", wants: "check", words: "How does this look?" });
    } else if (t % 100 === 0) {
      const grey = new Uint8Array(96 * 96).fill(200);
      if (t >= 9000 && t < 10_000) for (let y = 0; y < 40; y++) grey.fill(60, y * 96 + 30, y * 96 + (t % 200 ? 45 : 60)); // an arm that swings
      if (t >= 10_000) grey.fill(100, 300, 360);
      if (hands.feed(grey, t)) send(t, { t: "hand", moving: hands.moving });
      if (early && page.feed(grey, hands.moving, t)) send(t, { t: "changed" });
    }
    while (replies.length && replies[0].at <= t) send(t, replies.shift().fact);
    send(t, { t: "tick" });
  }
  assert.ok(feedback, "No useful feedback in replay");
  return { delay: feedback - (mode === "speech" ? 3000 : 10_000), checks };
}

console.log("Simulated ms from detected speech pause or end of stroke to requesting speech. Excludes synthesis and playback.");
console.table(["speech", "stroke", "blank to drawing"].flatMap(mode => [400, 900, 1800].map(visionMs => {
  const baseline = replay(mode, false, visionMs), current = replay(mode, true, visionMs);
  assert.ok(current.delay < baseline.delay);
  assert.ok(current.checks <= baseline.checks);
  return { mode, visionMs, baselineMs: baseline.delay, currentMs: current.delay, checks: current.checks };
})));
