import { toDraw, type Drawing } from "@/lib/lessons";
import { LIVE } from "../live/books";
import { AFTER, SLIPS } from "../live/after";
import { CLOSE, PAIRS, type Close } from "../live/pairs";
import { findPage, mapTo, pageAspect, through, type Quad } from "../live/page";
import { seal, type Remark } from "./notice";
import { compared } from "./sarvam";
import { bare, emptiest } from "./spots";
import { SPOTS } from "../live/spots";
import { zoomed } from "./zoom";

/** How sure Clef has to be that the slip fits the page better. */
export const SLIPPED = 0.6;
/** How sure it has to be of the part, before we name it. */
const NAMED = 0.6;
/** The lesson never waits longer than this for a second opinion. */
const SOON = 1500;

type Flat = { data: Buffer; width: number; height: number };
/** The paper alone, as if seen from straight above. A circle seen at an angle looks squashed, and then nobody can tell whether it was drawn that way. */
async function flat(photo: string): Promise<Flat | null> {
  const { default: sharp } = await import("sharp"), from = sharp(Buffer.from(photo.slice(photo.indexOf(",") + 1), "base64"), { limitInputPixels: 4_000_000 });
  const { data, info } = await from.clone().removeAlpha().raw().toBuffer({ resolveWithObject: true }), w = info.width, h = info.height, small = await from.clone().resize({ width: 480 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const page = findPage({ data: small.data, width: small.info.width, height: small.info.height }); if (!page) return null;
  const k = 480 / w, q = page.quad.map(([x, y]) => [x / k, y / k]) as unknown as Quad, ratio = pageAspect(q, w, h); if (!(ratio > 0.45 && ratio < 2.2)) return null;
  const W = Math.round(800 * Math.min(1, ratio)), H = Math.round(800 / Math.max(1, ratio)), m = mapTo(q, W, H), out = Buffer.alloc(W * H * 3);
  for (let y = 0, j = 0; y < H; y++) for (let x = 0; x < W; x++, j += 3) {
    const [u, v] = through(m, x + 0.5, y + 0.5), a = Math.min(w - 2, Math.max(0, u - 0.5)), b = Math.min(h - 2, Math.max(0, v - 0.5)), i = a | 0, n = b | 0, p = a - i, s = b - n;
    for (let c = 0; c < 3; c++) { const at = (X: number, Y: number) => data[(Y * w + X) * 3 + c]; out[j + c] = (at(i, n) * (1 - p) + at(i + 1, n) * p) * (1 - s) + (at(i, n + 1) * (1 - p) + at(i + 1, n + 1) * p) * s; }
  }
  return { data: out, width: W, height: H };
}
const whole = async ({ data, width, height }: Flat) => { const { default: sharp } = await import("sharp"); return "data:image/jpeg;base64," + (await sharp(data, { raw: { width, height, channels: 3 } }).normalise({ lower: 1, upper: 85 }).jpeg({ quality: 85 }).toBuffer()).toString("base64"); };
export const above = async (photo: string) => { const page = await flat(photo); return page && whole(page); };

/** The page again, close up on the drawing, for what is small: one finger, one arm. People draw small on a big page, and then a crooked finger is a few pixels. Null if no drawing is found. */
async function near({ data, width: w, height: h }: Flat): Promise<string | null> {
  const { default: sharp } = await import("sharp"), C = 16, cols = Math.floor(w / C), rows = Math.floor(h / C), n = cols * rows, grey = (x: number, y: number) => { const i = (y * w + x) * 3; return (data[i] + data[i + 1] * 2 + data[i + 2]) >> 2; };
  /** How light the bare paper is in each square, and how dark its darkest pixels are. */
  const light = new Float32Array(n), deep = new Float32Array(n), warm = new Float32Array(n);
  for (let i = 0; i < n; i++) { const all: number[] = []; let red = C * C * 4, blue = red; for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) { const k = ((((i / cols) | 0) * C + y) * w + (i % cols) * C + x) * 3; red += data[k]; blue += data[k + 2]; } warm[i] = red / blue; for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) all.push(grey((i % cols) * C + x, ((i / cols) | 0) * C + y)); all.sort((a, b) => a - b); light[i] = all[(C * C * 0.7) | 0]; deep[i] = all[(C * C * 0.03) | 0]; }
  const paper = [...light].sort((a, b) => a - b)[n >> 1], bare = (i: number) => light[i] > paper * 0.72; // a hand, a shadow or the table is dark all over
  // And so is thick pencil, which is part of the drawing. Next to the paper, a hand is warm in colour and pencil is not.
  const white = [...warm].sort((a, b) => a - b)[n >> 1], shade = (i: number) => !bare(i) && warm[i] < white * 1.15;
  // A square of paper with a thin line in it, and no hand or table beside it.
  const lines = new Uint8Array(n);
  for (let r = 1; r < rows - 1; r++) for (let c = 1; c < cols - 1; c++) { const i = r * cols + c; if (1 - deep[i] / light[i] > 0.09 && [-1, 0, 1].every((v) => [-1, 0, 1].every((u) => bare(i + v * cols + u)))) lines[i] = 1; }
  // The biggest group of such squares is the drawing. Small gaps are bridged. The edge of the page, its rings and stray marks stay outside.
  const seen = new Uint8Array(n); let best: number[] = [];
  for (let i = 0; i < n; i++) if (lines[i] && !seen[i]) {
    const group = [i]; seen[i] = 1;
    for (let k = 0; k < group.length; k++) for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const c = (group[k] % cols) + u, r = ((group[k] / cols) | 0) + v, j = r * cols + c; if (r >= 0 && r < rows && c >= 0 && c < cols && lines[j] && !seen[j]) { seen[j] = 1; group.push(j); } }
    if (group.length > best.length) best = group;
  }
  if (best.length < 8) return null;
  const inside = new Set(best), all = [...best]; for (let k = 0; k < all.length; k++) for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const c = (all[k] % cols) + u, r = ((all[k] / cols) | 0) + v, j = r * cols + c; if (r > 0 && r < rows - 1 && c > 0 && c < cols - 1 && !inside.has(j) && shade(j)) { inside.add(j); all.push(j); } }
  if (all.length < n * 0.6) best = all; // more than that is a shadow over the whole page
  const xs = best.map((i) => i % cols), ys = best.map((i) => (i / cols) | 0), left = Math.max(0, Math.min(...xs) - 2) * C, top = Math.max(0, Math.min(...ys) - 2) * C, width = Math.min(w, (Math.max(...xs) + 3) * C) - left, height = Math.min(h, (Math.max(...ys) + 3) * C) - top;
  // A hand or its shadow on the drawing hides what we would ask about. Then nothing is better than a guess.
  let hidden = 0; for (let r = top / C; r < (top + height) / C - 1; r++) for (let c = left / C; c < (left + width) / C - 1; c++) if (!bare(r * cols + c) && !(inside.has(r * cols + c) && shade(r * cols + c))) hidden++;
  if (hidden > (width * height) / (C * C) * 0.03) return null;
  // Even paper and clearly dark lines, whatever the light. Faint pencil gets more help than dark pencil.
  const at = (c: number, r: number) => Math.max(paper * 0.6, light[Math.min(rows - 1, Math.max(0, r)) * cols + Math.min(cols - 1, Math.max(0, c))]), dark = (i: number) => 1 - deep[i] / light[i], middle = (all: number[], part: number) => all.sort((a, b) => a - b)[(all.length * part) | 0] ?? 0;
  const grain = middle([...light.keys()].filter((i) => bare(i) && !lines[i]).map(dark), 0.6), more = Math.min(8, Math.max(1, 0.75 / Math.max(0.02, middle(best.map(dark), 0.8) - grain))), out = Buffer.alloc(width * height); // the grain of the paper and the camera is no pencil
  for (let y = 0, j = 0; y < height; y++) for (let x = 0; x < width; x++, j++) {
    const X = (left + x) / C - 0.5, Y = (top + y) / C - 0.5, c = Math.floor(X), r = Math.floor(Y), a = X - c, b = Y - r, l = (at(c, r) * (1 - a) + at(c + 1, r) * a) * (1 - b) + (at(c, r + 1) * (1 - a) + at(c + 1, r + 1) * a) * b;
    out[j] = Math.max(0, Math.min(255, 250 - Math.max(0, 1 - grey(left + x, top + y) / l - grain) * 255 * more));
  }
  return "data:image/jpeg;base64," + (await sharp(out, { raw: { width, height, channels: 1 } }).resize({ width: 640, height: 640, fit: "inside" }).jpeg({ quality: 88 }).toBuffer()).toString("base64");
}
export const closeUp = async (photo: string) => { const page = await flat(photo); return page && near(page); };

