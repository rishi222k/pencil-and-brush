import { expect, test } from "vitest";
import { Person } from "../lab/person";
import { lesson, lines } from "./whole";

test("the same tidy Fish in the evening, under a warm lamp", () => {
  const person = new Person(lines, { seed: 31, speed: 420 }), day = person.frame.bind(person);
  person.frame = (t) => { const f = day(t); for (let i = 0; i < f.data.length; i += 4) { f.data[i] *= 0.76; f.data[i + 1] *= 0.68; f.data[i + 2] *= 0.54; } return f; };
  const { log, ended } = lesson(person, () => {}, 2);
  expect(log.filter((l) => !/^\d$/.test(l.text ?? "")).map((l) => l.what)).toEqual(["step", "step", "step", "step", "end"]);
  expect(ended).toEqual(["first", "first", "first", "first"]);
}, 90_000);
