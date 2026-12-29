import type { Drawing } from "@/lib/lessons";
import { SPOTS } from "../live/spots";
import { seal, type Remark } from "./notice";
import { compared } from "./sarvam";

/** How sure Clef has to be that a place is still empty. On photos of real pages empty places gave 0.94 to 0.98, and shaded ones up to 0.80. */
export const BARE = 0.88;
/** How dark a line may be to count, from most lines to only the darkest. Things that stand close together come apart at one of these, and pale ones still show at another. */
const INKS = [200, 185, 170, 155, 140, 120];
const C = 8;
type Box = [number, number, number, number];
/** Everything on the page that hangs together, each with the box around it and its size in squares. Specks are left out. Pure, so it can be tested. */
export function shapes(grey: Uint8Array, w: number, h: number, than: number): { box: Box; size: number }[] {
  const cols = Math.floor(w / C), rows = Math.floor(h / C), on = new Uint8Array(cols * rows), seen = new Uint8Array(cols * rows), all: { box: Box; size: number }[] = [];
  for (let i = 0; i < on.length; i++) { let n = 0; for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) if (grey[(((i / cols) | 0) * C + y) * w + (i % cols) * C + x] < than) n++; on[i] = n >= 3 ? 1 : 0; }
  for (let i = 0; i < on.length; i++) if (on[i] && !seen[i]) {
    const group = [i]; seen[i] = 1; for (let k = 0; k < group.length; k++) for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const c = (group[k] % cols) + u, j = group[k] + v * cols + u; if (c >= 0 && c < cols && j >= 0 && j < on.length && on[j] && !seen[j]) { seen[j] = 1; group.push(j); } }
    if (group.length < 6) continue; let l = cols, t = rows, r = 0, b = 0; for (const j of group) { const x = j % cols, y = (j / cols) | 0; l = Math.min(l, x); r = Math.max(r, x + 1); t = Math.min(t, y); b = Math.max(b, y + 1); }
    all.push({ box: [l * C, t * C, r * C, b * C], size: group.length });
  }
  return all;
}
/** The box around all of it. */
export function around(grey: Uint8Array, w: number, h: number, than: number): Box | null {
  const all = shapes(grey, w, h, than).map((s) => s.box); return all.length ? [Math.min(...all.map((b) => b[0])), Math.min(...all.map((b) => b[1])), Math.max(...all.map((b) => b[2])), Math.max(...all.map((b) => b[3]))] : null;
}
const bytes = (image: string) => Buffer.from(image.slice(image.indexOf(",") + 1), "base64");
/** Cuts the same places out of a picture, each a little larger than its box, because nobody draws to scale. With `stand`, what stands by itself in each of those places comes after them, whole, wherever exactly it was drawn. */
async function pieces(image: string, than: number, boxes: Box[], more: number, /** Places where something has to stand by itself, or there is no telling what the cut-outs show. */ stand: Box[] = []): Promise<string[] | null> {
  const { default: sharp } = await import("sharp"), page = await sharp(bytes(image)).flatten({ background: "#fff" }).toBuffer(), { data, info } = await sharp(page).greyscale().raw().toBuffer({ resolveWithObject: true }), all = around(data, info.width, info.height, than); if (!all) return null;
  const w = all[2] - all[0], h = all[3] - all[1]; if (w < 80 || h < 80) return null;
  const cut = async ([l, t, r, b]: Box) => {
    const left = Math.max(0, Math.round(l)), top = Math.max(0, Math.round(t)), width = Math.min(info.width, Math.round(r)) - left, height = Math.min(info.height, Math.round(b)) - top;
    return "data:image/jpeg;base64," + (await sharp(page).extract({ left, top, width, height }).resize({ width: 480, height: 480, fit: "inside" }).jpeg({ quality: 90 }).toBuffer()).toString("base64");
  };
  const alone = (ink: number) => {
    const found = shapes(data, info.width, info.height, ink), most = Math.max(...found.map((s) => s.size)), own = stand.map(([l, t, r, b]) => found.filter(({ box }) => { const x = ((box[0] + box[2]) / 2 - all[0]) / w, y = ((box[1] + box[3]) / 2 - all[1]) / h; return x > l && x < r && y > t && y < b; }));
    return own.every((s) => s.some((x) => x.size > most * 0.15)) ? own.map((s): Box => { const [l, t, r, b] = [0, 1, 2, 3].map((k) => (k < 2 ? Math.min : Math.max)(...s.map((x) => x.box[k]))), x = (r - l) * 0.1, y = (b - t) * 0.1; return [l - x, t - y, r + x, b + y]; }) : null;
  };
  let own: Box[] | null = []; if (stand.length) { own = null; for (const ink of INKS) if ((own = alone(ink))) break; } if (!own) return null;
  return Promise.all([...boxes.map(([l, t, r, b]): Box => [all[0] + (l - more) * w, all[1] + (t - more) * h, all[0] + (r + more) * w, all[1] + (b + more) * h]), ...own].map(cut));
}
/** For every place of this step, how sure Clef is that it is still empty, from 0 to 1, or null when it could not tell. Null for all when the step has no such places, or the drawing could not be cut out. */
export async function bare(b: { seen: string; drawing: Drawing; step: number }, close: Promise<string | null>, wait: number): Promise<(number | null)[] | null> {
  const of = SPOTS[`${b.drawing.id}-${b.step + 1}`], page = of && (await close); if (!page) return null;
  // In glaring light, or while one of them is not drawn, a whole head is not in the photo. Then the cut-outs show something else, and nothing may be called missing.
  const n = of.spots.length, wide = of.spots.flatMap((s) => (s.wide ? [s.wide] : [])), boxes = of.spots.map((s) => s.box), by = Date.now() + wait, [picture, theirs] = await Promise.all([pieces(b.seen, 235, [...boxes, ...wide], 0), pieces(page, 205, boxes, 0.03, wide)]); if (!picture || !theirs) return null;
  const choice = (a: string, z: string) => ({ type: "choice", instructions: "Which one is true for Image 2?", criteria: { a, b: z } });
  const ask = async (i: number) => { const { has, lacks } = of.spots[i % n];
    const r = await compared({ drawing: `A beginner is sketching ${b.drawing.subject}, in pencil on paper.`, photo: "Image 1 is a small part of the picture they follow. Image 2 is the same part of their own page, seen close up. Shaky lines are fine." }, [picture[i], theirs[i]], { a: choice(has, lacks), b: choice(lacks, has) }, by - Date.now()).catch(() => null);
    const p = ((r?.a?.probabilities.b ?? NaN) + (r?.b?.probabilities.a ?? NaN)) / 2; return Number.isFinite(p) ? p : null;
  };
  return Promise.all(of.spots.map(async ({ wide }, i) => { const p = await ask(i); if (p === null || !wide || p < (of.limit ?? BARE)) return p; if (by - Date.now() < 250) return null; const more = await ask(i + n); return more === null ? null : Math.min(p, more); }));
}
/** The place that is most clearly still empty, as something to say about it. */
export function emptiest(name: string, found: (number | null)[] | null): Remark | null {
  const of = SPOTS[name]; if (!of || !found) return null; const most = Math.max(...found.map((p) => p ?? 0)); if (most < (of.limit ?? BARE)) return null;
  const spot = of.spots[found.indexOf(most)], open = of.must && of.several ? of.spots.filter((_, i) => (found[i] ?? 0) >= (of.limit ?? BARE)) : []; return { about: of.about, tip: open.length > 1 ? of.several!(open.map((s) => s.who ?? "")) : spot.tip, good: "", claim: seal(spot.lacks) };
}
