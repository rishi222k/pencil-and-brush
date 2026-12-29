import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, test } from "vitest";
import { LettersSwitch } from "@/components/letters";
import { isWeb, placesIn } from "@/components/places";
import { LANGUAGES, type Lang } from "@/lib/languages";
import { cameFrom, nextTurn, type Turn } from "@/lib/turned";

test("a phone on its side has the small pictures beside the drawing, however tall its bars are, and an upright one never has", () => {
  for (const [w, h] of [[852, 393], [852, 330], [734, 340], [667, 375], [932, 430]]) expect(isWeb(w, h), `${w} by ${h}`).toBe(true);
  for (const [w, h] of [[393, 852], [360, 640], [390, 480], [768, 1024]]) expect(isWeb(w, h), `${w} by ${h}`).toBe(false);
});
test("on its side, the drawing and the camera's picture lie in the middle of the same place, and never on the small pictures", () => {
  const small = { x: 59, y: 12, w: 88, h: 66 }, stage = { x: 163, y: 12, w: 292, h: 360 };
  for (const ratio of [4 / 3, 16 / 9, 1, 3 / 4]) {
    const p = placesIn(stage, small, { ...small, y: 90 }, true, ratio), mid = (r: typeof stage) => [r.x + r.w / 2, r.y + r.h / 2];
    expect(mid(p.drawing)[0]).toBeCloseTo(mid(p.camera)[0]); expect(mid(p.drawing)[1]).toBeCloseTo(mid(p.camera)[1]); expect(p.camera.w / p.camera.h).toBeCloseTo(ratio);
    for (const r of [p.drawing, p.camera]) { expect(r.x).toBeGreaterThanOrEqual(stage.x); expect(r.x + r.w).toBeLessThanOrEqual(stage.x + stage.w); expect(r.y).toBeGreaterThanOrEqual(stage.y); expect(r.y + r.h).toBeLessThanOrEqual(stage.y + stage.h); }
  }
});

describe("turning the screen", () => {
  it("goes to one side, then the other, then back", () => { expect([nextTurn(0), nextTurn(90), nextTurn(-90)]).toEqual([90, -90, 0]); });
  const phone = { w: 390, h: 844 }, side = { w: 844, h: 390 }, back = (p: { x: number; y: number }, turn: Turn, f: { w: number; h: number }) => { const a = (turn * Math.PI) / 180, x = p.x - f.w / 2, y = p.y - f.h / 2; return [Math.round(195 + x * Math.cos(a) - y * Math.sin(a)), Math.round(422 + x * Math.sin(a) + y * Math.cos(a))]; };
  it("starts every part exactly where it was on the phone, whichever way it goes", () => {
    const r = { x: 20, y: 60, w: 112, h: 84 };
    for (const to of [90, -90] as Turn[]) { const p = cameFrom(r, { ...phone, turn: 0 }, { ...side, turn: to }); expect(back(p, to, side)).toEqual([76, 102]); expect(p.by).toBe(-to); }
    const over = cameFrom(r, { ...side, turn: 90 }, { ...side, turn: -90 }); expect(back(over, -90, side)).toEqual(back({ x: 76, y: 102 }, 90, side)); expect(Math.abs(over.by)).toBe(180);
  });
  it("starts inside the screen when the phone itself turned", () => { const p = cameFrom({ x: 0, y: 740, w: 390, h: 76 }, { ...phone, turn: 0 }, { ...side, turn: 0 }); expect(p.by).toBe(0); expect(p.x).toBeCloseTo(422); expect(p.y).toBeLessThan(390); });
});

test("the switch between letters is on the drawing in every language but English, and shows a letter of its own script", () => {
  const seen = (l: Lang) => renderToStaticMarkup(<LettersSwitch small lang={l} />), scripts = new Set<string>(); expect(seen("en-IN")).toBe("");
  for (const l of Object.keys(LANGUAGES) as Lang[]) { if (l === "en-IN") continue; const page = seen(l), own = page.match(/>([^<A-Za-z]+)</)![1]; expect(page).toContain(`aria-label="${LANGUAGES[l]} letters"`); expect(page).toContain("Abc"); scripts.add(own); expect(LANGUAGES[l].codePointAt(0)! >> 7, l).toBe(own.codePointAt(0)! >> 7); }
  expect(scripts.size).toBe(9); // Hindi and Marathi share one
});
