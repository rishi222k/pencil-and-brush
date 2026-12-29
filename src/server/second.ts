import { toDraw, type Drawing } from "@/lib/lessons";
import { LIVE } from "../live/books";
import { PAIRS } from "../live/pairs";
import { findPage, mapTo, pageAspect, through, type Quad } from "../live/page";
import { seal, type Remark } from "./notice";
import { compared } from "./sarvam";

/** How sure Clef has to be that the slip fits the page better. */
export const SLIPPED = 0.6;
/** The lesson never waits longer than this for a second opinion. */
const SOON = 1500;

/** The paper alone, as if seen from straight above. A circle seen at an angle looks squashed, and then nobody can tell whether it was drawn that way. */
export async function above(photo: string): Promise<string | null> {
  const { default: sharp } = await import("sharp"), from = sharp(Buffer.from(photo.slice(photo.indexOf(",") + 1), "base64"), { limitInputPixels: 4_000_000 });
  const { data, info } = await from.clone().removeAlpha().raw().toBuffer({ resolveWithObject: true }), w = info.width, h = info.height, small = await from.clone().resize({ width: 480 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const page = findPage({ data: small.data, width: small.info.width, height: small.info.height }); if (!page) return null;
  const k = 480 / w, q = page.quad.map(([x, y]) => [x / k, y / k]) as unknown as Quad, ratio = pageAspect(q, w, h); if (!(ratio > 0.45 && ratio < 2.2)) return null;
  const W = Math.round(800 * Math.min(1, ratio)), H = Math.round(800 / Math.max(1, ratio)), m = mapTo(q, W, H), out = Buffer.alloc(W * H * 3);
  for (let y = 0, j = 0; y < H; y++) for (let x = 0; x < W; x++, j += 3) {
    const [u, v] = through(m, x + 0.5, y + 0.5), a = Math.min(w - 2, Math.max(0, u - 0.5)), b = Math.min(h - 2, Math.max(0, v - 0.5)), i = a | 0, n = b | 0, p = a - i, s = b - n;
    for (let c = 0; c < 3; c++) { const at = (X: number, Y: number) => data[(Y * w + X) * 3 + c]; out[j + c] = (at(i, n) * (1 - p) + at(i + 1, n) * p) * (1 - s) + (at(i, n + 1) * (1 - p) + at(i + 1, n + 1) * p) * s; }
  }
  return "data:image/jpeg;base64," + (await sharp(out, { raw: { width: W, height: H, channels: 3 } }).normalise({ lower: 1, upper: 85 }).jpeg({ quality: 85 }).toBuffer()).toString("base64");
}

/** Which fits the page better: the step as it should be, or its likeliest slip? Asked both ways round, because the first of two choices has an advantage. From 0, all is well, to 1, the slip. Clef has a limit of its own, so this takes nothing from the photo questions everybody shares. */
export async function slipped(b: { seen: string; paper: string; drawing: Drawing; step: number }) {
  const pair = PAIRS[`${b.drawing.id}-${b.step + 1}`], page = pair && (await above(b.paper)); if (!page) return null;
  const choice = (a: string, z: string) => ({ type: "choice", instructions: "Which one fits the pencil lines on their page better?", criteria: { a, b: z } });
  const { first, second } = await compared({ drawing: `A beginner is sketching ${b.drawing.subject}, in pencil on paper, one step at a time.`, step: toDraw(b.drawing.stages[b.step].say), how_it_should_look: LIVE[b.drawing.id].where[b.step],
    photo: "Image 1 is the picture they follow. Its dark lines belong to this step, its pale lines to earlier steps. Image 2 is a photo of their page, seen from straight above. Shaky lines are fine." },
  [b.seen, page], { first: choice(pair.right, pair.slip), second: choice(pair.slip, pair.right) }, SOON);
  const p = ((first?.probabilities.b ?? NaN) + (second?.probabilities.a ?? NaN)) / 2; return Number.isFinite(p) ? p : null;
}
/** The step looks finished. Before anyone hears that, one more pair of eyes. If it can't tell or takes too long, the first look stands. */
export async function secondLook(b: Parameters<typeof slipped>[0]): Promise<Remark | null> {
  const p = await slipped(b).catch((e) => { console.error("second look", e instanceof Error ? e.message : e); return null; }), pair = PAIRS[`${b.drawing.id}-${b.step + 1}`];
  return p !== null && p >= SLIPPED ? { about: pair.about, tip: pair.tip, good: "", claim: seal(pair.slip) } : null;
}