type Look = { seen: string; paper: string; drawing: Drawing; step: number };
const about = (b: Look, how: string) => ({ drawing: `A beginner is sketching ${b.drawing.subject}, in pencil on paper, one step at a time.`, step: toDraw(b.drawing.stages[b.step].say), how_it_should_look: LIVE[b.drawing.id].where[b.step],
  photo: `Image 1 is the picture they follow. Its dark lines belong to this step, its pale lines to earlier steps. Image 2 is a photo of their page, ${how}. Shaky lines are fine.` });
const choice = (a: string, z: string) => ({ type: "choice", instructions: "Which one fits the pencil lines on their page better?", criteria: { a, b: z } }), middle = (all: number[]) => all.reduce((a, b) => a + b, 0) / all.length;

/** Which fits the page better: the step as it should be, or its likeliest slip? Asked both ways round, because the first of two choices has an advantage. From 0, all is well, to 1, the slip. Clef has a limit of its own, so this takes nothing from the photo questions everybody shares. */
export async function slipped(b: Look, flattened = flat(b.paper)) {
  const pair = PAIRS[`${b.drawing.id}-${b.step + 1}`], page = pair && (await flattened); if (!page) return null;
  const { first, second } = await compared(about(b, "seen from straight above"), [b.seen, await whole(page)], { first: choice(pair.right, pair.slip), second: choice(pair.slip, pair.right) }, SOON);
  const p = ((first?.probabilities.b ?? NaN) + (second?.probabilities.a ?? NaN)) / 2; return Number.isFinite(p) ? p : null;
}
/** A perspective correction can blur the difference between a single line and one traced over.
 * Keep the original strokes and check the thumb separately. One request, both choice orders. */
