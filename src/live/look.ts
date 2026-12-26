import { Eyes, type Seen, type Turn } from "./eyes.ts";
import type { Frame, Pt } from "./page.ts";
import { cell } from "./words.ts";

/** `turn` brings the straightened page upright. `lies` is how many quarter turns the drawing is turned in the camera picture: 2 is upside down. */
export type Report = { seen: Seen | null; moves: number; turn: Turn | null; lies: Turn | null; whole: boolean };
/** The eyes, plus what the rest of the app needs to know about what they saw. Pure: frames in, facts out. */
export class Look {
  private eyes: Eyes;
  /** A laptop sees the page upside down and a phone usually does not. It is only a first guess: the drawing itself settles it. */
  constructor(guess: Turn) { this.eyes = new Eyes(null, guess); }
  begin(old: Pt[][], add: Pt[][], t: number) { this.eyes.begin(old, add, t); }
  see(f: Frame, t: number): Report {
    const { eyes } = this, seen = eyes.see(f, t), slip = seen?.slip;
    if (slip) { const p = eyes.inCamera(slip.at); seen.slip = { ...slip, cell: cell(slip.at, eyes.drawing()), ...(p && { mark: [p[0] / f.width, p[1] / f.height] as Pt }) }; }
    const a = eyes.turn === null ? null : eyes.inCamera([240, 240]), b = a && eyes.inCamera([300, 240]), lies = a && b && (((Math.round(Math.atan2(b[1] - a[1], b[0] - a[0]) / (Math.PI / 2)) + 4) % 4) as Turn);
    return { seen, moves: eyes.moves, turn: eyes.turn, lies, whole: eyes.whole };
  }
  view() { return this.eyes.mem?.view() ?? null; }
}
