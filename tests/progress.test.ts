import { existsSync, readdirSync, readFileSync } from "node:fs";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { toDraw, CATEGORIES, DIFFICULTIES, drawing, DRAWINGS, type Drawing } from "@/lib/lessons";
import { finish, fresh, goingOn, pick, read, stepIn, streak } from "@/lib/progress";
import { stripOf } from "@/lib/picture";
import { LIVE } from "@/live/books";
import { stepOf } from "@/server/lesson";

const shell = drawing("shell")!, day = (n: number) => new Date(2026, 11, n, 9);

describe("what you have drawn", () => {
  it("keeps when each drawing was finished, and nothing that could be a mark", () => {
    const p = finish(finish(fresh(), shell, day(24)), shell, day(25));
    expect(p).toEqual({ done: { shell: { at: day(25).getTime() } }, days: ["2026-12-25", "2026-12-24"] });
    expect(finish(p, shell, day(25)).days).toHaveLength(2);
  });
  it("offers what you have not drawn yet, then the one from longest ago", () => {
    expect(pick(fresh())).toBe(DRAWINGS[0]);
    let p = fresh(); DRAWINGS.forEach((d: Drawing, i) => { expect(pick(p)).toBe(d); p = finish(p, d, day(i + 1)); });
    expect(pick(p)).toBe(DRAWINGS[0]);
  });
  it("carries on from wherever they began, then goes back for what they skipped", () => {
    const from = (...ids: string[]) => { let p = fresh(); ids.forEach((id, i) => { p = finish(p, drawing(id)!, day(i + 1)); }); return pick(p).id; };
    expect(from("box")).toBe("ball"); expect(from("box", "ball")).toBe("heads"); expect(from("heads", "hand", "body")).toBe("pear"); expect(from("pear")).toBe("feather"); expect(from("eye")).toBe("pear"); expect(from("pear", "feather", "shell", "eye")).toBe("lines");
  });
  it("remembers the pencils they have, and drops anything it doesn't know", () => {
    const kept = (o: object) => read(JSON.stringify({ ...fresh(), ...o })); expect(kept({ pencils: ["4b", "hb"] })).toEqual({ ...fresh(), pencils: ["hb", "4b"] });
    expect(kept({ pencils: ["crayon"] })).toEqual(fresh()); expect(kept({ pencils: "hb" })).toEqual(fresh()); expect(kept({ difficulty: "hard" })).toEqual(fresh());
    expect(finish({ ...fresh(), pencils: ["hb"] }, shell, day(25))).toMatchObject({ pencils: ["hb"] });
  });
  it("still opens for someone who used the app when it had ratings and levels", () => {
    const kept = JSON.stringify({ rating: 443, start: 1, done: { fish: { at: 5, first: 3 }, shell: { at: 7, first: 2 } }, last: "fish", days: ["2026-12-25"] });
    expect(read(kept)).toEqual({ done: { fish: { at: 5 }, shell: { at: 7 } }, days: ["2026-12-25"] }); expect(pick(read(kept)!)).toBe(drawing("eye"));
    for (const bad of [null, "", "7", "null", "{", "[]", '{"done":null,"days":[]}', '{"done":{}}']) expect(read(bad), String(bad)).toBeNull();
    expect(read('{"done":{"shell":null,"fish":7},"days":[]}')).toEqual(fresh());
  });
  it("counts days in a row and forgives a day that isn't over", () => {
    expect(streak(["2026-12-24", "2026-12-23"], day(25))).toBe(2);
    expect(streak(["2026-12-25", "2026-12-24"], day(25))).toBe(2);
    expect(streak(["2026-12-22"], day(25))).toBe(0);
  });
});

