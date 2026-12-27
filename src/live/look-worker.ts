/** Runs the eyes away from the screen, so drawing on it stays smooth on a slow phone. */
import { Look, type Report } from "./look.ts";
import type { Turn } from "./eyes.ts";
import type { Pt } from "./page.ts";
export type ToEyes = { t: "wake"; guess: Turn } | { t: "begin"; old: Pt[][]; add: Pt[][]; at: number } | { t: "frame"; picture: ImageBitmap; at: number };
export type FromEyes = Report;
const me = self as unknown as { onmessage: (e: { data: ToEyes }) => void; postMessage: (m: FromEyes) => void };
let look = new Look(0), paper: OffscreenCanvasRenderingContext2D | null = null;
me.onmessage = ({ data: m }) => {
  if (m.t === "wake") { look = new Look(m.guess); return; }
  if (m.t === "begin") return look.begin(m.old, m.add, m.at);
  const { width: w, height: h } = m.picture; if (!paper || paper.canvas.width !== w || paper.canvas.height !== h) paper = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true })!;
  paper.drawImage(m.picture, 0, 0); m.picture.close();
  me.postMessage(look.see(paper.getImageData(0, 0, w, h), m.at));
};
