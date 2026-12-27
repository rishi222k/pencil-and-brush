// Pretend pencil on pretend paper, made from our own lesson pictures, for lab/notice.ts and lab/grid.ts.
import sharp from "sharp";
import { clearer } from "../src/lib/camera.ts";
import { DRAWINGS } from "../src/lib/lessons.ts";
export const N = 640, svg = (s: string) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${N}" height="${N}">${s}</svg>`);
export const white = () => sharp({ create: { width: N, height: N, channels: 3, background: "#fff" } });
/** One step from the lesson's own strip. Row 1 has only its new lines. */
export const cell = async (id: string, step: number, row = 0) => sharp(await sharp(`public/lessons/${id}.webp`).extract({ left: step * 560, top: row * 560, width: 560, height: 560 }).flatten({ background: "#fff" }).toBuffer()).resize(N, N).png().toBuffer();
export const reference = async (id: string, step: number) => { const d = DRAWINGS.find((x) => x.id === id)!, all = await cell(id, step); if (!step || d.stages[step].tidy) return all;
  const pale = await sharp(all).linear(0.3, 178).png().toBuffer(); return sharp(pale).composite([{ input: await cell(id, step, 1), blend: "multiply" }]).png().toBuffer(); };
/** Puts a drawing on a sheet under a lamp. `ink`: how hard they pressed. */
export const photo = async (art: Buffer, ink = 1.7, turn = -4) => {
  const page = await sharp(art).greyscale().linear(ink, 255 - 255 * ink).toColourspace("srgb").png().toBuffer();
  const sheet = await sharp({ create: { width: 900, height: 700, channels: 3, background: "#fff" } }).composite([{ input: page, left: 130, top: 30 }]).png().toBuffer();
  const turned = await sharp(sheet).rotate(turn, { background: "#5b4636" }).png().toBuffer(), tilted = await sharp(turned).resize(1280, 800, { fit: "contain", background: "#5b4636" }).png().toBuffer();
  const lamp = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800"><defs><radialGradient id="g" cx="0.3" cy="0.2" r="1"><stop offset="0" stop-color="#f4ece2"/><stop offset="1" stop-color="#b9ada0"/></radialGradient></defs><rect width="1280" height="800" fill="url(#g)"/></svg>`);
  const lit = await sharp(tilted).composite([{ input: lamp, blend: "multiply" }]).png().toBuffer(); // sharp resizes before it composites, so this is two steps
  return sharp(lit).blur(0.7).resize(960).jpeg({ quality: 85 }).toBuffer();
};
/** What the app does to every photo before it is compared. */
export const asSent = async (paper: Buffer) => {
  const { data, info } = await sharp(paper).removeAlpha().raw().toBuffer({ resolveWithObject: true }); clearer(data, info.channels);
  return sharp(data, { raw: info }).jpeg({ quality: 85 }).toBuffer();
};
export const draw = (s: string, w = 2.5, grey = "#8a8a8a") => async () => white().composite([{ input: svg(`<g fill="none" stroke="${grey}" stroke-width="${w}" stroke-linecap="round">${s}</g>`) }]).png().toBuffer();
export const O = (x: number, y: number, a: number, b = a) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}"/><ellipse cx="${x + 2}" cy="${y - 1}" rx="${a + 2}" ry="${b - 2}" opacity=".6"/>`;
export const flip = (id: string, s: number) => async () => sharp(await cell(id, s)).flop().png().toBuffer();
/** The same page with one part drawn at another size, around its own middle. */
export const resized = (id: string, step: number, [x0, y0, x1, y1]: [number, number, number, number], by: number) => async () => {
  const all = await cell(id, step), r = { left: Math.round(x0 * N), top: Math.round(y0 * N), width: Math.round((x1 - x0) * N), height: Math.round((y1 - y0) * N) };
  if (by === 1) return all;
  const w = Math.round(r.width * by), h = Math.round(r.height * by), part = await sharp(await sharp(all).extract(r).png().toBuffer()).resize(w, h).png().toBuffer();
  const left = Math.max(0, Math.min(N - w, Math.round(r.left + (r.width - w) / 2))), top = Math.max(0, Math.min(N - h, Math.round(r.top + (r.height - h) / 2)));
  const gone = await sharp(all).composite([{ input: { create: { width: r.width, height: r.height, channels: 3, background: "#fff" } }, left: r.left, top: r.top }]).png().toBuffer();
  return white().composite([{ input: gone, blend: "multiply" }, { input: part, left, top, blend: "multiply" }]).png().toBuffer();
};
