import { existsSync, readdirSync, readFileSync } from "node:fs";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { drawing, DRAWINGS, type Drawing } from "@/lib/lessons";
import { DIFFICULTIES, finish, fresh, inside, pick, read, streak } from "@/lib/progress";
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
  it("starts from the difficulty they chose, then offers the other sketches, and the warm-ups last", () => {
    const order = (difficulty: (typeof DIFFICULTIES)[number]) => { let p = { ...fresh(), difficulty }; return DRAWINGS.map((_, i) => { const d = pick(p); p = finish(p, d, day(i + 1)) as typeof p; return d.id; }); };
    expect(order("easy").slice(0, 5)).toEqual(["lines", "shades", "box", "ball", "pear"]); expect(order("medium").slice(0, 4)).toEqual(["feather", "shell", "pear", "eye"]); expect(order("hard").slice(0, 2)).toEqual(["eye", "pear"]); expect(order("hard").at(-1)).toBe("ball");
    for (const k of DIFFICULTIES) expect(inside(k).some((d) => d.kind === k), k).toBe(true); expect(DIFFICULTIES.flatMap(inside)).toEqual(DRAWINGS);
  });
  it("remembers the difficulty and the pencils they chose, and drops anything it doesn't know", () => {
    const kept = (o: object) => read(JSON.stringify({ ...fresh(), ...o })); expect(kept({ difficulty: "hard", pencils: ["4b", "hb"] })).toEqual({ ...fresh(), difficulty: "hard", pencils: ["hb", "4b"] });
    expect(kept({ difficulty: "expert", pencils: ["crayon"] })).toEqual(fresh()); expect(kept({ difficulty: 2, pencils: "hb" })).toEqual(fresh());
    expect(finish({ ...fresh(), difficulty: "medium", pencils: ["hb"] }, shell, day(25))).toMatchObject({ difficulty: "medium", pencils: ["hb"] });
  });
  it("still opens for someone who used the app when it had ratings and levels", () => {
    const kept = JSON.stringify({ rating: 443, start: 1, done: { fish: { at: 5, first: 3 }, shell: { at: 7, first: 2 } }, last: "fish", days: ["2026-12-25"] });
    expect(read(kept)).toEqual({ done: { fish: { at: 5 }, shell: { at: 7 } }, days: ["2026-12-25"] }); expect(pick(read(kept)!)).toBe(DRAWINGS[0]);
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
    expect(DRAWINGS.map((d) => d.id)).toEqual(["lines", "shades", "box", "ball", "pear", "feather", "shell", "eye"]);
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
  it("come warm-ups first, then from easy to hard, and each says what it is for", () => {
    expect([...new Set(DRAWINGS.map((d) => d.kind))]).toEqual(["basics", ...DIFFICULTIES]); expect(DRAWINGS.map((d) => d.kind)).toEqual(["basics", ...DIFFICULTIES].flatMap((k) => DRAWINGS.filter((d) => d.kind === k).map(() => k))); for (const d of DRAWINGS) { expect(d.skill, d.id).toBeTruthy(); expect(d.learn, d.id).toBeTruthy(); }
  });
  it("say how dark to go on every step that is shaded, and only there", () => {
    for (const d of DRAWINGS) for (const s of d.stages) { const t = s.how!.tone; if (s.tidy && !t) expect(s.compare, d.id).not.toMatch(/shad(ing|ow)|grey|dark/); if (t) { expect(t[0]).toBeGreaterThanOrEqual(1); expect(t[1]).toBeLessThanOrEqual(4); expect(t[0]).toBeLessThanOrEqual(t[1]); } }
  });
  it("shows no score anywhere on the screens", () => {
    for (const f of readdirSync("src/components").filter((x) => x.endsWith(".tsx"))) expect(readFileSync("src/components/" + f, "utf8"), f).not.toMatch(/rating|first try|\b\d+ points?\b|score|delta|\blevel \d/i);
  });
});
