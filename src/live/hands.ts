/**
 * Whether anything is moving in the camera picture. That is all the lesson needs to choose a good moment for a photo.
 * Pure, so it can be tested: feed it small grey pictures, 48 by 48, about ten times a second.
 */
export class Hands {
  moving = false; private last: ArrayLike<number> | null = null; private at = -1e9;
  /** Returns true when the answer has changed. */
  feed(now: ArrayLike<number>, t: number) {
    const was = this.last, old = this.moving; this.last = now; if (!was) return false;
    // When the camera adjusts to the light, or a lamp flickers, the whole picture gets brighter or darker by the same share. That is not a hand.
    let a = 0, b = 0; for (let i = 0; i < now.length; i++) { a += was[i]; b += now[i]; }
    const k = a > 0 && b > 0 ? Math.min(1.6, Math.max(0.6, b / a)) : 1;
    let n = 0; for (let i = 0; i < now.length; i++) if (Math.abs(now[i] - was[i]) > 26 && Math.abs(now[i] - was[i] * k) > 26) n++;
    if (n > now.length * 0.008) this.at = t; // a pencil and two fingers are enough
    this.moving = t - this.at < 900; return this.moving !== old;
  }
}
