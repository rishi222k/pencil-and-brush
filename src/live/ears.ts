/**
 * Hears, on the device, that someone began or stopped speaking. It needs a voice, not just a noise: a pencil hisses, a voice hums.
 * Pure: 20 ms of 16 kHz sound in, facts out. While the app itself speaks, tell it how loud, so its own echo is not taken for a person.
 */
export const FRAME = 320;
/** Nobody asks a question for longer than this. If it still sounds like someone speaking, it is the room: a fan, traffic or music. */
const LONGEST = 12_000 / 20;
/** Frames of voice before it counts as someone speaking. A chair, a knock or a word from the next room is shorter. The caller keeps the sound from before, so no word loses its beginning. */
const VOICE = 6;
export type Heard = "start" | "pause" | null;
export class Ears {
  /** True from the first voiced moments until a pause. */
  speaking = false;
  private floor = 0.004;
  /** How much of the app's own voice comes back through the microphone. */
  private leak = 0.05;
  /** Frames of its own voice heard so far. The first sentence teaches it how loud its echo is here. */
  private learnt = 0;
  private echo: number[] = [];
  private voiced = 0;
  private quiet = 0;
  /** Frames since they began, how loud it has been lately, and the quietest that got. */
  private long = 0; private lately = 0; private low = 0;
  /** The loudest this room is taken to be on its own. */
  private room = 0.01;
  private past = new Float32Array(FRAME * 2);
  private pauseMs: number;
  constructor(pauseMs = 200) { this.pauseMs = pauseMs; }

  /** What we took for a person turned out to be ourselves: the echo changed, so learn it quickly once more. */
  mine() { this.learnt = 0; }

  /** `own` is how loud the app's own voice was in this frame, or 0. */
  hear(x: Float32Array, own = 0): Heard {
    let e = 0; for (let i = 0; i < x.length; i++) e += x[i] * x[i]; const loud = Math.sqrt(e / x.length);
    this.past.copyWithin(0, FRAME); this.past.set(x, FRAME); this.echo.push(own); if (this.echo.length > 25) this.echo.shift();
    // An echo comes back within a quarter of a second. What we said longer ago counts for half: that is only the room.
    const back = Math.max(...this.echo.map((v, i, all) => v * (all.length - 1 - i <= 12 ? 1 : 0.5))); if (own > 0.01 && !this.speaking) this.learnt++; // time spent talking, heard back or not
    const fresh = back > 0.01 && this.learnt < 50, expected = back * (fresh ? Math.max(0.35, this.leak) : this.leak), over = loud > Math.max(0.008, this.floor * 2.5, expected * 1.7), voice = (over || back > 0.01) && hum(this.past) > 0.55, human = over && voice;
    if (!human) {
      // Echo: remember the loudest share that comes back, and forget it slowly. After the first second it grows slowly too. A voice rises over a few frames, and used to be learnt as echo before it was loud enough to be heard. Room: follow the quiet moments, not the pencil.
      if (back > 0.01) { if (!voice) { if (!this.speaking) this.voiced = Math.max(0, this.voiced - 0.5); return this.after(over); } if (back > 0.05 && loud > this.floor * 2) { const part = Math.min(1, loud / back); this.leak += (part - this.leak) * (part > this.leak ? (this.learnt < 60 ? 0.5 : 0.04) : 0.01); } }
      else if (!this.speaking) this.floor += (Math.min(loud, this.room) - this.floor) * (loud < this.floor ? 0.2 : 0.008);
    }
    if (!this.speaking) { this.voiced = human ? this.voiced + 1 : Math.max(0, this.voiced - 0.5); if (this.voiced >= (back > 0.01 && (fresh || loud < expected * 3) ? 9 : back > 0.01 ? 7 : VOICE)) { this.speaking = true; this.quiet = this.long = 0; this.lately = this.low = loud; return "start"; } return null; }
    this.lately += (loud - this.lately) * 0.1; this.low = Math.min(this.low, this.lately);
    if (++this.long < LONGEST) return this.after(over);
    this.room = Math.max(0.01, Math.min(0.05, this.low)); this.floor = Math.max(this.floor, this.room); this.speaking = false; this.voiced = 0; return "pause";
  }
  private after(over: boolean): Heard {
    if (!this.speaking) return null; this.quiet = over ? 0 : this.quiet + 20; if (this.quiet < this.pauseMs) return null;
    this.speaking = false; this.voiced = 0; return "pause";
  }
}
/** How regular a sound is, from 0 (hiss) to 1 (hum), looking for the pitch of a voice between 80 and 400 Hz. */
export function hum(x: Float32Array) {
  const n = x.length >> 2, y = new Float32Array(n); for (let i = 0; i < n; i++) y[i] = (x[i * 4] + x[i * 4 + 1] + x[i * 4 + 2] + x[i * 4 + 3]) / 4; // 4 kHz is plenty for pitch
  let best = 0; for (let lag = 10; lag <= 50; lag++) { let a = 0, b = 0, c = 0; for (let i = lag; i < n; i++) { a += y[i] * y[i - lag]; b += y[i] * y[i]; c += y[i - lag] * y[i - lag]; } const r = a / Math.sqrt(b * c + 1e-9); if (r > best) best = r; }
  return best;
}
