import { describe, expect, test } from "vitest";
import { Ears, FRAME } from "@/live/ears";
import { begin, decide, RULES, type Act, type Fact, type Mind } from "@/live/decide";
import { meaning, Session, STAY } from "@/live/session";
import { termsFor } from "@/live/terms";
import { kindOnce, WAITS } from "@/live/words";
import { DRAWINGS } from "@/lib/lessons";
import { isApple } from "@/lib/poster";

// What went wrong in a sixteen-minute drawing on a real phone, on 28 December.

describe("speaking over it", () => {
  /** A voice is a hum with overtones that comes and goes with every syllable. */
  const voice = (n: number, loud: number, pitch: number, beat = 11) => { const up = loud * (0.35 + 0.65 * Math.abs(Math.sin((n / beat) * Math.PI))); return Float32Array.from({ length: FRAME }, (_, i) => { const t = (n * FRAME + i) / 16_000; return up * (Math.sin(2 * Math.PI * pitch * t) + 0.5 * Math.sin(4 * Math.PI * pitch * t)); }); };
  const loudness = (x: Float32Array) => Math.sqrt(x.reduce((e, v) => e + v * v, 0) / x.length);
  /** It talks for the whole time, and `echo` of that comes back a tenth of a second later. From second 4 on a person talks too, and takes `rise` frames to get to full voice. */
  const run = (echo: (n: number) => number, person: number, rise = 14, ears = new Ears(), seconds = 6) => {
    const own: Float32Array[] = [], at: number[] = [];
    for (let n = 0; n < seconds * 50; n++) {
      own.push(voice(n, 0.15, 210)); const back = own[n - 5], mic = new Float32Array(FRAME), since = n - 200, you = person && since >= 0 ? voice(n, person * Math.min(1, since / rise), 120, 13) : null;
      for (let i = 0; i < FRAME; i++) mic[i] = (back ? back[i] * echo(n) : 0) + (you ? you[i] : 0);
      if (ears.hear(mic, loudness(own[n])) === "start") at.push(n / 50);
    }
    return at;
  };
  test("a voice that rises slowly is heard, and not learnt as the echo", () => {
    for (const echo of [0.03, 0.1, 0.2]) { const [first] = run(() => echo, 0.09); expect(first, `echo ${echo}`).toBeGreaterThanOrEqual(4); expect(first, `echo ${echo}`).toBeLessThan(4.7); }
  });
  test("its own voice alone never stops it, however much of it comes back", () => { for (const echo of [0.02, 0.1, 0.25, 0.5]) expect(run(() => echo, 0), `echo ${echo}`).toEqual([]); });
  test("told that it only heard itself, it learns the louder echo at once", () => {
    const ears = new Ears(); run(() => 0.05, 0, 14, ears, 4); expect(run(() => 0.4, 0, 14, ears, 2).length).toBeGreaterThan(0); ears.mine(); run(() => 0.4, 0, 14, ears, 3); ears.mine(); expect(run(() => 0.4, 0, 14, ears, 5)).toEqual([]);
  });
});

