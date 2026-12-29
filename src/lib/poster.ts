import { straighten } from "./paper";
import { tidy } from "./caption";
import { VOICES } from "@/components/logo";

/** The picture they share, in pixels: upright, four by five, the shape every feed shows whole. */
export const POSTER = { width: 1080, height: 1350 };
const EDGE = 72, WIDE = POSTER.width - EDGE * 2;
type Size = { width: number; height: number };
const canvas = (width: number, height: number) => Object.assign(document.createElement("canvas"), { width, height });
/** What the page is painted with: the app's own fonts and colours, read from the screen. */
export type Look = { title: string; sans: string; back: string; ink: string; soft: string };
export function lookOf(title: Element): Look {
  const root = getComputedStyle(document.documentElement), colour = (name: string) => root.getPropertyValue(name).trim();
  return { title: getComputedStyle(title).fontFamily, sans: getComputedStyle(document.body).fontFamily, back: colour("--card"), ink: colour("--foreground"), soft: colour("--muted-foreground") };
}

/** The photo, turned the right way up, and cut to the paper when its four edges are plain to see. Otherwise all of it. */
export async function pageOf(photo: string, turns: number) {
  const im = new Image(); im.src = photo; await im.decode();
  const w = im.naturalWidth, h = im.naturalHeight, odd = turns % 2, whole = canvas(odd ? h : w, odd ? w : h), x = whole.getContext("2d", { willReadFrequently: true })!;
  x.translate(whole.width / 2, whole.height / 2); x.rotate((turns * Math.PI) / 2); x.drawImage(im, -w / 2, -h / 2);
  try { return cut(whole, x) ?? whole; } catch { return whole; }
}
function cut(whole: HTMLCanvasElement, x: CanvasRenderingContext2D) {
  const { width: w, height: h } = whole, from = x.getImageData(0, 0, w, h), page = straighten(from); if (!page) return null;
  const [a, b, c, d] = [page.point(0, 0), page.point(1, 0), page.point(1, 1), page.point(0, 1)].map((p) => [p.x * w, p.y * h]);
  if (Math.abs((a[0] - c[0]) * (b[1] - d[1]) - (a[1] - c[1]) * (b[0] - d[0])) / 2 < w * h * 0.12) return null; // so far away that it would only be a blur
  const k = Math.min(WIDE / page.width, 1000 / page.height), to = canvas(Math.round(page.width * k), Math.round(page.height * k)), out = to.getContext("2d")!, px = out.createImageData(to.width, to.height);
  sample(from, px, page.point); out.putImageData(px, 0, 0); return to;
}
/** Fills `to` with what `from` shows there, blending the four nearest points so that pencil lines stay smooth. A sliver at the edges is left out, where the table shines through. */
export function sample(from: Size & { data: Uint8ClampedArray }, to: Size & { data: Uint8ClampedArray }, point: (x: number, y: number) => { x: number; y: number }, sliver = 0.008) {
  const { width: w, height: h, data: s } = from, inside = 1 - sliver * 2;
  for (let y = 0, j = 0; y < to.height; y++) for (let x = 0; x < to.width; x++, j += 4) {
    const p = point(sliver + ((x + 0.5) / to.width) * inside, sliver + ((y + 0.5) / to.height) * inside), u = Math.min(w - 1.001, Math.max(0, p.x * w - 0.5)), v = Math.min(h - 1.001, Math.max(0, p.y * h - 0.5)), a = u | 0, b = v | 0, r = u - a, t = v - b, i = (b * w + a) * 4, n = i + w * 4;
    for (let c = 0; c < 3; c++) to.data[j + c] = (s[i + c] * (1 - r) + s[i + 4 + c] * r) * (1 - t) + (s[n + c] * (1 - r) + s[n + 4 + c] * r) * t;
    to.data[j + 3] = 255;
  }
}

/**
 * The light from the app, painted once: soft colour along the lower edge, and white dots on a slanted grid that grow where it is stronger. `high` is how far up it reaches.
 * The same colours as in glow.tsx, coral on the left and blue on the right.
 */
