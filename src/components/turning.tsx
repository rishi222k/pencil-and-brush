"use client";
import { createContext, useState, useSyncExternalStore } from "react";
import type { Turn } from "@/lib/turned";

/** Where the sheets and menus of the drawing screen open, so they turn with it. Without it they open over the whole page. */
export const Frame = createContext<HTMLElement | null>(null);

/** A phone held upright, as far as the page knows. With the iPhone's rotation lock on, that is also so while it lies on its side. */
const UPRIGHT = "(orientation: portrait) and (pointer: coarse) and (max-width: 47.99rem)";
const watch = (f: () => void) => { const m = matchMedia(UPRIGHT); m.addEventListener("change", f); return () => m.removeEventListener("change", f); };
export const useUpright = () => useSyncExternalStore(watch, () => matchMedia(UPRIGHT).matches, () => false);

/** The whole drawing screen, which can be turned by itself. Inside, everything measures itself by this frame and not by the phone, so turned it is the same as on a phone that turned. */
export function Room({ turn, children }: { turn: Turn; children: React.ReactNode }) {
  const [frame, setFrame] = useState<HTMLElement | null>(null);
  return <div className="room"><div ref={setFrame} data-turn={turn || undefined} className="frame"><Frame value={frame}>{children}</Frame></div></div>;
}
