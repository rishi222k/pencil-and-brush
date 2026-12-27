import { existsSync, readdirSync, readFileSync } from "node:fs";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { drawing, DRAWINGS, LEVELS, type Drawing } from "@/lib/lessons";
import { finish, fresh, pick, read, streak } from "@/lib/progress";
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
    expect(DRAWINGS.map((d) => d.id)).toEqual(["pear", "feather", "shell", "eye"]);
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
  it("follow one path: they come in the order of the levels, and every level has a drawing", () => {
    const at = DRAWINGS.map((d) => d.level); expect(at).toEqual([...at].sort((a, b) => a - b)); expect([...new Set(at)]).toEqual(LEVELS.map((_, i) => i));
  });
  it("shows no score anywhere on the screens", () => {
    for (const f of readdirSync("src/components").filter((x) => x.endsWith(".tsx"))) expect(readFileSync("src/components/" + f, "utf8"), f).not.toMatch(/rating|first try|\b\d+ points?\b|score|delta|LEVELS/i);
  });
});