async function outline(b: Look) {
  const { right, slip } = PAIRS["hand-4"];
  const thumb = "The outside of the thumb on the left has been traced over with visibly darker thicker strokes.";
  const thin = "The thumb at the left has a thin single pencil line, no darker than the guidelines inside it.";
  const a = await compared({
    drawing: "Someone is sketching a hand in pencil on paper.",
    photo: "Image 1 is the picture they follow. Image 2 is a photo of their drawing. Shaky lines are fine.",
  }, [b.seen, await zoomed(b.paper)], {
    edgeA: choice(right, slip), edgeB: choice(slip, right), thumbA: choice(thumb, thin), thumbB: choice(thin, thumb),
  }, SOON);
  const risk = (key: string) => ((a[key + "A"]?.probabilities.b ?? NaN) + (a[key + "B"]?.probabilities.a ?? NaN)) / 2;
  const edge = risk("edge"), left = risk("thumb");
  const tip = "Trace the outside of the thumb and fingers once more, a little darker than the lines inside.";
  if (edge >= SLIPPED || left >= SLIPPED) return { slip: { about: "pressure" as const, tip, claim: seal(left >= SLIPPED ? thin : slip), good: "" }, fine: false };
  return { slip: null, fine: edge <= 1 - SLIPPED && left <= 1 - SLIPPED };
}
/** The same for what only shows close up: a crooked finger, or a part that is missing. How sure it is, and which part it means, if it can say. */
export async function closer(b: Look, c: Close, page: Promise<string | null>) {
  const photo = await page; if (!photo) return null;
  const pairs = c.pairs ?? [], which = c.which, q: Record<string, object> = {};
  pairs.forEach(([right, slip], i) => { q[`pair${i}a`] = choice(right, slip); q[`pair${i}b`] = choice(slip, right); });
  which?.asks.forEach(([ask, none], i) => { const all = Object.entries({ ok: none, ...which.parts }), one = (list: typeof all) => ({ type: "choice", instructions: ask, criteria: Object.fromEntries(list) }); q[`which${i}a`] = one(all); q[`which${i}b`] = one(which.turned ? [...all].reverse() : all); });
  const a = await compared(about(b, "close up and evened out"), [b.seen, photo], q, SOON), named = (part: string) => middle((which?.asks ?? []).flatMap((_, i) => ["a", "b"].map((k) => a[`which${i}${k}`]?.probabilities[part] ?? NaN)));
  const p = c.by !== "which" ? middle(pairs.flatMap((_, i) => [a[`pair${i}a`]?.probabilities.b ?? NaN, a[`pair${i}b`]?.probabilities.a ?? NaN])) : 1 - named("ok"); if (!Number.isFinite(p)) return null;
  const part = Object.keys(which?.parts ?? {}).sort((x, y) => named(y) - named(x))[0];
  // With several body parts, even a uniform guess assigns most of the mass to "missing".
  if (c.by === "which" && p >= c.limit && !(named(part) > named("ok") + 0.1)) return null;
  return { p, part: part && named(part) >= NAMED ? part : null };
}
/** The finished drawing: how sure Clef is, for each point the last page talks about, that it is not so. Null when it can't tell. */
export async function slips(drawing: Drawing, paper: string, seen: string): Promise<number[] | null> {
  const page = await above(paper).catch(quiet), points = AFTER[drawing.id].points, no = SLIPS[drawing.id], q: Record<string, object> = {}; points.forEach((p, i) => { q[`a${i}`] = fits(p.ask, no[i]); q[`b${i}`] = fits(no[i], p.ask); });
  const a = await compared({ drawing: `Someone has sketched ${drawing.subject}, in pencil on paper.`, photo: "Image 1 is the picture they followed. Image 2 is a photo of their page, seen from straight above. Shaky lines are fine." }, [seen, page ?? paper], q, 4000), all = points.map((_, i) => middle([a[`a${i}`]?.probabilities.b ?? NaN, a[`b${i}`]?.probabilities.a ?? NaN]));
  return all.every(Number.isFinite) ? all : null;
}
const fits = (a: string, b: string) => ({ type: "choice", instructions: "Which one fits the pencil drawing on their page better?", criteria: { a, b } });
const quiet = (e: unknown) => { console.error("second look", e instanceof Error ? e.message : e); return null; };
/** The step looks finished. Before anyone hears that, one more pair of eyes. If it can't tell or takes too long, the first look stands. */
export async function secondLook(b: Look): Promise<{ /** What is wrong with it, or null. */ slip: Remark | null; /** It really looked, and found nothing. */ fine: boolean }> {
  const name = `${b.drawing.id}-${b.step + 1}`;
  if (name === "hand-4") return await outline(b).catch(quiet) ?? { slip: null, fine: false };
  const pair = PAIRS[name], page = flat(b.paper).catch(quiet), close = CLOSE[name] ?? [], places = !!SPOTS[name], up = close.length || places ? page.then((f) => f && near(f)).catch(quiet) : Promise.resolve(null);
  const [p, empty, ...found] = await Promise.all([slipped(b, page).catch(quiet), bare(b, up, SOON).catch(quiet), ...close.map((c) => closer(b, c, up).catch(quiet))]);
  // A missing part comes before a refinement such as finger lengths.
  const missing = close.findIndex((c, k) => c.about === "unfinished" && (found[k]?.p ?? 0) >= c.limit);
  if (missing < 0 && p !== null && p >= SLIPPED) return { slip: { about: pair.about, tip: pair.tip, good: "", claim: seal(pair.slip) }, fine: false };
  const i = missing >= 0 ? missing : close.findIndex((c, k) => found[k] && found[k].p >= c.limit);
  const spot = i < 0 ? emptiest(name, empty) : null; if (spot) return { slip: spot, fine: false };
  // A tied comparison or missing close-up is inconclusive. Let another frame confirm it.
  if (i < 0) return { slip: null, fine: p !== null && p <= 1 - SLIPPED && found.every((v, k) => v && v.p <= 1 - close[k].limit) && (!places || !!empty?.every((v) => v !== null)) };
  const c = close[i], said = c.say[found[i]!.part ?? "any"] ?? c.say.any; return { slip: { about: c.about, tip: said.tip, good: "", claim: seal(said.claim) }, fine: false };
}
