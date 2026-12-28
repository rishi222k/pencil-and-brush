import { afterEach, expect, test, vi } from "vitest";
import { audioMode, recordingNow } from "@/lib/camera";
import { LONGEST } from "@/lib/caption";
import { pageText } from "@/lib/page-text";
import { BUTTONS } from "@/lib/lesson-text";
import { balanced, sample, setCaption, wrap } from "@/lib/poster";
import { OneThing } from "@/lib/recorder";

/** Every letter is half as wide as it is high. */
const measure = (s: string, size = 2) => s.length * size * 0.5;

test("breaks a caption at the spaces, and an endless word between letters", () => {
  expect(wrap("For Amma, on a very rainy Sunday", 12, measure)).toEqual(["For Amma, on", "a very rainy", "Sunday"]);
  expect(wrap("  two \n words ", 100, measure)).toEqual(["two words"]); expect(wrap("", 10, measure)).toEqual([]);
  expect(wrap("so aaaaaaaaaaaa", 5, measure)).toEqual(["so", "aaaaa", "aaaaa", "aa"]);
  const letter = "நீ"; for (const line of wrap(letter.repeat(9), 5, measure)) expect(line.length % letter.length).toBe(0); // a letter and its sign stay together
});
test("no word sits alone on the last line", () => {
  const lines = balanced("For Amma, on a very rainy Sunday", 26, measure); expect(wrap("For Amma, on a very rainy Sunday", 26, measure)).toEqual(["For Amma, on a very rainy", "Sunday"]);
  expect(lines).toHaveLength(2); expect(Math.min(...lines.map((l) => l.length))).toBeGreaterThan(12);
});
test("a short caption is large, and the longest one is smaller but all there", () => {
  const short = setCaption("For Amma", measure), long = "word ".repeat(28).trim().slice(0, LONGEST), all = setCaption(long, measure);
  expect(short).toMatchObject({ size: 64, lines: ["For Amma"] }); expect(all.size).toBeLessThan(short.size); expect(all.lines.join(" ")).toBe(long);
  for (const text of ["m".repeat(LONGEST), "ஞ".repeat(LONGEST), "अ ".repeat(LONGEST / 2)]) { const c = setCaption(text, (s, size) => s.length * size * 1.2); expect(c.lines.join("").replace(/ /g, "")).toBe(text.replace(/ /g, "")); expect(c.lines.length * c.step).toBeLessThan(500); }
  expect(setCaption("अम्मा", measure).step).toBeGreaterThan(short.step); // room for the signs above and below
});
test("cutting to the paper blends neighbours and never reads outside the photo", () => {
  const from = { width: 2, height: 2, data: new Uint8ClampedArray([0, 0, 0, 255, 200, 200, 200, 255, 0, 0, 0, 255, 200, 200, 200, 255]) }, to = { width: 4, height: 1, data: new Uint8ClampedArray(16) };
  sample(from, to, (x, y) => ({ x, y }), 0); const row = [0, 4, 8, 12].map((i) => to.data[i]); expect(row[0]).toBeLessThan(row[1]); expect(row[1]).toBeLessThan(row[2]); expect(row[2]).toBeLessThanOrEqual(row[3]); expect(to.data[3]).toBe(255);
  sample(from, to, (x) => ({ x: x * 9 - 4, y: 5 })); expect([...to.data].every(Number.isFinite)).toBe(true);
});

const limits = { most: 15_000, pause: 1800, patience: 7000 };
/** Feeds loudness, a twentieth of a second at a time, and says after how many milliseconds it stopped. */
const until = (parts: [level: number, ms: number][]) => { const ear = new OneThing(limits); let at = 0; for (const [level, ms] of parts) for (let i = 0; i < ms; i += 50) { at += 50; if (ear.feed(level, 50)) return { at, said: ear.said }; } return { at: Infinity, said: ear.said }; };
test("a recording ends after a clear pause, not after a breath", () => {
  expect(until([[0.001, 500], [0.1, 1000], [0.001, 900], [0.1, 1000], [0.001, 5000]])).toEqual({ at: 5200, said: true });
});
test("it ends by itself after fifteen seconds, and sooner when nobody speaks", () => {
  expect(until([[0.1, 60_000]])).toEqual({ at: 15_000, said: true }); expect(until([[0.001, 60_000]])).toEqual({ at: 7000, said: false });
  expect(until([[0.001, 1000], [0.2, 50], [0.001, 60_000]])).toEqual({ at: 7000, said: false }); // one tap on the table is nobody speaking
});

afterEach(() => { vi.unstubAllGlobals(); });
test("a lesson that is closing can't end the microphone someone is speaking into", () => {
  const audioSession = { type: "auto" }; vi.stubGlobal("navigator", { audioSession });
  recordingNow(true); audioMode("playback"); expect(audioSession.type).toBe("auto"); recordingNow(false); expect(audioSession.type).toBe("playback"); audioMode("auto"); expect(audioSession.type).toBe("auto");
});

test("the new sentences keep to our words", () => {
  for (const s of [...Object.values(pageText("en-IN")), BUTTONS.shareThis, BUTTONS.share, BUTTONS.save, BUTTONS.turn, BUTTONS.sayCaption, BUTTONS.sayWish, BUTTONS.find]) { expect(s).not.toMatch(/teacher|tutor|coach|—|–/i); expect(s).not.toMatch(/\b[A-Z]{3,}\b/); }
  for (const s of [pageText("en-IN").noMic, pageText("en-IN").notHeard, pageText("en-IN").failed]) expect(s.length).toBeLessThanOrEqual(32); // or it runs out of the box on a small phone
});
