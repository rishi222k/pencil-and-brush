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
const SIDE = 96, /* how far it may slide, about 6% of the picture */ REACH = 6, /* and what a turn of two degrees still leaves */ NEAR = 2;
export class PageChanges {
  private page?: Uint8Array;
  private candidate?: Uint8Array;
  private since = 0;
  private mean(frame: Uint8Array) {
    let sum = 0;
    for (const v of frame) sum += v;
    return sum / frame.length;
  }
  /** How far the picture has slid between the two, in small pixels. A phone in the hand never comes to rest in quite the same place. */
  private slid(a: Uint8Array, b: Uint8Array, gain: number) {
    let best = Infinity, by = [0, 0];
    for (let dy = -REACH; dy <= REACH; dy++) for (let dx = -REACH; dx <= REACH; dx++) {
      let sum = 0;
      for (let y = REACH; y < SIDE - REACH; y += 2) for (let x = REACH; x < SIDE - REACH; x++) sum += Math.abs(b[(y + dy) * SIDE + x + dx] - a[y * SIDE + x] * gain);
      if (sum < best || sum === best && Math.hypot(dx, dy) < Math.hypot(by[0], by[1])) { best = sum; by = [dx, dy]; }
    }
    return by;
  }
  private different(a: Uint8Array, b: Uint8Array) {
    const before = this.mean(a), after = this.mean(b);
    const gain = before > 0 ? after / before : 1, shift = after - before;
    // Require a small group of changed pixels after allowing for both a
    // camera exposure adjustment and an additive change in room lighting.
    const beyond = (v: number, low: number, high: number) => v < low - 14 || v > high + 14;
    let count = 0;
    for (let i = 0; i < a.length && count < 10; i++) if (beyond(b[i], a[i] * gain, a[i] * gain) && beyond(b[i] - shift, a[i], a[i])) count++;
    if (count < 10) return false;
    // Line the two up before believing it. A small turn is still left then, so
    // a mark only counts if it is darker or lighter than all that was close by.
    const [dx, dy] = this.slid(a, b, gain), end = SIDE - NEAR; count = 0;
    const range = (g: Uint8Array, x: number, y: number) => { let low = 255, high = 0; for (let v = y - NEAR; v <= y + NEAR; v++) for (let u = x - NEAR; u <= x + NEAR; u++) { const o = g[v * SIDE + u]; if (o < low) low = o; if (o > high) high = o; } return [low, high]; };
    for (let y = Math.max(NEAR, NEAR - dy); y < Math.min(end, end - dy); y++) for (let x = Math.max(NEAR, NEAR - dx); x < Math.min(end, end - dx); x++) {
      const was = a[y * SIDE + x], is = b[(y + dy) * SIDE + x + dx], [low, high] = range(a, x, y);
      let mark = beyond(is, low * gain, high * gain) && beyond(is - shift, low, high);
      if (!mark && beyond(is, was * gain, was * gain)) { const [l, h] = range(b, x + dx, y + dy); mark = beyond(was * gain, l, h) && beyond(was + shift, l, h); }
      if (mark && ++count >= 10) return true;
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
