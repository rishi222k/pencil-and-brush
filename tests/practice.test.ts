import sharp from "sharp";
import { expect, test } from "vitest";
import { BOOK, drawing, PRACTICE } from "@/lib/lessons";
import { stripOf } from "@/lib/picture";
import { stepOf } from "@/server/lesson";

test.each(PRACTICE)("$id has a matching reference for each fixed server-side step", async (d) => {
  expect(BOOK).not.toContain(d);
  expect(drawing(d.id)).toBe(d);
  const { data, info } = await sharp("public" + stripOf(d)).extractChannel("alpha").raw().toBuffer({ resolveWithObject: true });
  const size = info.height / 2;
  expect(info.width).toBe(size * d.stages.length);
  for (let i = 0; i < d.stages.length; i++) {
    let added = 0;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const j = y * info.width + i * size + x;
      if (data[j + size * info.width] > 128 && (i === 0 || data[j - size] < 128) && data[j] > 128) added++;
    }
    expect(added).toBeGreaterThan(100);
  }
  d.stages.forEach((s, i) => {
    expect(stepOf({ lesson: d.id, step: i })).toEqual({ drawing: d, stage: s });
    expect(s.say.length).toBeLessThanOrEqual(130);
    expect(s.compare).toBeTruthy();
  });
  expect(() => stepOf({ lesson: d.id, step: d.stages.length })).toThrow();
});
