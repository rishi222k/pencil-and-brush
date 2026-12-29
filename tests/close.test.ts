import sharp from "sharp";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { DRAWINGS } from "@/lib/lessons";
import { CLOSE, PAIRS } from "@/live/pairs";
import { closeUp, secondLook } from "@/server/second";

/** White paper on a brown table, with a small drawing on it and, if we want, an arm across. */
const photo = async (arm = "") => "data:image/jpeg;base64," + (await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540"><rect width="960" height="540" fill="#7a5a3c"/><path d="M250 40L710 40L790 520L170 520Z" fill="#f6f4f0"/><g fill="none" stroke="#777" stroke-width="3"><rect x="420" y="230" width="90" height="100"/><path d="M425 230V150H445V230M450 230V130H470V230M475 230V145H495V230M500 230V170H512V230"/></g>${arm}</svg>`)).jpeg().toBuffer()).toString("base64");
type Q = { criteria: Record<string, string> }; let asked: Record<string, Q>[] = [], fits: (text: string) => number = () => 0;
beforeEach(() => {
  asked = []; vi.stubEnv("SARVAM_API_KEY", "k"); vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubGlobal("fetch", async (_: string, o: { body: string }) => {
    const { questions } = JSON.parse(o.body) as { questions: Record<string, Q> }; asked.push(questions);
    const answers = Object.fromEntries(Object.entries(questions).map(([k, q]) => { const e = Object.entries(q.criteria).map(([x, text]) => [x, 0.01 + fits(text)] as const), all = e.reduce((n, [, v]) => n + v, 0); return [k, { choice: "", probabilities: Object.fromEntries(e.map(([x, v]) => [x, v / all])) }]; }));
    return new Response(JSON.stringify({ answers }), { headers: { "Content-Type": "application/json" } });
  });
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });
const hand = DRAWINGS.find((d) => d.id === "hand")!, look = async (step: number, paper?: string) => secondLook({ seen: await photo(), paper: paper ?? (await photo()), drawing: hand, step });
const fine = /long as|wide|different lengths|none|same four/;
test("a tied comparison or an unavailable close-up is not independent confirmation", async () => {
  expect((await look(2)).fine).toBe(false);
  fits = t => /different lengths|none|same four/.test(t) ? 1 : 0;
  const blocked = await photo('<path d="M960 540L960 260L520 170L470 230L560 420Z" fill="#8a5a3a"/>');
  expect((await look(1, blocked)).fine).toBe(false);
});
test("a missing finger keeps the step open, and any other slip is only mentioned", async () => {
  fits = t => (t === "the little finger, at the right" ? 1 : fine.test(t) ? 0.2 : 0);
  const little = await look(1); expect(little.slip?.tip).toContain("Add the little one"); expect(little.missing).toBe(true);
  fits = t => (/pinched or bent|squeezed|the third finger/.test(t) ? 1 : /none, all four|same four/.test(t) ? 1 : 0);
  const bent = await look(1); expect(bent.slip?.about).toBe("shape"); expect(bent.missing).toBeUndefined();
});

test("a missing mouth does not tell the learner to redraw the nose", async () => {
  const drawing = DRAWINGS.find(d => d.id === "heads")!;
  fits = t => /has no nose or no mouth|^the mouth$/.test(t) ? 1 : 0;
  const result = await secondLook({ drawing, step: 3, seen: await photo(), paper: await photo() });
  expect(result.slip?.tip).toBe(CLOSE["heads-4"][0].say.mouth.tip);
});
test("a crooked finger is named, and so is one that is missing", async () => {
  fits = (t) => (/different lengths|same four|none, all four/.test(t) || /pinched or bent|bent like a hook|third finger/.test(t) ? 1 : 0);
  expect((await look(1)).slip?.tip).toBe(CLOSE["hand-2"][0].say.third.tip); expect(asked).toHaveLength(3);
  fits = (t) => (/different lengths|is a tube|all of them are tubes|is missing on their page|little finger/.test(t) ? 1 : 0);
  expect((await look(1)).slip?.tip).toBe(CLOSE["hand-2"][1].say.little.tip);
});
test("if it can't say which one, the tip names none. A page that is fine gets no tip", async () => {
  fits = (t) => (/different lengths|same four|none, all|pinched or bent|bent like a hook/.test(t) ? 1 : 0); expect((await look(1)).slip?.tip).toBe(CLOSE["hand-2"][0].say.any.tip);
  fits = (t) => (fine.test(t) ? 1 : 0); expect(await look(1)).toEqual({ slip: null, fine: true });
});
test("what the first pair finds comes first, and other steps ask nothing more", async () => {
  fits = (t) => (/like a fence|pinched or bent|bent like a hook/.test(t) ? 1 : 0); expect((await look(1)).slip?.tip).toBe(PAIRS["hand-2"].tip);
  asked = []; await look(2); expect(asked).toHaveLength(1);
});
test("with a hand over the drawing nothing close up is asked", async () => {
  expect(await closeUp(await photo())).toMatch(/^data:image/);
  const arm = '<path d="M960 540L960 260L520 170L470 230L560 420Z" fill="#8a5a3a"/>'; expect(await closeUp(await photo(arm))).toBeNull();
});
test("every tip is short enough to say, and kind", () => {
  for (const [step, all] of Object.entries(CLOSE)) { expect(PAIRS[step]).toBeTruthy(); for (const c of all) for (const { tip, claim } of Object.values(c.say)) { expect(tip.split(" ").length, tip).toBeLessThanOrEqual(22); expect(tip).not.toMatch(/\b(too|wrong|image|mistake|bad)\b|\u2014/); expect(claim.length).toBeLessThan(200); } }
});
