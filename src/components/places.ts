import { useCallback, useLayoutEffect, useRef, useState } from "react";

export type Rect = { x: number; y: number; w: number; h: number };
export type Places = { left: Rect; right: Rect; drawing: Rect; camera: Rect; web: boolean };
/** Where everything goes, worked out from the room there is. The drawing never lies under the two small pictures, and nothing moves while people talk. */
export function placesIn(stage: Rect, left: Rect, right: Rect, web: boolean, ratio: number): Places {
  const foot = stage.y + stage.h, top = web ? stage.y + 14 : left.y + left.h + 10, side = Math.max(0, Math.min(stage.w, foot - (web ? stage.y + 4 : top))), w = Math.max(0, Math.min(stage.w, (foot - top) * ratio, web ? 900 : Infinity)), h = w / ratio;
  return { left, right, web, drawing: { x: stage.x + (stage.w - side) / 2, y: foot - side, w: side, h: side }, camera: { x: stage.x + (stage.w - w) / 2, y: top + (foot - top - h) / 2, w, h } };
}
/** `ratio` is how wide the camera's picture is for its height. Big, it shows all of it, so people see what the app sees. */
export function usePlaces(ratio: number) {
  const main = useRef<HTMLElement>(null), stage = useRef<HTMLElement>(null), left = useRef<HTMLDivElement>(null), right = useRef<HTMLDivElement>(null), [places, setPlaces] = useState<Places | null>(null);
  const measure = useCallback(() => {
    if (!main.current || !stage.current || !left.current || !right.current) return; const o = main.current.getBoundingClientRect(), of = (e: Element): Rect => { const b = e.getBoundingClientRect(); return { x: b.left - o.left, y: b.top - o.top, w: b.width, h: b.height }; };
    setPlaces(placesIn(of(stage.current), of(left.current), of(right.current), matchMedia("(min-width: 56rem)").matches, ratio));
  }, [ratio]);
  useLayoutEffect(() => { measure(); const seen = new ResizeObserver(measure); for (const e of [main.current, stage.current]) if (e) seen.observe(e); return () => seen.disconnect(); }, [measure]);
  return { main, stage, left, right, places };
}

/** The large words get smaller as they get longer, so their box never has to grow. Other scripts are wider than English. */
export function sizeFor(text: string, english: boolean) {
  const long = text.length * (english ? 1 : 1.2);
  if (long < 118) return "text-[1.5rem]/[1.8125rem] min-[56rem]:text-[2.25rem]/[2.6875rem]";
  if (long < 160) return "text-[1.25rem]/[1.5625rem] min-[56rem]:text-[1.875rem]/[2.375rem]";
  if (long < 230) return "text-[1.0625rem]/[1.375rem] min-[56rem]:text-[1.5rem]/[2rem]";
  return "text-base/5 min-[56rem]:text-xl/7";
}
