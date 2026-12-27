// How many times the app asks the vision model in ten minutes of drawing, and what that costs. The app's own decisions, a pretend person, no calls.
// Someone draws for 12 seconds and rests for 4. Each step takes two minutes, is there after 80 seconds, and has one thing to mention from 20 to 60 seconds.
import { begin, decide, type Act, type Fact, type Mind } from "../src/live/decide.ts";
import { CALL } from "../src/lib/prices.ts";
const STEPS = 5, STEP = 120_000;
let [m, acts]: [Mind, Act[]] = begin(STEPS, 0, { sees: true }), moving = false, looks = 0, closer = 0, checks = 0, again = 0; const soon: [number, Fact][] = [], said: string[] = [], at: number[] = [];
const carry = (list: Act[], t: number) => { for (const a of list) {
  if (a.do === "hush") for (const x of [...soon]) if (x[1].t === "said") soon.splice(soon.indexOf(x), 1);
  if (a.do === "look") { const into = t % STEP, tip = into > 20_000 && into < 60_000, there = into > 80_000; for (let k = 0; k < 1 + (a.notice ? 1 + (a.sure ? (tip ? 2 : 1) : 0) : 0) + (a.open ? 1 : 0); k++) at.push(t); looks++; if (a.notice) { closer++; if (a.sure) checks += tip ? 2 : 1; } if (a.open) again++;
    soon.push([t + 900, { t: "looked", id: a.id, view: "clear", there, done: there ? 1 : 0.5, off: null, need: there ? null : "more", note: there ? "It is there." : "Keep going.", ...(a.notice && { remark: { about: tip ? "size" : "nothing", tip: tip ? `Make it smaller, step ${a.step}.` : "", good: "The lines are light.", claim: tip ? "claim" : "" } }), ...(a.open && { fixed: tip ? null : "That is better now." }) } as Fact]);
  } else if ("id" in a) { if (a.do === "tell") said.push(`${Math.round(t / 1000)} s ${(a as { note: string }).note}`); soon.push([t + 2500, { t: "said", id: a.id }]); }
} };
carry(acts, 0); const step = (f: Fact, t: number) => { [m, acts] = decide(m, f, t); carry(acts, t); };
for (let t = 50; t <= STEPS * STEP; t += 50) {
  for (const x of soon.filter((x) => x[0] <= t)) { soon.splice(soon.indexOf(x), 1); step(x[1], t); }
  const now = t % 16_000 < 12_000; if (now !== moving) { moving = now; step({ t: "hand", moving }, t); }
  if (t % STEP === 60_000) { step({ t: "voice", on: true }, t); step({ t: "voice", on: false }, t); step({ t: "meant", wants: "check", words: "how am I doing?" }, t); }
  if (t % STEP === 0 && t < STEPS * STEP) step({ t: "meant", wants: "next", words: "next" }, t);
  step({ t: "tick" }, t);
}
const most = Math.max(...at.map((t) => at.filter((x) => x >= t && x < t + 60_000).length)), rupees = looks * CALL.step + closer * CALL.notice + checks * CALL.sure + again * CALL.sure;
console.log(`Ten minutes: ${looks} looks, ${closer} of them closer, ${checks} double checks, ${again} "is it better now". ${looks + closer + checks + again} calls, ₹${rupees.toFixed(2)}. At most ${most} in one minute.`); if (process.argv[2]) console.log(said.join("\n"));
