import sharp from "sharp";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { DRAWINGS, type Drawing } from "@/lib/lessons";
import { SPOTS } from "@/live/spots";
import { closeUp, secondLook } from "@/server/second";

type Q = { criteria: Record<string, string> }; let asked = 0, bare: number[] = [];
/** Clef, asked about one place after the other. `bare` says for each cut-out in turn how sure it is that nothing is there. */
beforeEach(() => {
  process.env.SARVAM_API_KEY = "test"; asked = 0; bare = [];
  vi.stubGlobal("fetch", async (_: unknown, init: RequestInit) => {
    const { questions } = JSON.parse(String(init.body)) as { questions: Record<string, Q> }, place = Object.values(questions).some((q) => Object.values(q.criteria).some((t) => /not drawn yet$/.test(t))), p = place ? (bare[asked++] ?? 0) : 0;
    return Response.json({ answers: Object.fromEntries(Object.entries(questions).map(([k, q]) => { const all = Object.entries(q.criteria).map(([x, t]) => [x, place ? (/not drawn yet$/.test(t) ? p : 1 - p) : 1 / Object.keys(q.criteria).length] as const); return [k, { choice: "", probabilities: Object.fromEntries(all) }]; })) });
  });
});
afterEach(() => { vi.unstubAllGlobals(); });
const heads = DRAWINGS.find((d) => d.id === "heads") as Drawing, circles = [[330, 160, 42], [560, 150, 42], [440, 330, 68]];
const page = async (of = circles) => "data:image/jpeg;base64," + (await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540"><rect width="960" height="540" fill="#7a5a3c"/><path d="M210 30L710 30L790 520L150 520Z" fill="#f6f4f0"/><g fill="none" stroke="#777" stroke-width="3">${of.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/><path d="M${x - r} ${y}H${x + r}M${x} ${y - r}V${y + r}"/>`).join("")}</g></svg>`)).jpeg().toBuffer()).toString("base64");
const picture = "data:image/png;base64," + (await sharp({ create: { width: 560, height: 560, channels: 3, background: "#fff" } }).composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="560" height="560"><g fill="none" stroke="#333" stroke-width="4">${[[110, 130, 80], [430, 120, 80], [270, 400, 130]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/><path d="M${x - r} ${y}H${x + r}M${x} ${y - r}V${y + r}"/>`).join("")}</g></svg>`) }]).png().toBuffer()).toString("base64");
const look = (paper: string, step = 3) => secondLook({ drawing: heads, step, seen: picture, paper });
const size = async (image: string | null) => { const m = await sharp(Buffer.from(image!.slice(image!.indexOf(",") + 1), "base64")).metadata(); return m.width! / m.height!; };

test("one face without a nose keeps the step open, and it is named", async () => {
  bare = [0, 0.8, 0, 0.8]; const r = await look(await page()); expect(r).toMatchObject({ missing: true, fine: false }); expect(r.slip?.tip).toBe(SPOTS["heads-4"].spots[1].tip); expect(r.slip?.about).toBe("unfinished");
});
test("a face that sits a little elsewhere is looked for further out before it counts as missing", async () => {
  bare = [0, 0.8, 0, 0.1]; const r = await look(await page()); expect(r.missing).toBeUndefined(); expect(asked).toBe(4);
});
test("two unfinished faces are named together, because it is said once", async () => {
  bare = [0.8, 0, 0.9, 0.8, 0.9]; const r = await look(await page()); expect(r.slip?.tip).toMatch(/^The head at the top left and the big head at the bottom are still not finished\./); expect(r.missing).toBe(true);
});
test("three finished faces are three questions and no remark", async () => { const r = await look(await page()); expect(r.missing).toBeUndefined(); expect(asked).toBe(3); });
test("a head that faded from the photo is never called missing", async () => {
  bare = [1, 1, 1, 1, 1, 1]; const r = await look(await page([circles[2]])); expect(r.missing).toBeUndefined();
});
test("the close-up holds all three heads only for the step that asks for it", async () => {
  const paper = await page(); expect(await size(await closeUp(paper, true))).not.toBeCloseTo(await size(await closeUp(paper)), 1); asked = 0; bare = [1, 1, 1]; expect((await look(paper, 1)).missing).toBeUndefined(); expect(asked).toBe(0);
});
