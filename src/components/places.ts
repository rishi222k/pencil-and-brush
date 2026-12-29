import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { cameFrom, type Rect, type Turn, type Was } from "@/lib/turned";

export type { Rect };
export type Places = { left: Rect; right: Rect; drawing: Rect; camera: Rect; web: boolean };
/** Wide or low: the small pictures sit beside the drawing, not above it. The same sizes as in globals.css. */
export const isWeb = (w: number, h: number) => w >= 896 || (w >= h && h <= 496);
/** Where everything goes, worked out from the room there is. The drawing never lies under the two small pictures, and nothing moves while people talk. */
export function placesIn(stage: Rect, left: Rect, right: Rect, web: boolean, ratio: number): Places {
  const foot = stage.y + stage.h, top = web ? stage.y + 4 : left.y + left.h + 10, room = Math.max(0, foot - top), side = Math.min(stage.w, room), w = Math.max(0, Math.min(stage.w, (web ? room - 10 : room) * ratio, web ? 900 : Infinity)), h = w / ratio;
  // Beside the small pictures there can be more height than width, and then both are in the middle of it, so they change places without a jump.
  return { left, right, web, drawing: { x: stage.x + (stage.w - side) / 2, y: web ? top + (room - side) / 2 : foot - side, w: side, h: side }, camera: { x: stage.x + (stage.w - w) / 2, y: top + (room - h) / 2, w, h } };
}

/** Where something is in the frame it is laid out in. A turned frame doesn't change that, and neither does anything that is still on its way. */
function placeOf(e: HTMLElement, frame: HTMLElement): Rect { let x = 0, y = 0; for (let n: HTMLElement | null = e; n && n !== frame; n = n.offsetParent as HTMLElement | null) { x += n.offsetLeft; y += n.offsetTop; } return { x, y, w: e.offsetWidth, h: e.offsetHeight }; }
/** Where a picture is right now, also in the middle of a move. */
function nowAt(e: HTMLElement): Rect { const m = new DOMMatrix(getComputedStyle(e).transform); return { x: m.e, y: m.f, w: e.offsetWidth, h: e.offsetHeight }; }

const MOVE = { duration: 620, easing: "cubic-bezier(0.65, 0, 0.35, 1)" };
/** The phone turned, or they turned the screen: everything glides from where it was to its new place, on the one curve that everything here moves on. Words that fall into other lines come in on the way. */
function glide(was: Was<HTMLElement>, now: Was<HTMLElement>) {
  for (const [e, to] of now.at) {
    if (e.dataset.moves === "light") { e.animate([{ opacity: 0 }, { opacity: 0, offset: 0.2 }, {}], MOVE); continue; } // it has another edge to rise from now
    const old = was.at.get(e); if (!old) continue; const { x, y, by } = cameFrom(old, was, now);
    if (!e.classList.contains("card")) { e.animate([{ transform: `translate(${x - to.x - to.w / 2}px, ${y - to.y - to.h / 2}px) rotate(${by}deg)` }, { transform: "translate(0px, 0px) rotate(0deg)" }], MOVE); if (e.dataset.moves === "words") e.animate([{ opacity: 0 }, { opacity: 0, offset: 0.35 }, {}], MOVE); continue; }
    const at = (r: Rect, x: number, y: number, turned: number) => ({ transform: `translate(${x}px, ${y}px) rotate(${turned}deg)`, width: `${r.w}px`, height: `${r.h}px` });
    e.animate([at(old, x - old.w / 2, y - old.h / 2, by), at(to, to.x, to.y, 0)], MOVE);
    // The camera's picture stays as it is while its frame turns around it. On the way it is a little larger, so it always fills the frame.
    const quarter = Math.abs(by) === 90, size = (turned: boolean) => (quarter ? { width: turned ? "100cqh" : "100cqw", height: turned ? "100cqw" : "100cqh" } : {});
    if (by) e.querySelector(".eye")?.animate([{ rotate: `${-was.turn}deg`, scale: 1, ...size(was.turn !== 0) }, { scale: quarter ? 1.45 : 1.65 }, { rotate: `${-now.turn}deg`, scale: 1, ...size(now.turn !== 0) }], MOVE);
  }
}

/** `ratio` is how wide the camera's picture is for its height, as they see it. Big, it shows all of it, so people see what the app sees. */
export function usePlaces(ratio: number, turn: Turn) {
  const main = useRef<HTMLElement>(null), stage = useRef<HTMLElement>(null), left = useRef<HTMLDivElement>(null), right = useRef<HTMLDivElement>(null), [places, setPlaces] = useState<Places | null>(null);
  /** How it was when it was last measured, what to glide from once the new places are there, and until when that takes. */
  const last = useRef<(Was<HTMLElement> & { places: Places }) | null>(null), from = useRef<Was<HTMLElement> | null>(null), until = useRef(0);
  const measure = useCallback(() => {
    const m = main.current; if (!m || !stage.current || !left.current || !right.current) return; const w = m.offsetWidth, h = m.offsetHeight, web = isWeb(w, h), of = (e: HTMLElement) => placeOf(e, m), was = last.current;
    const to = placesIn(of(stage.current), of(left.current), of(right.current), web, ratio); if (was && was.turn === turn && JSON.stringify(was.places) === JSON.stringify(to)) return;
    const turned = !!was && (was.places.web !== web || was.turn !== turn), cards = () => [...m.querySelectorAll<HTMLElement>(".card")].map((e): [HTMLElement, Rect] => [e, nowAt(e)]);
    if (was && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      if (turned) from.current = { ...was, at: new Map([...was.at, ...cards()]) };
      else if (performance.now() < until.current) from.current = { w, h, turn, at: new Map(cards()) }; // the camera's picture changes shape a moment after the phone turned
    }
    last.current = { w, h, turn, places: to, at: new Map([...m.querySelectorAll<HTMLElement>("[data-moves]")].map((e) => [e, of(e)])) }; setPlaces(to);
  }, [ratio, turn]);
  // Right away, or the words would be in their new place for a moment before they glide there.
  useLayoutEffect(() => { measure(); const seen = new ResizeObserver(() => flushSync(measure)); for (const e of [main.current, stage.current]) if (e) seen.observe(e); return () => seen.disconnect(); }, [measure]);
  useLayoutEffect(() => {
    const was = from.current, now = last.current, m = main.current; from.current = null; if (!was || !now || !m) return; until.current = performance.now() + MOVE.duration;
    const cards = [...m.querySelectorAll<HTMLElement>(".card")].map((e): [HTMLElement, Rect] => { const [x, y] = (e.style.transform.match(/-?[\d.]+(?=px)/g) ?? []).map(Number); return [e, { x, y, w: parseFloat(e.style.width), h: parseFloat(e.style.height) }]; });
    glide(was, { ...now, at: new Map([...now.at, ...cards]) });
  }, [places]);
  return { main, stage, left, right, places };
}

/** The large words take the biggest of five sizes that fits their box, so the box never has to grow. How much fits depends on the script, so it is measured, not guessed. */
export function fitWords(box: HTMLElement) { let i = 0; do box.dataset.size = String(i); while (box.scrollHeight > box.clientHeight + 1 && ++i < 5); }
