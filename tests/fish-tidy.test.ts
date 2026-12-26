import { expect, test } from "vitest";
import { Person } from "../lab/person";
import { lesson, lines } from "./whole";

test("a tidy Fish on an upright sheet is left in peace", () => {
  const { log, ended, seconds } = lesson(new Person(lines, { seed: 31, speed: 420 }), () => {}, 2);
  expect(log.filter((l) => !/^\d$/.test(l.text ?? "")).map((l) => l.what)).toEqual(["step", "step", "step", "step", "end"]);
  expect(ended).toEqual(["first", "first", "first", "first"]); expect(seconds).toBeLessThan(200);
}, 90_000);
