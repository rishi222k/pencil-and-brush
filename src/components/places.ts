import { useCallback, useLayoutEffect, useRef, useState } from "react";

export type Rect = { x: number; y: number; w: number; h: number };
export type Places = { left: Rect; right: Rect; drawing: Rect; camera: Rect; web: boolean };
/** `web` is for wide and low screens, where the small pictures sit beside the drawing. Where everything goes, worked out from the room there is. The drawing never lies under the two small pictures, and nothing moves while people talk. */
export function placesIn(stage: Rect, left: Rect, right: Rect, web: boolean, ratio: number): Places {
  const foot = stage.y + stage.h, top = web ? stage.y + 14 : left.y + left.h + 10, side = Math.max(0, Math.min(stage.w, foot - (web ? stage.y + 4 : top))), w = Math.max(0, Math.min(stage.w, (foot - top) * ratio, web ? 900 : Infinity)), h = w / ratio;
  return { left, right, web, drawing: { x: stage.x + (stage.w - side) / 2, y: foot - side, w: side, h: side }, camera: { x: stage.x + (stage.w - w) / 2, y: top + (foot - top - h) / 2, w, h } };
}
/** `ratio` is how wide the camera's picture is for its height. Big, it shows all of it, so people see what the app sees. */
export function usePlaces(ratio: number) {
  const main = useRef<HTMLElement>(null), stage = useRef<HTMLElement>(null), left = useRef<HTMLDivElement>(null), right = useRef<HTMLDivElement>(null), [places, setPlaces] = useState<Places | null>(null);
  const measure = useCallback(() => {
    if (!main.current || !stage.current || !left.current || !right.current) return; const o = main.current.getBoundingClientRect(), of = (e: Element): Rect => { const b = e.getBoundingClientRect(); return { x: b.left - o.left, y: b.top - o.top, w: b.width, h: b.height }; };
    setPlaces(placesIn(of(stage.current), of(left.current), of(right.current), matchMedia("(min-width: 56rem), (orientation: landscape) and (max-height: 31rem)").matches, ratio));
  }, [ratio]);
  useLayoutEffect(() => { measure(); const seen = new ResizeObserver(measure); for (const e of [main.current, stage.current]) if (e) seen.observe(e); return () => seen.disconnect(); }, [measure]);
  return { main, stage, left, right, places };
}

/** The large words take the biggest of five sizes that fits their box, so the box never has to grow. How much fits depends on the script, so it is measured, not guessed. */
export function fitWords(box: HTMLElement) { let i = 0; do box.dataset.size = String(i); while (box.scrollHeight > box.clientHeight + 1 && ++i < 5); }
