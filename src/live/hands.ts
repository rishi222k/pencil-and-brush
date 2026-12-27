/**
 * Whether anything is moving in the camera picture. That is all the lesson needs to choose a good moment for a photo.
 * Pure, so it can be tested: feed it small grey pictures, 48 by 48, about ten times a second.
 */
export class Hands {
  moving = false; private last: ArrayLike<number> | null = null; private at = -1e9;
  private hold: number;
  constructor(hold = 900) { this.hold = hold; }
  /** Returns true when the answer has changed. */
  feed(now: ArrayLike<number>, t: number) {
    const was = this.last, old = this.moving; this.last = now; if (!was) return false;
    // When the camera adjusts to the light, or a lamp flickers, the whole picture gets brighter or darker by the same share. That is not a hand.
    let a = 0, b = 0; for (let i = 0; i < now.length; i++) { a += was[i]; b += now[i]; }
    const k = a > 0 && b > 0 ? Math.min(1.6, Math.max(0.6, b / a)) : 1;
    let n = 0; for (let i = 0; i < now.length; i++) if (Math.abs(now[i] - was[i]) > 26 && Math.abs(now[i] - was[i] * k) > 26) n++;
    if (n > now.length * 0.008) this.at = t; // a pencil and two fingers are enough
    this.moving = t - this.at < this.hold; return this.moving !== old;
  }
}

/**
 * Compare the settled page across a stroke, separately from movement between
 * adjacent frames. A hand that passes over an unchanged page leaves no signal.
 * Keep only two small greyscale frames in memory. No images leave this class.
 */
export class PageChanges {
  private page?: Uint8Array;
  private candidate?: Uint8Array;
  private since = 0;
  private mean(frame: Uint8Array) {
    let sum = 0;
    for (const v of frame) sum += v;
    return sum / frame.length;
  }
  private different(a: Uint8Array, b: Uint8Array) {
    const before = this.mean(a), after = this.mean(b);
    const gain = before > 0 ? after / before : 1, shift = after - before;
    // Require a small group of changed pixels after allowing for both a
    // camera exposure adjustment and an additive change in room lighting.
    let count = 0;
    for (let i = 0; i < a.length; i++) {
      if (Math.abs(b[i] - a[i] * gain) > 14 && Math.abs(b[i] - a[i] - shift) > 14 && ++count >= 10) return true;
    }
    return false;
  }
  feed(frame: Uint8Array, moving: boolean, now: number) {
    if (moving) { this.candidate = undefined; return false; }
    if (!this.page) { this.page = frame; return false; }
    if (!this.different(this.page, frame)) { this.candidate = undefined; return false; }
    if (!this.candidate || this.different(this.candidate, frame)) {
      this.candidate = frame; this.since = now; return false;
    }
    if (now - this.since < 180) return false;
    this.page = frame; this.candidate = undefined; return true;
  }
}
