/**
 * Whether anything is moving in the camera picture. That is all the lesson needs to choose a good moment for a photo.
 * Pure, so it can be tested: feed it small square grey pictures, about ten times a second.
 */
type Grey = ArrayLike<number>;
/** How far the picture has slid between the two, in small pixels, up to `reach`. A phone in the hand never comes to rest in quite the same place. */
function slid(a: Grey, b: Grey, gain: number, side: number, reach: number) {
  let best = Infinity, by = [0, 0];
  for (let dy = -reach; dy <= reach; dy++) for (let dx = -reach; dx <= reach; dx++) {
    let sum = 0;
    for (let y = reach; y < side - reach; y += 2) for (let x = reach; x < side - reach; x++) sum += Math.abs(b[(y + dy) * side + x + dx] - a[y * side + x] * gain);
    if (sum < best || sum === best && Math.hypot(dx, dy) < Math.hypot(by[0], by[1])) { best = sum; by = [dx, dy]; }
  }
  return by;
}
/** The darkest and the lightest close by. */
function range(g: Grey, side: number, x: number, y: number, near: number) {
  let low = 255, high = 0;
  for (let v = Math.max(0, y - near); v <= Math.min(side - 1, y + near); v++) for (let u = Math.max(0, x - near); u <= Math.min(side - 1, x + near); u++) { const o = g[v * side + u]; if (o < low) low = o; if (o > high) high = o; }
  return [low, high];
}

export class Hands {
  moving = false; private at = -1e9;
  private past: { at: number; frame: Grey; sum: number }[] = [];
  private hold: number;
  constructor(hold = 900) { this.hold = hold; }
  /** Returns true when the answer has changed. */
  feed(now: Grey, t: number) {
    const old = this.moving, last = this.past.at(-1);
    let sum = 0; for (let i = 0; i < now.length; i++) sum += now[i];
    const current = { at: t, frame: now, sum };
    if (!last || t - last.at >= 2000 || last.frame.length !== now.length) {
      this.past = [current]; this.moving = false; this.at = -1e9; return old;
    }
    // When the camera adjusts to the light, or a lamp flickers, the whole picture gets brighter or darker by the same share. That is not a hand.
    const enough = now.length * 0.004; // the tip of a pencil and a finger. In a film of someone drawing, a shaking camera alone gave none at all
    const changed = ({ frame, sum: before }: typeof current, reach: number) => {
      const k = before > 0 && sum > 0 ? Math.min(1.6, Math.max(0.6, sum / before)) : 1;
      let n = 0;
      for (let i = 0; i < now.length; i++) {
        if (Math.abs(now[i] - frame[i]) > 26 && Math.abs(now[i] - frame[i] * k) > 26 && ++n > enough) return this.apart(frame, now, k, reach) > enough;
      }
      return false;
    };
    // A slow stroke may only move a few pixels per frame. Compare across
    // about a second too, allowing more camera drift. Discard frames before
    // a fast movement so a lifted hand doesn't keep the page busy twice.
    while (this.past.length > 1 && this.past[1].at <= t - 900) this.past.shift();
    const first = this.past[0], age = t - first.at;
    if (changed(last, 3)) { this.at = t; this.past = []; }
    else if (age >= 720 && age < 2000 && first !== last && changed(first, 6)) this.at = t;
    this.past.push(current);
    this.moving = t - this.at < this.hold; return this.moving !== old;
  }
  /** How much moved by itself, and not because the phone did. A phone in the hand always shakes a little, and then every line and edge of the page moves at once. */
  private apart(was: Grey, now: Grey, gain: number, reach: number) {
    const side = Math.sqrt(now.length), [dx, dy] = slid(was, now, gain, side, reach); let n = 0;
    const beyond = (v: number, [low, high]: number[]) => v < low - 26 || v > high + 26;
    for (let y = Math.max(0, -dy); y < side - Math.max(0, dy); y++) for (let x = Math.max(0, -dx); x < side - Math.max(0, dx); x++) {
      const a = was[y * side + x] * gain, b = now[(y + dy) * side + x + dx]; if (Math.abs(a - b) <= 26) continue;
      if (beyond(b / gain, range(was, side, x, y, 1)) || beyond(a, range(now, side, x + dx, y + dy, 1))) n++;
    }
    return n;
  }
}

/**
 * Compare the settled page across a stroke, separately from movement between
 * adjacent frames. A hand that passes over an unchanged page leaves no signal.
 * Keep only two small greyscale frames in memory. No images leave this class.
 */
const SIDE = 96, /* how far it may slide, about 6% of the picture */ REACH = 6, /* and what a turn of two degrees still leaves */ NEAR = 2;
export class PageChanges {
  /** A small cluster getting lighter can be a lifted pencil mark. Never proof on its own. */
  lightened = false;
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
    const beyond = (v: number, low: number, high: number) => v < low - 14 || v > high + 14;
    let count = 0;
    for (let i = 0; i < a.length && count < 10; i++) if (beyond(b[i], a[i] * gain, a[i] * gain) && beyond(b[i] - shift, a[i], a[i])) count++;
    if (count < 10) return false;
    // Line the two up before believing it. A small turn is still left then, so
    // a mark only counts if it is darker or lighter than all that was close by.
    const [dx, dy] = slid(a, b, gain, SIDE, REACH), end = SIDE - NEAR; count = 0;
    for (let y = Math.max(NEAR, NEAR - dy); y < Math.min(end, end - dy); y++) for (let x = Math.max(NEAR, NEAR - dx); x < Math.min(end, end - dx); x++) {
      const was = a[y * SIDE + x], is = b[(y + dy) * SIDE + x + dx], [low, high] = range(a, SIDE, x, y, NEAR);
      let mark = beyond(is, low * gain, high * gain) && beyond(is - shift, low, high);
      if (!mark && beyond(is, was * gain, was * gain)) { const [l, h] = range(b, SIDE, x + dx, y + dy, NEAR); mark = beyond(was * gain, l, h) && beyond(was + shift, l, h); }
      if (mark && ++count >= 10) return true;
    }
    return false;
  }
  private lifted(a: Uint8Array, b: Uint8Array) {
    const gain = this.mean(b) / Math.max(1, this.mean(a)), [dx, dy] = slid(a, b, gain, SIDE, REACH);
    let lighter = 0, darker = 0;
    for (let y = REACH; y < SIDE - REACH; y++) for (let x = REACH; x < SIDE - REACH; x++) {
      const was = a[y * SIDE + x] * gain, is = b[(y + dy) * SIDE + x + dx];
      if (is - was > 25) lighter++;
      if (was - is > 25) darker++;
    }
    return lighter >= 10 && lighter < 400 && lighter > 2 * darker;
  }
  feed(frame: Uint8Array, moving: boolean, now: number) {
    this.lightened = false;
    if (moving) { this.candidate = undefined; return false; }
    if (!this.page) { this.page = frame; return false; }
    if (!this.different(this.page, frame)) { this.candidate = undefined; return false; }
    if (!this.candidate || this.different(this.candidate, frame)) {
      this.candidate = frame; this.since = now; return false;
    }
    if (now - this.since < 180) return false;
    this.lightened = this.lifted(this.page, frame);
    this.page = frame; this.candidate = undefined; return true;
  }
}
