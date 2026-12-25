import type { Drawing } from "./lessons";

export const stripOf = (d: Drawing) => `/lessons/${d.id}.webp`;
/** Earlier lines are drawn this faintly, so the new ones stand out. The screen and the models see the same thing. */
export const FAINT = 0.3;
const strips = new Map<string, Promise<HTMLImageElement>>();

/** The picture of one step on paper, as the models see it. */
export async function stepPicture(d: Drawing, step: number) {
  const src = stripOf(d); let strip = strips.get(src);
  if (!strip) { const im = new Image(); im.src = src; strip = im.decode().then(() => im); strip.catch(() => strips.delete(src)); strips.set(src, strip); }
  const im = await strip, cell = im.naturalHeight / 2, c = Object.assign(document.createElement("canvas"), { width: 640, height: 640 }), x = c.getContext("2d")!;
  x.fillStyle = "#f7eedb"; x.fillRect(0, 0, 640, 640);
  const put = (row: number, alpha: number) => { x.globalAlpha = alpha; x.drawImage(im, step * cell, row * cell, cell, cell, 0, 0, 640, 640); };
  if (step === 0 || d.stages[step].tidy) put(0, 1); else { put(0, FAINT); put(1, 1); }
  return { canvas: c, image: c.toDataURL("image/jpeg", 0.85) };
}
