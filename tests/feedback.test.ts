import { expect, test } from "vitest";
import { DRAWINGS } from "@/lib/lessons";
import { LIVE } from "@/live/books";
import { meaning } from "@/live/session";
import { TECHNIQUE } from "@/server/technique";

test("asking for feedback requests a new photo, while a how-to question keeps its meaning", () => {
  const interpreted = (s: string) => meaning(s, "question", { question: 0.95 }, 1).wants;
  for (const s of ["How am I doing?", "How well am I doing so far?", "How does my shading look now?", "कैसा बन रहा है?", "Kaisa ban raha hai?"]) {
    expect(interpreted(s)).toBe("check");
  }
  expect(interpreted("How do I make the shadow softer?")).toBe("question");
});

test.each(DRAWINGS.filter(d => d.id in TECHNIQUE))("$title has a technique for every step", d => {
  const skills = TECHNIQUE[d.id];
  expect(skills).toHaveLength(d.stages.length);
  skills.forEach((s, i) => {
    expect(LIVE[d.id].parts[i][s.part]).toBeTruthy();
    expect(s.working).not.toEqual(s.adjust);
    for (const line of [s.working, s.adjust, s.alternate ?? ""]) {
      expect(line.length).toBeLessThanOrEqual(200);
      expect(line).not.toMatch(/score|grade|wrong|correct|perfect|good job/i);
    }
  });
});
