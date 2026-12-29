import type { Drawing } from "@/lib/lessons";
import { SPOTS } from "../live/spots";
import { seal, type Remark } from "./notice";
import { compared } from "./sarvam";

/** How sure Clef has to be that a place is still empty. On photos of real pages empty places gave 0.94 to 0.98, and shaded ones up to 0.80. */
export const BARE = 0.88;
const C = 8;
type Box = [number, number, number, number];
/** The box around all the lines, without specks. Pure, so it can be tested. */
export function around(grey: Uint8Array, w: number, h: number, than: number): Box | null {
  const cols = Math.floor(w / C), rows = Math.floor(h / C), on = new Uint8Array(cols * rows), seen = new Uint8Array(cols * rows), keep: number[] = [];
  for (let i = 0; i < on.length; i++) { let n = 0; for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) if (grey[(((i / cols) | 0) * C + y) * w + (i % cols) * C + x] < than) n++; on[i] = n >= 3 ? 1 : 0; }
  for (let i = 0; i < on.length; i++) if (on[i] && !seen[i]) {
    const group = [i]; seen[i] = 1; for (let k = 0; k < group.length; k++) for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const c = (group[k] % cols) + u, j = group[k] + v * cols + u; if (c >= 0 && c < cols && j >= 0 && j < on.length && on[j] && !seen[j]) { seen[j] = 1; group.push(j); } }
    if (group.length >= 6) for (const j of group) keep.push(j);
  }
  if (!keep.length) return null; let l = cols, t = rows, r = 0, b = 0; for (const i of keep) { const x = i % cols, y = (i / cols) | 0; l = Math.min(l, x); r = Math.max(r, x + 1); t = Math.min(t, y); b = Math.max(b, y + 1); }
  return [l * C, t * C, r * C, b * C];
}
const bytes = (image: string) => Buffer.from(image.slice(image.indexOf(",") + 1), "base64");
/** Cuts the same places out of a picture, each a little larger than its box, because nobody draws to scale. */
async function pieces(image: string, than: number, boxes: Box[], more: number): Promise<string[] | null> {
  const { default: sharp } = await import("sharp"), page = await sharp(bytes(image)).flatten({ background: "#fff" }).toBuffer(), { data, info } = await sharp(page).greyscale().raw().toBuffer({ resolveWithObject: true }), all = around(data, info.width, info.height, than); if (!all) return null;
  const w = all[2] - all[0], h = all[3] - all[1]; if (w < 80 || h < 80) return null;
  return Promise.all(boxes.map(async ([l, t, r, b]) => {
    const left = Math.max(0, Math.round(all[0] + (l - more) * w)), top = Math.max(0, Math.round(all[1] + (t - more) * h)), width = Math.min(info.width, Math.round(all[0] + (r + more) * w)) - left, height = Math.min(info.height, Math.round(all[1] + (b + more) * h)) - top;
    return "data:image/jpeg;base64," + (await sharp(page).extract({ left, top, width, height }).resize({ width: 480, height: 480, fit: "inside" }).jpeg({ quality: 90 }).toBuffer()).toString("base64");
  }));
}
/** For every place of this step, how sure Clef is that it is still empty, from 0 to 1, or null when it could not tell. Null for all when the step has no such places, or the drawing could not be cut out. */
export async function bare(b: { seen: string; drawing: Drawing; step: number }, close: Promise<string | null>, wait: number): Promise<(number | null)[] | null> {
  const of = SPOTS[`${b.drawing.id}-${b.step + 1}`], page = of && (await close); if (!page) return null;
  const boxes = of.spots.map((s) => s.box), [picture, theirs] = await Promise.all([pieces(b.seen, 235, boxes, 0), pieces(page, 205, boxes, 0.03)]); if (!picture || !theirs) return null;
  const choice = (a: string, z: string) => ({ type: "choice", instructions: "Which one is true for Image 2?", criteria: { a, b: z } });
  return Promise.all(of.spots.map(async ({ has, lacks }, i) => {
    const r = await compared({ drawing: `A beginner is sketching ${b.drawing.subject}, in pencil on paper.`, photo: "Image 1 is a small part of the picture they follow. Image 2 is the same part of their own page, seen close up. Shaky lines are fine." }, [picture[i], theirs[i]], { a: choice(has, lacks), b: choice(lacks, has) }, wait).catch(() => null);
    const p = ((r?.a?.probabilities.b ?? NaN) + (r?.b?.probabilities.a ?? NaN)) / 2; return Number.isFinite(p) ? p : null;
  }));
}
/** The place that is most clearly still empty, as something to say about it. */
export function emptiest(name: string, found: (number | null)[] | null): Remark | null {
  const of = SPOTS[name]; if (!of || !found) return null; const most = Math.max(...found.map((p) => p ?? 0)); if (most < (of.limit ?? BARE)) return null;
  const spot = of.spots[found.indexOf(most)]; return { about: of.about, tip: spot.tip, good: "", claim: seal(spot.lacks) };
}