describe("drawings", () => {
  it("are only our own: the 1913 book, the mug and the practice lessons are gone, pictures too", () => {
    expect(DRAWINGS.map((d) => d.id)).toEqual(["lines", "shapes", "perspective", "shades", "box", "ball", "heads", "hand", "body", "pear", "feather", "shell", "eye"]);
    expect(readdirSync("public/lessons").sort()).toEqual(["large", ...DRAWINGS.flatMap((d) => [d.id + "-close.webp", d.id + ".webp"])].sort());
    expect(readdirSync("public/lessons/large").sort()).toEqual(DRAWINGS.flatMap((d) => d.stages.map((_, i) => `${d.id}-${i + 1}.webp`)).sort()); expect(readdirSync("public/guides").sort()).toEqual(DRAWINGS.map((d) => d.id + ".json").sort()); expect(existsSync("public/lines")).toBe(false);
    for (const id of ["fish", "owl", "mug", "kana"]) { expect(drawing(id)).toBeUndefined(); expect(() => stepOf({ lesson: id, step: 0 })).toThrow(); }
  });
  it.each(DRAWINGS)("$title has a picture and short words for every step, and can run live", async (d) => {
    const { width, height } = await sharp("public" + stripOf(d)).metadata(); expect([width, height]).toEqual([560 * d.stages.length, 1120]);
    const close = await sharp(`public/lessons/${d.id}-close.webp`).metadata(); expect(close.width).toBe(close.height! * d.stages.length);
    d.stages.forEach((s, i) => { expect(s.say.length, s.say).toBeLessThanOrEqual(130); expect(s.compare).toBeTruthy(); expect(s.how).toBeTruthy(); expect(stepOf({ lesson: d.id, step: i })).toEqual({ drawing: d, stage: s }); });
    expect(() => stepOf({ lesson: d.id, step: d.stages.length })).toThrow(); expect(LIVE[d.id]).toBeTruthy();
  });
  it("say when to rub out the first light shapes, before anything is shaded over them, and a look never waits for it", () => {
    const steps = DRAWINGS.flatMap((d) => d.stages.map((s, i) => ({ at: `${d.id} ${i + 1}`, say: s.say })));
    expect(steps.filter((s) => /Rub out/.test(s.say)).map((s) => s.at)).toEqual(["box 2", "ball 2", "hand 5", "body 5", "pear 3", "feather 3", "shell 3", "eye 3"]);
    for (const s of steps) { const left = toDraw(s.say); expect(left).not.toMatch(/rub out/i); if (!/Rub out/.test(s.say)) expect(left).toBe(s.say); }
    expect(toDraw(drawing("hand")!.stages[4].say)).toBe("Last step. Draw the creases and the big palm lines. Then shade the right side with quick strokes.");
  });
  it("are all in the catalog, grouped by category, from easy to hard, and each says what it is for", () => {
    expect(CATEGORIES.flatMap((c) => DRAWINGS.filter((d) => d.category === c.id))).toEqual(DRAWINGS);
    for (const c of CATEGORIES) { const hard = DRAWINGS.filter((d) => d.category === c.id).map((d) => DIFFICULTIES.indexOf(d.difficulty)); expect(hard.length, c.id).toBeGreaterThan(0); expect(hard, c.id).toEqual([...hard].sort()); }
    for (const d of DRAWINGS) { expect(d.skill, d.id).toBeTruthy(); expect(d.learn, d.id).toBeTruthy(); }
  });
  it("say how dark to go on every step that is shaded, and only there", () => {
    for (const d of DRAWINGS) for (const s of d.stages) { const t = s.how!.tone; if (s.tidy && !t) expect(s.compare, d.id).not.toMatch(/shad(ing|ow)|grey|dark/); if (t) { expect(t[0]).toBeGreaterThanOrEqual(1); expect(t[1]).toBeLessThanOrEqual(4); expect(t[0]).toBeLessThanOrEqual(t[1]); } }
  });
  it("shows no score anywhere on the screens", () => {
    for (const f of readdirSync("src/components").filter((x) => x.endsWith(".tsx"))) expect(readFileSync("src/components/" + f, "utf8"), f).not.toMatch(/rating|first try|\b\d+ points?\b|score|delta|\blevel \d/i);
  });
});

it("the choices from the set-up screen are still there on the next visit, and odd ones are left behind", () => {
  const kept = JSON.stringify({ ...fresh(), lang: "ta-IN", ways: { own: true, camera: "user", coaching: "quiet", mic: false } });
  expect(read(kept)?.ways).toEqual({ own: true, camera: "user", coaching: "quiet", mic: false });
  expect(read(JSON.stringify({ ...fresh(), ways: { own: "yes", camera: "drone", coaching: 3 } }))?.ways).toBeUndefined();
  expect(read(JSON.stringify(fresh()))?.ways).toBeUndefined();
});

it("offers to carry on with a drawing they were in the middle of, for two days, and never after it is finished", () => {
  const now = Date.now(), pear = drawing("pear")!, p = { ...fresh(), open: { id: "pear", step: 2, at: now - 1000 } };
  expect(goingOn(read(JSON.stringify(p))!, now)).toEqual({ drawing: pear, step: 2 });
  expect(goingOn({ ...p, open: { ...p.open, step: 0 } }, now)).toBeNull();
  expect(goingOn({ ...p, open: { ...p.open, at: now - 3 * 86_400_000 } }, now)).toBeNull();
  expect(goingOn({ ...p, open: { ...p.open, id: "gone" } }, now)).toBeNull();
  expect(goingOn(finish(p, pear), now)).toBeNull();
});
it("picking the drawing they are in the middle of goes on from its step, and any other begins at its first", () => {
  const now = Date.now(), pear = drawing("pear")!, p = { ...fresh(), open: { id: "pear", step: 2, at: now - 1000 } };
  expect(stepIn(p, pear, now)).toBe(2); expect(stepIn(p, shell, now)).toBe(0); expect(stepIn(fresh(), pear, now)).toBe(0);
  expect(stepIn({ ...p, open: { ...p.open, at: now - 3 * 86_400_000 } }, pear, now)).toBe(0); // a week later that page is gone
  expect(stepIn(finish(p, pear), pear, now)).toBe(0); // finished, so it starts from the beginning
});
