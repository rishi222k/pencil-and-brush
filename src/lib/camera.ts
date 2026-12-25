import { VIEW_TURN, type Paper, type Point } from "./origami";

const canvas = (w: number, h: number) => Object.assign(document.createElement("canvas"), { width: w, height: h });

/** A photo of what the camera sees now. */
export function photo(video: HTMLVideoElement) {
  const w = video.videoWidth, h = video.videoHeight, s = Math.min(w, h);
  if (!s) throw new Error("The camera is not ready");
  const c = canvas(640, 640);
  c.getContext("2d")!.drawImage(video, (w - s) / 2, (h - s) / 2, s, s, 0, 0, 640, 640);
  return c.toDataURL("image/jpeg", 0.82);
}

/** Draws one possible result, the way up the learner sees it, for the photo to be compared with. */
export function drawing(paper: Paper) {
  const c = canvas(256, 256), x = c.getContext("2d")!, r = (VIEW_TURN * Math.PI) / 180, cos = Math.cos(r), sin = Math.sin(r);
  const turned = paper.map((q) => ({ up: q.up, p: q.p.map(([a, b]): Point => [a * cos - b * sin, a * sin + b * cos]) }));
  const xs = turned.flatMap((q) => q.p.map((p) => p[0])), ys = turned.flatMap((q) => q.p.map((p) => p[1]));
  const [l, rt, t, b] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], k = 200 / Math.max(rt - l, b - t);
  x.fillStyle = "#777"; x.fillRect(0, 0, 256, 256);
  x.setTransform(k, 0, 0, k, 128 - (k * (l + rt)) / 2, 128 - (k * (t + b)) / 2); x.lineWidth = 0.8; x.strokeStyle = "#333";
  for (const q of turned) {
    x.beginPath(); q.p.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.closePath();
    x.fillStyle = q.up ? "#fff" : "#ff9d4d"; x.fill(); x.stroke();
  }
  return c.toDataURL("image/png");
}

/**
 * Notices, on the device and for free, that hands were busy and have now left a changed picture behind.
 * Pure, so it can be tested: feed it small grey frames about ten times a second.
 */
export class SettleDetector {
  private last: Float32Array | null = null;
  private checked: Float32Array | null = null;
  private busy = 0;
  private still = 0;

  feed(now: Float32Array) {
    if (!this.last) { this.last = this.checked = now; return false; }
    const moving = difference(now, this.last); this.last = now;
    if (moving > 0.03) { this.busy++; this.still = 0; return false; }
    this.still++;
    if (this.still < 12 || this.busy < 5 || difference(now, this.checked!) < 0.03) return false;
    this.checked = now; this.busy = 0;
    return true;
  }
}
const difference = (a: Float32Array, b: Float32Array) => { let n = 0; for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 26) n++; return n / a.length; };

/** Calls back whenever a fold seems finished. Returns a function that stops watching. */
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
