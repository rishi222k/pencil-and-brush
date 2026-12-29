/**
 * Turning the drawing screen by itself, for phones with the rotation lock on. They stand on their side, and the page never hears of it.
 * How far it is turned, in degrees, seen on the phone. 90 is for a phone whose upper end is on the left, as most people turn an iPhone.
 */
export type Turn = 0 | 90 | -90;
/** One tap turns it, the next one turns it the other way up, for a phone that lies on its other side, and the third brings it back. */
export const nextTurn = (t: Turn): Turn => (t === 0 ? 90 : t === 90 ? -90 : 0);

export type Rect = { x: number; y: number; w: number; h: number };
/** What the drawing screen was like: how large, how far turned, and where each part was in it. */
export type Was<T> = { w: number; h: number; turn: Turn; at: Map<T, Rect> };
/**
 * Where a part was, as seen in the frame as it is now: the middle of it, and how far it was turned. So it can start from there and glide to its new place.
 * When the phone itself turned, the page has another shape, and its place is kept in proportion, so it never starts outside the screen.
 */
export function cameFrom(r: Rect, was: { w: number; h: number; turn: Turn }, now: { w: number; h: number; turn: Turn }) {
  let by = was.turn - now.turn; if (by === -180) by = 180; const a = (by * Math.PI) / 180, cos = Math.round(Math.cos(a)), sin = Math.round(Math.sin(a)), across = Math.abs(by) === 90;
  const dx = r.x + r.w / 2 - was.w / 2, dy = r.y + r.h / 2 - was.h / 2, x = dx * cos - dy * sin, y = dx * sin + dy * cos;
  return { x: now.w / 2 + (x * now.w) / (across ? was.h : was.w), y: now.h / 2 + (y * now.h) / (across ? was.w : was.h), by };
}

/** The phone stays where it is for the next drawing, so the screen does too, until the page is loaded again. */
let kept: Turn = 0;
export const keepTurn = (t: Turn) => { kept = t; };
export const keptTurn = () => kept;

/** A photo, turned by so many quarters. The camera doesn't know either that the phone lies on its side. */
export async function upright(photo: string, quarters: number) {
  const i = new Image(); i.src = photo; await i.decode(); const c = document.createElement("canvas"), across = quarters % 2 === 1, w = i.naturalWidth, h = i.naturalHeight; c.width = across ? h : w; c.height = across ? w : h;
  const x = c.getContext("2d")!; x.translate(c.width / 2, c.height / 2); x.rotate((quarters * Math.PI) / 2); x.drawImage(i, -w / 2, -h / 2); const url = c.toDataURL("image/jpeg", 0.9); c.width = c.height = 0; return url;
}