export function light(to: CanvasRenderingContext2D, width: number, height: number, high: number, back: string) {
  const small = canvas(135, Math.ceil(high / 8)), x = small.getContext("2d")!, px = x.createImageData(small.width, small.height), stops = [[255, 120, 79], [255, 107, 148], [214, 128, 246], [128, 117, 255], [64, 190, 252]];
  const strong = (u: number, up: number) => { const h = (0.62 + 0.1 * Math.sin(u * 5 + 0.6) + 0.06 * Math.sin(u * 9 + 2)) * high, v = up / h; return Math.exp(-v * v * 2.6); };
  const tone = (u: number, c: number) => { const at = Math.min(3.999, Math.max(0, u * 4)), i = at | 0, f = at - i, a = stops[i][c], b = stops[i + 1][c]; return Math.sqrt(a * a * (1 - f) + b * b * f); };
  for (let j = 0, k = 0; j < small.height; j++) for (let i = 0; i < small.width; i++, k += 4) { const u = (i + 0.5) / small.width, up = (small.height - j - 0.5) * 8; for (let c = 0; c < 3; c++) px.data[k + c] = tone(u, c); px.data[k + 3] = 255 * 0.5 * strong(u, up) * Math.min(1, (high - up) / 60); }
  x.putImageData(px, 0, 0); to.save(); to.imageSmoothingEnabled = true; to.imageSmoothingQuality = "high"; to.drawImage(small, 0, height - small.height * 8, width, small.height * 8);
  const gap = 13.4; to.fillStyle = back;
  for (let r = 0; r * gap < high; r++) for (let i = r % 2; i * gap < width + gap; i += 2) { const px = i * gap, up = r * gap + 3, s = strong(px / width, up), size = 6.2 * Math.sqrt(Math.max(0, (s - 0.12) / 0.88)); if (size < 0.6) continue; to.globalAlpha = 0.72; to.beginPath(); to.arc(px, height - up, size, 0, 7); to.fill(); }
  to.restore();
}

type Measure = (text: string) => number;
/** Letters as people see them. A Tamil or Hindi letter with its signs is never pulled apart. */
const letters = (s: string) => (typeof Intl.Segmenter === "function" ? [...new Intl.Segmenter().segment(s)].map((g) => g.segment) : [...s]);
/** Breaks a text into lines at the spaces. A single word that is wider than the line is broken between letters. */
export function wrap(text: string, width: number, measure: Measure) {
  const lines: string[] = []; let line = "";
  for (const word of tidy(text).split(" ")) {
    if (!word) continue; const both = line ? `${line} ${word}` : word; if (measure(both) <= width) { line = both; continue; }
    if (line) lines.push(line); line = "";
    for (const g of measure(word) <= width ? [word] : letters(word)) { if (line && measure(line + g) > width) { lines.push(line); line = ""; } line += g; }
  }
  if (line) lines.push(line); return lines;
}
/** The same number of lines, but about equally long, so no word sits alone at the end. */
export function balanced(text: string, width: number, measure: Measure) {
  const lines = wrap(text, width, measure); let low = 0, high = width;
  if (lines.length > 1) for (let i = 0; i < 9; i++) { const mid = (low + high) / 2; if (wrap(text, mid, measure).length <= lines.length) high = mid; else low = mid; }
  return wrap(text, high, measure);
}
/** From large to small, and how many lines each may have. The last one takes whatever is left. */
const SIZES = [[64, 2], [56, 3], [48, 4], [42, 5], [36, 6], [30, 9]];
/** The Indian scripts have signs above and below the letters, and need more room between the lines. */
const tall = (s: string) => (/[\u0900-\u0d7f]/.test(s) ? 1.5 : 1.2);
export function setCaption(text: string, measure: (text: string, size: number) => number) {
  for (const [size, most] of SIZES) { const lines = balanced(text, WIDE, (s) => measure(s, size)); if (lines.length <= most || size === 30) return { size, lines, step: Math.round(size * tall(text)) }; }
  return { size: 30, lines: [] as string[], step: 0 };
}

