import sharp from "sharp";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { DRAWINGS, type Drawing } from "@/lib/lessons";
import { LIVE } from "@/live/books";
import { SPOTS } from "@/live/spots";
import { secondLook } from "@/server/second";
import { around, BARE, bare, emptiest } from "@/server/spots";

type Q = { criteria: Record<string, string> }; let asked: Record<string, Q>[] = [], empty: (text: string) => number | null = () => 0;
beforeEach(() => {
  process.env.SARVAM_API_KEY = "test"; asked = []; empty = () => 0;
  vi.stubGlobal("fetch", async (_: unknown, init: RequestInit) => {
    const { questions } = JSON.parse(String(init.body)) as { questions: Record<string, Q> }; asked.push(questions); let gone = false;
    const answers = Object.fromEntries(Object.entries(questions).map(([k, q]) => { const all = Object.entries(q.criteria).map(([x, text]) => { const p = empty(text); if (p === null) gone = true; return [x, 0.01 + (p ?? 0)] as const; }), sum = all.reduce((n, [, v]) => n + v, 0); return [k, { choice: "", probabilities: Object.fromEntries(all.map(([x, v]) => [x, v / sum])) }]; }));
    return gone ? new Response("{}", { status: 503 }) : Response.json({ answers });
  });
});
afterEach(() => { vi.unstubAllGlobals(); });
const url = async (svg: string) => "data:image/jpeg;base64," + (await sharp(Buffer.from(svg)).jpeg().toBuffer()).toString("base64"), lines = '<path d="M400 150H560V330H400ZM400 240H560M480 150V330"/>';
const picture = await url(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><rect width="600" height="600" fill="#fff"/><g fill="none" stroke="#333" stroke-width="4" transform="translate(-500 -100) scale(1.6)">${lines}</g></svg>`);
const photo = (arm = "") => url(`<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540"><rect width="960" height="540" fill="#7a5a3c"/><path d="M250 40L710 40L790 520L170 520Z" fill="#f6f4f0"/><g fill="none" stroke="#777" stroke-width="3">${lines}</g>${arm}</svg>`);
const hand = DRAWINGS.find((d) => d.id === "hand") as Drawing;

test("every place lies inside its drawing, belongs to a real step, and is spoken of in our own plain words", () => {
  for (const [name, { spots }] of Object.entries(SPOTS)) {
    const [id, step] = name.split("-"), d = DRAWINGS.find((x) => x.id === id); expect(d?.stages[+step - 1], name).toBeTruthy(); expect(LIVE[id].parts[+step - 1], name).toBeTruthy(); expect(spots.length).toBeGreaterThan(0);
    for (const { box: [l, t, r, b], has, lacks, tip } of spots) { expect(l < r && t < b && l >= 0 && t >= 0 && r <= 1 && b <= 1, `${name} ${tip}`).toBe(true); expect(has).not.toBe(lacks); expect(tip).toMatch(/^(Your|The) .+ is still .+\. .+\.$/); expect(tip.length).toBeLessThan(110); }
    expect(new Set(spots.map((s) => s.tip)).size).toBe(spots.length);
  }
});
test("finds the drawing's own box and leaves specks out", () => {
  const w = 320, h = 240, grey = new Uint8Array(w * h).fill(250); for (let x = 80; x < 240; x++) for (let k = 0; k < 4; k++) { grey[(60 + k) * w + x] = 60; grey[(180 + k) * w + x] = 60; } for (let y = 60; y < 184; y++) for (let k = 0; k < 4; k++) { grey[y * w + 80 + k] = 60; grey[y * w + 236 + k] = 60; }
  for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) grey[(10 + k) * w + 300 + j] = 40; expect(around(grey, w, h, 200)).toEqual([80, 56, 240, 184]); expect(around(new Uint8Array(w * h).fill(250), w, h, 200)).toBeNull();
});
test("a thumb without grey is named, although everything else is shaded", async () => {
  empty = (t) => (/the thumb/.test(t) ? (/only an outline/.test(t) ? 1 : 0) : /only an outline|covers the whole palm/.test(t) ? 0 : 1);
  const { slip, fine } = await secondLook({ drawing: hand, step: 4, seen: picture, paper: await photo() }); expect(slip?.tip).toBe(SPOTS["hand-5"].spots[0].tip); expect(slip?.about).toBe("shading"); expect(fine).toBe(false);
});
test("a page with every part shaded is fine, and one that could not be looked at closely needs another photo", async () => {
  empty = (t) => (/only an outline|covers the whole palm/.test(t) ? 0 : 1); expect(await secondLook({ drawing: hand, step: 4, seen: picture, paper: await photo() })).toEqual({ slip: null, fine: true });
  empty = (t) => (/longest finger/.test(t) ? null : /only an outline|covers the whole palm/.test(t) ? 0 : 1); expect(await secondLook({ drawing: hand, step: 4, seen: picture, paper: await photo() })).toEqual({ slip: null, fine: false });
  empty = (t) => (/only an outline|covers the whole palm/.test(t) ? 0 : 1); expect(await secondLook({ drawing: hand, step: 4, seen: picture, paper: await photo('<path d="M960 540L960 260L520 170L470 230L560 420Z" fill="#b4784e"/>') })).toEqual({ slip: null, fine: false });
});
test("a guess is never a reason to speak, and steps without such places ask nothing", async () => {
  expect(emptiest("hand-5", [BARE - 0.01, 0.5, null, 0.1, 0.1])).toBeNull(); expect(emptiest("hand-5", [0.1, 0.97, 0.9, null, 0.1])?.tip).toBe(SPOTS["hand-5"].spots[1].tip); expect(emptiest("hand-5", null)).toBeNull();
  expect(await bare({ seen: picture, drawing: hand, step: 0 }, Promise.resolve(picture), 1000)).toBeNull(); expect(asked).toHaveLength(0);
});
