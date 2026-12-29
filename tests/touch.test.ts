import { describe, expect, it } from "vitest";
import { begin, decide, RULES, type Act, type Fact, type Mind } from "../src/live/decide.ts";
import { touching } from "../src/server/touch.ts";

const W = 640, H = 480;
type Colour = [number, number, number];
/** A page on a dark table with a box drawn on it. */
function page(light: Colour = [235, 232, 226], table: Colour = [38, 37, 40]) {
  const d = new Uint8Array(W * H * 3), put = (x: number, y: number, c: Colour) => { if (x >= 0 && y >= 0 && x < W && y < H) d.set(c, (y * W + x) * 3); }, fill = (l: number, t: number, r: number, b: number, c: Colour) => { for (let y = t; y < b; y++) for (let x = l; x < r; x++) put(x, y, c); };
  fill(0, 0, W, H, table); fill(60, 30, 580, 480, light); const pencil = light.map((v) => v * 0.55) as Colour;
  for (const [l, t, r, b] of [[220, 150, 380, 153], [220, 300, 380, 303], [220, 150, 223, 303], [380, 150, 383, 303], [300, 150, 303, 303]]) fill(l, t, r, b, pencil);
  return { d, fill };
}
const SKIN: Colour[] = [[222, 170, 140], [180, 120, 84], [120, 74, 50], [74, 46, 33]];

describe("a hand at the drawing, measured from the photo", () => {
  it("sees one that touches the drawing, whatever the colour of the skin", () => { for (const skin of SKIN) { const p = page(); p.fill(385, 200, 560, 420, skin); expect(touching(p.d, W, H), String(skin)).toBe("at"); } });
  it("sees one close beside it", () => { const p = page(); p.fill(435, 200, 580, 420, SKIN[1]); expect(touching(p.d, W, H)).toBe("near"); });
  it("doesn't mind one that only holds the edge of the page", () => { const p = page(); p.fill(60, 400, 110, 480, SKIN[1]); expect(touching(p.d, W, H)).toBe("none"); });
  it("knows a free page, in warm lamplight and on a wooden table too", () => {
    expect(touching(page().d, W, H)).toBe("none"); expect(touching(page([240, 205, 150]).d, W, H)).toBe("none"); expect(touching(page([235, 232, 226], [150, 95, 52]).d, W, H)).toBe("none");
  });
  it("sees one in warm lamplight", () => { const p = page([240, 205, 150]); p.fill(385, 200, 560, 420, [190, 108, 52]); expect(touching(p.d, W, H)).toBe("at"); });
  it("takes dark shading and a shadow for what they are", () => { const p = page(); p.fill(305, 155, 379, 299, [70, 70, 72]); p.fill(384, 250, 470, 330, [120, 118, 116]); expect(touching(p.d, W, H)).toBe("none"); });
  it("sees one on the page when the drawing can't be seen at all", () => { const p = page(); p.fill(60, 30, 580, 480, [235, 232, 226]); p.fill(200, 140, 420, 480, SKIN[1]); expect(touching(p.d, W, H)).toBe("near"); });
  it("says nothing without a drawing or without paper", () => { const p = page(); p.fill(60, 30, 580, 480, [235, 232, 226]); expect(touching(p.d, W, H)).toBeNull(); expect(touching(new Uint8Array(W * H * 3).fill(20), W, H)).toBeNull(); });
});

/** One step. The hand stops at 5 s, and every photo looks finished. When is it called done? */
function told(more: Partial<Extract<Fact, { t: "looked" }>>, from = 5000) {
  let [m, acts]: [Mind, Act[]] = begin(3, 0, { sees: true }), at = 0, looks = 0; const soon: [number, Fact][] = [[1000, { t: "hand", moving: true }], [from, { t: "hand", moving: false }], [from, { t: "changed" }]];
  const carry = (list: Act[], t: number) => { for (const a of list) { if (a.do === "look") { looks += t >= from ? 1 : 0; soon.push([t + 900, { t: "looked", id: a.id, view: "clear", there: t >= from, done: t >= from ? 1 : 0.4, off: null, need: null, note: "The box is there.", ...(t >= from && more) }]); } if (a.do === "play") soon.push([t + 800, { t: "said", id: a.id }]); if (a.do === "tell" && !at) { at = t; } } };
  carry(acts, 0); for (let t = 50; t < 30_000 && !at; t += 50) { for (const x of soon.filter((x) => x[0] <= t)) { soon.splice(soon.indexOf(x), 1); [m, acts] = decide(m, x[1], t); carry(acts, t); } [m, acts] = decide(m, { t: "tick" }, t); carry(acts, t); }
  return { after: at - from, looks };
}
describe("one photo is enough, unless a hand is close", () => {
  it("takes a second photo while the hand has only just stopped beside the drawing", () => {
    const free = told({ sure: true }), close = told({ sure: true, near: true }), over = told({ hand: true });
    expect(free.looks).toBe(1); expect(close.looks).toBe(2); expect(close.after - free.after).toBeLessThan(3000); expect(over.after).toBeGreaterThanOrEqual(RULES.resting);
  });
});
