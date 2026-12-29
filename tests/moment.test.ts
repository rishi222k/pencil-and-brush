import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { DRAWINGS } from "../src/lib/lessons";
import type { LessonState } from "../src/lib/lesson";
import type { Part } from "../src/lib/guide";
import { glowOf, missingOf, momentOf, nowOf, SCENES, type Moment } from "../src/lib/moment";
import { boxOf, closeOf, wholeOf } from "../src/lib/view";

const quiet = { drawing: DRAWINGS[0], step: 0, lang: "en-IN", status: "watching", mic: true, talking: false, eye: "small", task: "Draw one circle.", line: "" } as unknown as LessonState, when = (s: Partial<LessonState>) => ({ ...quiet, ...s }) as LessonState;

test("the glow is whose turn it is, and theirs comes first", () => {
  expect(glowOf(quiet)).toBe("either");
  expect(glowOf(when({ talking: true }))).toBe("app");
  expect(glowOf(when({ hearing: true, talking: true }))).toBe("you");
  expect(glowOf(when({ mic: false }))).toBe("off");
  expect(glowOf(when({ mic: false, talking: true }))).toBe("app");
  expect(glowOf(when({ waiting: true }))).toBe("thinking");
  expect(glowOf(when({ eye: "looking" }))).toBe("looking");
  expect(glowOf(when({ eye: "looking", talking: true }))).toBe("app");
});
test("the glow never says it hears them when it can't", () => {
  for (const s of [{ mic: null }, { mic: false }, { linked: false }, { linked: false, hearing: true }]) expect(glowOf(when(s as Partial<LessonState>))).toBe("off");
});
test("a connection that is still being made is not one that was lost, and with the mic off neither matters", () => {
  expect(missingOf(quiet)).toBe(""); expect(missingOf(when({ linked: true, dropped: false }))).toBe("");
  expect(missingOf(when({ linked: false }))).toBe("connecting"); expect(missingOf(when({ linked: false, mic: null, micPending: true }))).toBe("connecting");
  expect(missingOf(when({ linked: false, dropped: true }))).toBe("lost");
  for (const mic of [false, null]) expect(missingOf(when({ linked: false, dropped: true, mic }))).toBe("");
});
test("a change to make looks the same as a kind word", () => {
  expect(new Set((["fix", "page", "step", "answer"] as const).map((about) => glowOf(when({ talking: true, about })))).size).toBe(1);
});
test("when two things happen at once, the order decides", () => {
  const all: Partial<LessonState> = { status: "connecting", hearing: true, eye: "looking", talking: true, about: "fix", waiting: true, fix: "Make it rounder." }, order: [Moment, Partial<LessonState>][] = [["opening", { status: "watching" }], ["you", { hearing: false }], ["looking", { eye: "small" }], ["fix", { talking: false }], ["thinking", { waiting: false }], ["fixing", { fix: "" }], ["drawing", {}]];
  let s = when(all); for (const [moment, over] of order) { expect(momentOf(s)).toBe(moment); s = { ...s, ...over } as LessonState; }
});
test("what it talks about decides what is in front", () => {
  const front = (about: LessonState["about"]) => SCENES[momentOf(when({ talking: true, about }))].front;
  expect(momentOf(when({ begun: false }))).toBe("opening");
  expect([front("page"), front("fix"), front("step"), front("answer")]).toEqual(["camera", "camera", "drawing", "drawing"]);
  expect([SCENES.you.front, SCENES.thinking.front]).toEqual(["same", "same"]);
});
test("a change to make comes back after an answer, and the step comes back once it is made", () => {
  const fix = "Make the top rounder.";
  expect(nowOf(when({ fix, line: fix }))).toBe(fix);
  expect(nowOf(when({ fix, eye: "say", aloud: "Any size you like." }))).toBe("Any size you like.");
  expect(nowOf(when({ fix, aloud: "Any size you like." }))).toBe(fix);
  expect(nowOf(when({ fix: "" }))).toContain("circle");
});
test("every moment in the code is explained in the notes", () => {
  const rows = readFileSync("docs/drawing-screen.md", "utf8").split("## Moments")[1].split("When two things")[0].split("\n").filter((l) => l.startsWith("| ") && !l.startsWith("| Moment") && !l.startsWith("| ---"));
  expect(rows).toHaveLength(Object.keys(SCENES).length);
});
test("a close-up holds all of its part, and never looks past the edge of the picture", () => {
  for (const d of DRAWINGS) {
    const steps = JSON.parse(readFileSync(`public/guides/${d.id}.json`, "utf8")) as Part[][], views = [{ v: wholeOf(steps), b: boxOf(steps.flat()), d: d.id }, ...steps.flat().map((p) => ({ v: closeOf(p), b: boxOf([p]), d: d.id }))];
    for (const { v, b, d: name } of views) { const half = 500 / v.near, [l, t, r, u] = b, at = [v.x * 1000 - half, v.y * 1000 - half, v.x * 1000 + half, v.y * 1000 + half]; expect(v.near, name).toBeGreaterThanOrEqual(1); expect(at[0], name).toBeGreaterThan(-0.01); expect(at[1], name).toBeGreaterThan(-0.01); expect(at[2], name).toBeLessThan(1000.01); expect(at[3], name).toBeLessThan(1000.01); expect(at[0], name).toBeLessThanOrEqual(l + 0.01); expect(at[1], name).toBeLessThanOrEqual(t + 0.01); expect(at[2], name).toBeGreaterThanOrEqual(r - 0.01); expect(at[3], name).toBeGreaterThanOrEqual(u - 0.01); }
  }
});