/** A lesson at step 3 of 4, where someone says one thing after another. */
const talked = (...all: [string, string, number?][]) => {
  let now = 0, step = 0; const played: string[][] = [], s = new Session({ now: () => now, later: () => () => {}, show: (n) => { step = n; }, play: (_, __, lines) => { played.push(lines); }, live: () => {}, hush: () => {}, send: () => {}, look: () => {}, over: () => {} }, DRAWINGS[0], [], true, 2);
  s.wire(true); now = 60_000;
  for (const [words, wants, sure = 0.94] of all) { now += 9000; const m = s.mind.saying; if (m) s.said(m.id); s.voice(true); s.voice(false); s.down({ t: "heard", text: words }); s.down({ t: "judged", id: words, ...meaning(words, wants, { [wants]: sure }, 0.9), whole: 0.9 }); }
  return { step, played };
};
test("asked to wait three times, it never says the same thing twice in a row, and all of it is recorded", () => {
  const said = talked(["Give me a minute.", "wait"], ["Wait, one minute", "wait"], ["Give me a minute.", "wait"], ["Hold on", "wait"]).played.slice(1).map((l) => l.join(" "));
  expect(said).toEqual([WAITS[0], WAITS[1], WAITS[2], WAITS[0]]); expect(new Set(WAITS).size).toBe(3);
});
test("a kind word is said once, and a yes, a no or advice is never cut", () => {
  const said = new Set<string>();
  expect(kindOnce("Take a breath, draw one flat oval.", said)).toBe("Take a breath, draw one flat oval."); expect(kindOnce("Take a breath. Draw a straight line down.", said)).toBe("Draw a straight line down."); expect(kindOnce("Take a breath, and draw it again.", said)).toBe("Draw it again.");
  expect(kindOnce("No worries.", said)).toBe("No worries."); expect(kindOnce("No worries.", said)).toBe(""); expect(kindOnce("कोई बात नहीं, नई line बनाओ।", said)).toBe("कोई बात नहीं, नई line बनाओ।"); expect(kindOnce("कोई बात नहीं, नई line बनाओ।", said)).toBe("नई line बनाओ।");
  for (const line of ["No, the left one.", "Yes, that's it.", "Take a line down from the ear.", "It's okay to press harder here.", "It's fine. Draw the next one.", "No problem with the jaw, it is the neck."]) { kindOnce(line, said); expect(kindOnce(line, said), line).toBe(line); }
});
describe("only asking moves the drawing", () => {
  test("okay, all right and thank you never take it back", () => { for (const words of ["All right.", "Okay.", "Cool.", "Sure, okay", "Thank you.", "ठीक है"]) { expect(talked([words, "back"]).step, words).toBe(2); } });
  test("asking still does", () => { for (const words of ["Go back.", "Go back one step", "I wasn't done yet", "पीछे चलिए"]) expect(talked([words, "back"]).step, words).toBe(1); });
  test("\"I didn't ask you to go back\" returns to where they were, and is no request to go back", () => {
    for (const words of ["I didn't ask you to go back.", "Why did you go back?", "No, don’t go back", "Please stop going back.", "पीछे मत जाओ", "peeche kyun gaye", "मैंने पीछे जाने को नहीं बोला", "maine wapas jaane ko nahi bola"]) { expect(STAY.test(words.replace(/’/g, "'")), words).toBe(true); expect(talked([words, "back"]).step, words).toBe(2); expect(talked(["Go back.", "back"], [words, "back"]).step, words).toBe(2); }
    for (const words of ["Where does the back of the shell go?", "Can we go back?", "Not this one, the step before", "I didn't get that, go back", "I'm not sure, can we go back?", "I don't know, take me back", "कान के पीछे नहीं दिख रहा"]) expect(STAY.test(words), words).toBe(false);
  });
  test("a step back they chose with the button, or a while ago, is never undone by those words", () => {
    let now = 60_000, step = 2; const s = new Session({ now: () => now, later: () => () => {}, show: (n) => { step = n; }, play: () => {}, live: () => {}, hush: () => {}, send: () => {}, look: () => {}, over: () => {} }, DRAWINGS[0], [], true, 2); s.wire(true);
    const hears = (words: string, wants: string) => { s.voice(true); s.voice(false); s.down({ t: "heard", text: words }); s.down({ t: "judged", id: words, ...meaning(words, wants, { [wants]: 0.94 }, 0.9), whole: 0.9 }); };
    s.tell({ t: "back" }); expect(step).toBe(1); now += 9000; hears("No need to go back.", "back"); expect(step).toBe(1);
    hears("Go back.", "back"); expect(step).toBe(0); now += 60_000; hears("Don't go back.", "back"); expect(step).toBe(0);
  });
  test("\"you're going too fast\" waits", () => { for (const words of ["Hold up, you're going too fast.", "Slow down", "Can you slow down a bit?", "Okay, slow down please.", "You are moving too fast"]) { const r = talked([words, "back", 0.71]); expect(r.step, words).toBe(2); expect(r.played.at(-1), words).toEqual([WAITS[0]]); } expect(meaning("Did I draw this too fast?", "question", { question: 0.8 }, 0.9).wants).toBe("question"); for (const words of ["Should I slow down here?", "How do I slow down my hand?", "I need to slow down", "Do I need to slow down my strokes?"]) expect(meaning(words, "question", { question: 0.8 }, 0.9).wants, words).toBe("question"); expect(meaning("Hold up, how does this look?", "check", { check: 0.9 }, 0.9).wants).toBe("check"); expect(meaning("Hold up.", "back", { back: 0.6 }, 0.9)).toEqual({ wants: "wait", sure: 1 }); });
  test("no words are put in anyone's mouth that would move the lesson", () => { for (const d of DRAWINGS) expect(termsFor(d.id, "en-IN").filter((t) => /back|next|done/i.test(t)), d.id).toEqual([]); });
});
test("a step that was cut off is read again right after their question, and not a minute and a half later", () => {
  const after = (pause: number) => {
    let [m] = begin(4, 0, { loose: [], sees: true, from: 1 }) as [Mind, Act[]]; const lines: string[] = [], tell = (f: Fact, now: number) => { const [n, acts] = decide(m, f, now); m = n; for (const a of acts) if (a.do === "play") lines.push(a.clip); };
    tell({ t: "wire", up: true }, 0); tell({ t: "voice", on: true, left: 5 }, 1000); expect(m.unheard).toBe(true); tell({ t: "voice", on: false }, 1500);
    tell({ t: "voice", on: true }, 1500 + pause); tell({ t: "voice", on: false }, 2500 + pause); tell({ t: "words" }, 2600 + pause); tell({ t: "meant", wants: "question", words: "how big?" }, 2700 + pause); const answer = m.saying!; expect(answer.clip).toBe("answer"); tell({ t: "sounds", id: answer.id }, 3000 + pause); lines.length = 0; tell({ t: "said", id: answer.id }, 5000 + pause); return lines;
  };
  expect(after(500)).toEqual(["step"]); expect(after(90_000)).toEqual([]); expect(RULES.unheard).toBeLessThan(60_000);
});
test("an iPhone or iPad is known, also one that says it is a Mac, and a Mac or an Android phone is not", () => {
  const n = (userAgent: string, maxTouchPoints: number) => isApple({ userAgent, maxTouchPoints });
  expect(n("Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) CriOS/143", 5)).toBe(true); expect(n("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/26", 5)).toBe(true); expect(n("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/143", 0)).toBe(false); expect(n("Mozilla/5.0 (Linux; Android 16; Pixel 9)", 5)).toBe(false);
});
