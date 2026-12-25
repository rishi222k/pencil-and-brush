const canvas = (w: number, h: number) => Object.assign(document.createElement("canvas"), { width: w, height: h });

/** A photo of everything the camera sees now, small enough to send quickly. */
export function photo(video: HTMLVideoElement) {
  const w = video.videoWidth, h = video.videoHeight; if (!w) throw new Error("The camera is not ready");
  const k = Math.min(1, 960 / Math.max(w, h)), c = canvas(Math.round(w * k), Math.round(h * k));
  c.getContext("2d")!.drawImage(video, 0, 0, c.width, c.height);
  return { image: c.toDataURL("image/jpeg", 0.85), w: c.width, h: c.height };
}

/**
 * Notices, on the device and for free, that a hand was busy drawing and has now paused.
 * It does not compare the paper itself, because a pencil line is too faint for that.
 * Pure, so it can be tested: feed it small grey frames about ten times a second.
 */
export class SettleDetector {
  private last: Float32Array | null = null;
  private busy = 0;
  private still = 0;

  feed(now: Float32Array) {
    if (!this.last) { this.last = now; return false; }
    const moving = difference(now, this.last); this.last = now;
    if (moving > 0.02) { this.busy++; this.still = 0; return false; }
    this.still++;
    if (this.still < 12 || this.busy < 12) { if (this.still > 40) this.busy = 0; return false; }
    this.busy = 0;
    return true;
  }
}
const difference = (a: Float32Array, b: Float32Array) => { let n = 0; for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 26) n++; return n / a.length; };

/** Calls back whenever the hand pauses. Returns a function that stops watching. */
export function watchHands(video: HTMLVideoElement, onSettled: () => void) {
  const x = canvas(48, 48).getContext("2d", { willReadFrequently: true })!, d = new SettleDetector();
  const t = setInterval(() => {
    const w = video.videoWidth, h = video.videoHeight, s = Math.min(w, h); if (!s) return;
    x.drawImage(video, (w - s) / 2, (h - s) / 2, s, s, 0, 0, 48, 48);
    const p = x.getImageData(0, 0, 48, 48).data, g = new Float32Array(2304);
    for (let i = 0; i < 2304; i++) g[i] = (p[i * 4] + p[i * 4 + 1] + p[i * 4 + 2]) / 3;
    if (d.feed(g)) onSettled();
  }, 100);
  return () => clearInterval(t);
}