/** Fetches the letters the text needs. If they don't come in time, the phone's own are used. */
async function letterReady(look: Look, caption: string, small: string) {
  const late = new Promise((ok) => setTimeout(ok, 2500));
  await Promise.race([late, Promise.all([document.fonts.load(`500 60px ${look.title}`, `${caption} Pencil and Brush`), document.fonts.load(`400 30px ${look.sans}`, `${small} pencil-and-brush.vercel.app`)]).catch(() => {})]);
}
const ADDRESS = "pencil-and-brush.vercel.app";

/** Paints the whole poster in one go, once everything it needs is there: their page, what they said about it, what it is and when, and where it was made. */
export async function paint(to: HTMLCanvasElement, page: HTMLCanvasElement, caption: string, small: string, look: Look, gone: () => boolean) {
  const words = tidy(caption); await letterReady(look, words, small); if (gone()) return false;
  const all = canvas(POSTER.width, POSTER.height), x = all.getContext("2d")!, middle = POSTER.width / 2;
  const colour = (own: string, usual: string) => { x.fillStyle = usual; x.fillStyle = own; }; // a browser that can't read ours keeps the usual one
  colour(look.back, "#ffffff"); x.fillRect(0, 0, all.width, all.height); light(x, all.width, all.height, 380, look.back); x.textAlign = "center"; x.textBaseline = "alphabetic";
  const text = words ? setCaption(words, (s, size) => { x.font = `500 ${size}px ${look.title}`; return x.measureText(s).width; }) : null;
  const foot = POSTER.height - EDGE, below = (text ? 40 + text.lines.length * text.step + 18 : 26) + 36, room = foot - 36 - 56 - EDGE - below;
  const k = Math.min(WIDE / page.width, room / page.height), w = Math.round(page.width * k), h = Math.round(page.height * k), top = EDGE + Math.max(0, Math.round((room - h) / 2));
  x.save(); x.beginPath(); if (x.roundRect) x.roundRect(middle - w / 2, top, w, h, 28); else x.rect(middle - w / 2, top, w, h); x.clip(); x.imageSmoothingQuality = "high"; x.drawImage(page, middle - w / 2, top, w, h); x.restore();
  let y = top + h;
  if (text) { colour(look.ink, "#0a0a0a"); x.font = `500 ${text.size}px ${look.title}`; y += 40; for (const line of text.lines) { x.fillText(line, middle, y + text.step * 0.76, WIDE); y += text.step; } y += 18; } else y += 26;
  colour(look.soft, "#636363"); x.font = `400 34px ${look.sans}`; x.fillText(small, middle, y + 32, WIDE);
  x.textAlign = "left"; colour(look.ink, "#0a0a0a"); x.font = `500 36px ${look.title}`; x.save(); x.translate(EDGE, foot - 30); x.scale(36 / 64, 36 / 64); for (const d of VOICES) x.fill(new Path2D(d)); x.restore(); x.fillText("Pencil and Brush", EDGE + 50, foot);
  x.textAlign = "right"; colour(look.ink, "#0a0a0a"); x.font = `400 28px ${look.sans}`; x.fillText(ADDRESS, POSTER.width - EDGE, foot);
  if (to.width !== all.width) { to.width = all.width; to.height = all.height; }
  to.getContext("2d")!.drawImage(all, 0, 0); return true;
}

export const fileOf = (from: HTMLCanvasElement, name: string) => new Promise<File>((ok, no) => from.toBlob((b) => (b ? ok(new File([b], name, { type: "image/jpeg" })) : no(new Error("No picture"))), "image/jpeg", 0.92));
/** An iPhone or iPad, also one that says it is a Mac. There, a picture only gets into Photos through the share sheet, or by holding a finger on it. A download lands in the Files app, where nobody looks for a picture. */
export const isApple = (n: { userAgent: string; maxTouchPoints: number } = navigator) => /iPhone|iPad|iPod/.test(n.userAgent) || (/Macintosh/.test(n.userAgent) && n.maxTouchPoints > 1);
/** The finished picture, for the screen. */
export const addressOf = (f: File) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => no(r.error); r.readAsDataURL(f); });
/** Whether this browser can hand a picture to other apps. */
export const canShare = () => { try { return !!navigator.canShare?.({ files: [new File(["x"], "drawing.jpg", { type: "image/jpeg" })] }); } catch { return false; } };
