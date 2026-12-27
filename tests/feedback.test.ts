import { expect, test } from "vitest";
import { LANGUAGES, type Lang } from "@/lib/languages";
import { DRAWINGS } from "@/lib/lessons";
import { after, AFTER } from "@/live/after";
import { LIVE } from "@/live/books";
import { meaning } from "@/live/session";
import { ours } from "@/server/lines";
import { TECHNIQUE } from "@/server/technique";

test("asking for feedback requests a new photo, while a how-to question keeps its meaning", () => {
  const interpreted = (s: string) => meaning(s, "question", { question: 0.95 }, 1).wants;
  for (const s of ["How am I doing?", "How well am I doing so far?", "How does my shading look now?", "कैसा बन रहा है?", "Kaisa ban raha hai?"]) {
    expect(interpreted(s)).toBe("check");
  }
  expect(interpreted("How do I make the shadow softer?")).toBe("question");
});

test.each(DRAWINGS)("$title has a technique for every step and a translated final review", d => {
  const skills = TECHNIQUE[d.id], { more, points } = AFTER[d.id];
  expect(skills).toHaveLength(d.stages.length);
  skills.forEach((s, i) => {
    expect(LIVE[d.id].parts[i][s.part]).toBeTruthy();
    expect(s.working).not.toEqual(s.adjust);
    for (const line of [s.working, s.adjust, s.alternate ?? ""]) {
      expect(line.length).toBeLessThanOrEqual(200);
      expect(line).not.toMatch(/score|grade|wrong|correct|perfect|good job/i);
    }
  });
  for (const p of points) expect(d.stages[p.step]).toBeDefined();
  for (const lang of Object.keys(LANGUAGES) as Lang[]) if (lang !== "en-IN") {
    for (const line of [more, ...points.flatMap(p => [p.good, p.next])]) expect(ours(line, lang), line).toBeTruthy();
  }
  expect(after(d.id, points.map(() => "yes"))).toEqual({ good: points.slice(0, 2).map(p => p.good), next: more, step: null });
});

test("suggest one useful step, without making up a strength or a flaw", () => {
  const p = AFTER.pear.points;
  expect(after("pear", ["partly", "yes", "no", "unclear"])).toEqual({ good: [p[1].good], next: p[2].next, step: 4 });
  expect(after("pear", ["no", "no", "no", "no"])).toEqual({ good: [], next: p[0].next, step: 1 });
  expect(after("pear", ["yes", "unclear", "unclear", "unclear"])).toEqual({ good: [p[0].good], next: null, step: null });
  expect(after("pear", Array(4).fill("unclear"))).toBeNull();
  expect(after("pear", ["yes"])).toBeNull();
  expect(after("pear", ["yes", "yes", "maybe", "yes"])).toBeNull();
});
